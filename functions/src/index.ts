import {setGlobalOptions} from "firebase-functions";
import {onDocumentCreated, onDocumentUpdated} from "firebase-functions/v2/firestore";
import {onRequest} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

// Initialize Firebase Admin
admin.initializeApp();

// Set global options for cost control
setGlobalOptions({ 
  maxInstances: 10,
  region: "europe-west1" // Türkiye için en yakın region
});

// Email configuration (you'll need to set these in Firebase environment variables)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// 1. Order Processing Function - Triggered when a new order is created
export const processNewOrder = onDocumentCreated("orders/{orderId}", async (event) => {
  try {
    const orderData = event.data?.data();
    const orderId = event.params.orderId;
    
    if (!orderData) {
      logger.error("No order data found", { orderId });
      return;
    }

    logger.info("Processing new order", { orderId, userId: orderData.userId });

    // Update inventory for each item
    const batch = admin.firestore().batch();
    
    for (const item of orderData.items) {
      const productRef = admin.firestore().collection("products").doc(item.productId);
      
      // Get current product data
      const productDoc = await productRef.get();
      if (productDoc.exists) {
        const productData = productDoc.data();
        const newStock = (productData?.stock || 0) - item.quantity;
        
        if (newStock < 0) {
          logger.error("Insufficient stock", { 
            productId: item.productId, 
            requested: item.quantity, 
            available: productData?.stock 
          });
          // You might want to cancel the order here
          continue;
        }
        
        // Update stock
        batch.update(productRef, { 
          stock: newStock,
          soldCount: (productData?.soldCount || 0) + item.quantity,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    }

    // Update order status to confirmed
    const orderRef = admin.firestore().collection("orders").doc(orderId);
    batch.update(orderRef, { 
      status: "confirmed",
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Commit all updates
    await batch.commit();
    logger.info("Order processed successfully", { orderId });

    // Send confirmation email
    await sendOrderConfirmationEmail(orderData);
    
  } catch (error) {
    logger.error("Error processing order", { error, orderId: event.params.orderId });
  }
});

// 2. Order Status Update Function - Triggered when order status changes
export const handleOrderStatusUpdate = onDocumentUpdated("orders/{orderId}", async (event) => {
  try {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();
    const orderId = event.params.orderId;
    
    if (!beforeData || !afterData) return;
    
    // Check if status changed
    if (beforeData.status !== afterData.status) {
      logger.info("Order status updated", { 
        orderId, 
        oldStatus: beforeData.status, 
        newStatus: afterData.status 
      });

      // Send status update email
      await sendOrderStatusUpdateEmail(afterData);
      
      // If order is shipped, update tracking info
      if (afterData.status === "shipped") {
        await updateShippingInfo(orderId, afterData);
      }
      
      // If order is delivered, update user stats
      if (afterData.status === "delivered") {
        await updateUserOrderStats(afterData.userId);
      }
    }
    
  } catch (error) {
    logger.error("Error handling order status update", { error, orderId: event.params.orderId });
  }
});

// 3. Inventory Management Function - Check low stock and send alerts
export const checkInventoryLevels = onRequest(async (req, res) => {
  try {
    const productsRef = admin.firestore().collection("products");
    const lowStockProducts = await productsRef
      .where("stock", "<=", 10)
      .where("isActive", "==", true)
      .get();

    const lowStockList = lowStockProducts.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name,
      stock: doc.data().stock,
      sku: doc.data().sku
    }));

    if (lowStockList.length > 0) {
      await sendLowStockAlert(lowStockList);
      logger.info("Low stock alert sent", { count: lowStockList.length });
    }

    res.json({ 
      success: true, 
      lowStockCount: lowStockList.length,
      products: lowStockList 
    });
    
  } catch (error) {
    logger.error("Error checking inventory levels", { error });
    res.status(500).json({ error: "Internal server error" });
  }
});

// 4. User Statistics Update Function
export const updateUserOrderStats = async (userId: string) => {
  try {
    const userRef = admin.firestore().collection("users").doc(userId);
    const ordersRef = admin.firestore().collection("orders");
    
    // Get user's order statistics
    const userOrders = await ordersRef
      .where("userId", "==", userId)
      .where("status", "==", "delivered")
      .get();
    
    const totalOrders = userOrders.size;
    const totalSpent = userOrders.docs.reduce((sum, doc) => {
      return sum + (doc.data().totalAmount || 0);
    }, 0);
    
    // Update user stats
    await userRef.update({
      totalOrders,
      totalSpent,
      lastOrderDate: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    logger.info("User stats updated", { userId, totalOrders, totalSpent });
    
  } catch (error) {
    logger.error("Error updating user stats", { error, userId });
  }
};

// 5. Email Functions
async function sendOrderConfirmationEmail(orderData: any) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: orderData.userEmail || "customer@example.com",
      subject: `Sipariş Onayı - #${orderData.orderNumber}`,
      html: `
        <h2>Siparişiniz Onaylandı!</h2>
        <p>Sipariş numarası: <strong>#${orderData.orderNumber}</strong></p>
        <p>Toplam tutar: <strong>${orderData.totalAmount} TL</strong></p>
        <p>Sipariş durumu: <strong>Onaylandı</strong></p>
        <p>Siparişiniz hazırlanmaya başlanacak.</p>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info("Order confirmation email sent", { orderId: orderData.id });
    
  } catch (error) {
    logger.error("Error sending order confirmation email", { error });
  }
}

async function sendOrderStatusUpdateEmail(orderData: any) {
  try {
    const statusText = getStatusText(orderData.status);
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: orderData.userEmail || "customer@example.com",
      subject: `Sipariş Durumu Güncellendi - #${orderData.orderNumber}`,
      html: `
        <h2>Sipariş Durumu Güncellendi</h2>
        <p>Sipariş numarası: <strong>#${orderData.orderNumber}</strong></p>
        <p>Yeni durum: <strong>${statusText}</strong></p>
        <p>Güncelleme tarihi: ${new Date().toLocaleDateString('tr-TR')}</p>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info("Order status update email sent", { orderId: orderData.id });
    
  } catch (error) {
    logger.error("Error sending order status update email", { error });
  }
}

async function sendLowStockAlert(lowStockProducts: any[]) {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.ADMIN_EMAIL || "admin@example.com",
      subject: "Düşük Stok Uyarısı",
      html: `
        <h2>Düşük Stok Uyarısı</h2>
        <p>Aşağıdaki ürünlerin stok seviyesi düşük:</p>
        <ul>
          ${lowStockProducts.map(product => 
            `<li><strong>${product.name}</strong> (SKU: ${product.sku}) - Stok: ${product.stock}</li>`
          ).join('')}
        </ul>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info("Low stock alert email sent");
    
  } catch (error) {
    logger.error("Error sending low stock alert email", { error });
  }
}

// 6. Helper Functions
function getStatusText(status: string): string {
  const statusMap: { [key: string]: string } = {
    'pending': 'Beklemede',
    'confirmed': 'Onaylandı',
    'processing': 'Hazırlanıyor',
    'shipped': 'Kargoda',
    'delivered': 'Teslim Edildi',
    'cancelled': 'İptal Edildi'
  };
  
  return statusMap[status] || status;
}

async function updateShippingInfo(orderId: string, orderData: any) {
  try {
    // Generate tracking number
    const trackingNumber = `TRK${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    
    await admin.firestore().collection("orders").doc(orderId).update({
      trackingNumber,
      shippedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    logger.info("Shipping info updated", { orderId, trackingNumber });
    
  } catch (error) {
    logger.error("Error updating shipping info", { error, orderId });
  }
}

// 7. Test Function
export const testFunction = onRequest(async (req, res) => {
  res.json({ 
    message: "Cloud Functions are working!", 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    functions: [
      "processNewOrder - Yeni sipariş işleme",
      "handleOrderStatusUpdate - Sipariş durumu güncelleme", 
      "checkInventoryLevels - Stok seviyesi kontrolü",
      "updateUserOrderStats - Kullanıcı istatistikleri"
    ]
  });
});

// 8. Health Check Function
export const healthCheck = onRequest(async (req, res) => {
  try {
          // Test Firestore connection
      await admin.firestore().collection("test").doc("health").get();
    
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      firestore: "connected",
      functions: "running",
      region: "europe-west1"
    });
  } catch (error) {
    res.status(500).json({
      status: "unhealthy",
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
});
