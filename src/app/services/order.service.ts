import { Injectable } from '@angular/core';
import { Firestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit, DocumentData, CollectionReference, Timestamp } from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import { Order, OrderStatus, PaymentStatus, OrderFilter, OrderSort, OrderHistory } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private ordersCollection: CollectionReference<DocumentData>;

  constructor(private firestore: Firestore) {
    this.ordersCollection = collection(this.firestore, 'orders');
  }

  // Create a new order
  async createOrder(orderData: Partial<Order>): Promise<string> {
    try {
      const orderDoc = await addDoc(this.ordersCollection, {
        ...orderData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING
      });
      return orderDoc.id;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  // Get order by ID
  async getOrderById(orderId: string): Promise<Order | null> {
    try {
      const orderDoc = doc(this.firestore, 'orders', orderId);
      const orderSnapshot = await getDoc(orderDoc);
      
      if (orderSnapshot.exists()) {
        const orderData = orderSnapshot.data() as any;
        return {
          ...orderData,
          id: orderSnapshot.id,
          createdAt: orderData.createdAt?.toDate() || new Date(),
          updatedAt: orderData.updatedAt?.toDate() || new Date(),
          estimatedDeliveryDate: orderData.estimatedDeliveryDate?.toDate(),
          actualDeliveryDate: orderData.actualDeliveryDate?.toDate(),
          cancelledAt: orderData.cancelledAt?.toDate(),
          refundedAt: orderData.refundedAt?.toDate()
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting order:', error);
      throw error;
    }
  }

  // Get orders by user ID
  async getOrdersByUserId(userId: string, limitCount: number = 50): Promise<Order[]> {
    try {
      const q = query(
        this.ordersCollection,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          estimatedDeliveryDate: data.estimatedDeliveryDate?.toDate(),
          actualDeliveryDate: data.actualDeliveryDate?.toDate(),
          cancelledAt: data.cancelledAt?.toDate(),
          refundedAt: data.refundedAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting orders by user ID:', error);
      throw error;
    }
  }

  // Get all orders with filtering and sorting (admin only)
  async getAllOrders(filter?: OrderFilter, sort?: OrderSort, pageSizeCount: number = 50): Promise<Order[]> {
    try {
      let q = query(this.ordersCollection);

      // Apply filters
      if (filter?.status) {
        q = query(q, where('status', '==', filter.status));
      }
      if (filter?.paymentStatus) {
        q = query(q, where('paymentStatus', '==', filter.paymentStatus));
      }
      if (filter?.userId) {
        q = query(q, where('userId', '==', filter.userId));
      }
      if (filter?.dateFrom) {
        q = query(q, where('createdAt', '>=', filter.dateFrom));
      }
      if (filter?.dateTo) {
        q = query(q, where('createdAt', '<=', filter.dateTo));
      }
      if (filter?.minAmount !== undefined) {
        q = query(q, where('totalAmount', '>=', filter.minAmount));
      }
      if (filter?.maxAmount !== undefined) {
        q = query(q, where('totalAmount', '<=', filter.maxAmount));
      }

      // Apply sorting
      if (sort) {
        q = query(q, orderBy(sort.field, sort.direction));
      } else {
        q = query(q, orderBy('createdAt', 'desc'));
      }

      // Apply pagination
      q = query(q, limit(pageSizeCount));

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          estimatedDeliveryDate: data.estimatedDeliveryDate?.toDate(),
          actualDeliveryDate: data.actualDeliveryDate?.toDate(),
          cancelledAt: data.cancelledAt?.toDate(),
          refundedAt: data.refundedAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting all orders:', error);
      throw error;
    }
  }

  // Update order status
  async updateOrderStatus(orderId: string, newStatus: OrderStatus, comment?: string): Promise<void> {
    try {
      const orderDoc = doc(this.firestore, 'orders', orderId);
      await updateDoc(orderDoc, {
        status: newStatus,
        updatedAt: Timestamp.now()
      });

      // Add to order history
      await this.addOrderHistory(orderId, newStatus, comment);
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  // Update payment status
  async updatePaymentStatus(orderId: string, newPaymentStatus: PaymentStatus): Promise<void> {
    try {
      const orderDoc = doc(this.firestore, 'orders', orderId);
      await updateDoc(orderDoc, {
        paymentStatus: newPaymentStatus,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating payment status:', error);
      throw error;
    }
  }

  // Update order
  async updateOrder(orderId: string, updateData: Partial<Order>): Promise<void> {
    try {
      const orderDoc = doc(this.firestore, 'orders', orderId);
      await updateDoc(orderDoc, {
        ...updateData,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating order:', error);
      throw error;
    }
  }

  // Cancel order
  async cancelOrder(orderId: string, reason?: string): Promise<void> {
    try {
      await this.updateOrderStatus(orderId, OrderStatus.CANCELLED, reason);
      await this.updateOrder(orderId, { cancelledAt: new Date() });
    } catch (error) {
      console.error('Error cancelling order:', error);
      throw error;
    }
  }

  // Mark order as delivered
  async markOrderAsDelivered(orderId: string): Promise<void> {
    try {
      await this.updateOrderStatus(orderId, OrderStatus.DELIVERED);
      await this.updateOrder(orderId, { actualDeliveryDate: new Date() });
    } catch (error) {
      console.error('Error marking order as delivered:', error);
      throw error;
    }
  }

  // Add order history entry
  private async addOrderHistory(orderId: string, status: OrderStatus, comment?: string): Promise<void> {
    try {
      const historyCollection = collection(this.firestore, 'orderHistory');
      await addDoc(historyCollection, {
        orderId,
        status,
        comment,
        createdAt: Timestamp.now(),
        createdBy: 'system' // In a real app, this would be the user ID
      });
    } catch (error) {
      console.error('Error adding order history:', error);
      // Don't throw error for history logging failures
    }
  }

  // Get order history
  async getOrderHistory(orderId: string): Promise<OrderHistory[]> {
    try {
      const historyCollection = collection(this.firestore, 'orderHistory');
      const q = query(
        historyCollection,
        where('orderId', '==', orderId),
        orderBy('createdAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date()
        };
      });
    } catch (error) {
      console.error('Error getting order history:', error);
      throw error;
    }
  }

  // Get orders by status
  async getOrdersByStatus(status: OrderStatus, limitCount: number = 50): Promise<Order[]> {
    try {
      const q = query(
        this.ordersCollection,
        where('status', '==', status),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          estimatedDeliveryDate: data.estimatedDeliveryDate?.toDate(),
          actualDeliveryDate: data.actualDeliveryDate?.toDate(),
          cancelledAt: data.cancelledAt?.toDate(),
          refundedAt: data.refundedAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting orders by status:', error);
      throw error;
    }
  }

  // Get order statistics
  async getOrderStatistics(userId?: string): Promise<{ total: number; pending: number; processing: number; shipped: number; delivered: number; cancelled: number }> {
    try {
      let q = query(this.ordersCollection);
      if (userId) {
        q = query(q, where('userId', '==', userId));
      }

      const querySnapshot = await getDocs(q);
      const orders = querySnapshot.docs.map(doc => doc.data() as any);

      return {
        total: orders.length,
        pending: orders.filter((o: any) => o.status === OrderStatus.PENDING).length,
        processing: orders.filter((o: any) => o.status === OrderStatus.PROCESSING).length,
        shipped: orders.filter((o: any) => o.status === OrderStatus.SHIPPED).length,
        delivered: orders.filter((o: any) => o.status === OrderStatus.DELIVERED).length,
        cancelled: orders.filter((o: any) => o.status === OrderStatus.CANCELLED).length
      };
    } catch (error) {
      console.error('Error getting order statistics:', error);
      throw error;
    }
  }
}
