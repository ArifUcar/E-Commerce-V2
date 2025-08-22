import { Injectable } from '@angular/core';
import { Firestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit, DocumentData, CollectionReference, Timestamp } from '@angular/fire/firestore';
import { Observable, from, map, mergeMap, catchError, of } from 'rxjs';
import { Cart, CartItem, CartSummary, CartValidation, CartValidationError, CartValidationWarning } from '../models/cart.model';
import { Product } from '../models/product.model';
import { ProductService } from './product.service';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartsCollection: CollectionReference<DocumentData>;

  constructor(
    private firestore: Firestore,
    private productService: ProductService
  ) {
    this.cartsCollection = collection(this.firestore, 'carts');
  }

  // Get or create cart for user
  getOrCreateCart(userId: string): Observable<Cart> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (existingCart) => {
        if (existingCart) {
          return existingCart;
        }

        // Create new cart
        const cartData: Partial<Cart> = {
          userId,
          items: [],
          subtotal: 0,
          taxAmount: 0,
          shippingAmount: 0,
          discountAmount: 0,
          totalAmount: 0,
          currency: 'TRY',
          createdAt: new Date(),
          updatedAt: new Date()
        };

        const cartDoc = await addDoc(this.cartsCollection, cartData);
        return {
          ...cartData,
          id: cartDoc.id
        } as Cart;
      }),
      catchError(error => {
        console.error('Error getting or creating cart:', error);
        throw error;
      })
    );
  }

  // Get cart by user ID
  getCartByUserId(userId: string): Observable<Cart | null> {
    return from(
      (async () => {
        try {
          const q = query(
            this.cartsCollection,
            where('userId', '==', userId),
            limit(1)
          );

          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const cartDoc = querySnapshot.docs[0];
            const cartData = cartDoc.data() as any;
            return {
              ...cartData,
              id: cartDoc.id,
              createdAt: cartData.createdAt?.toDate() || new Date(),
              updatedAt: cartData.updatedAt?.toDate() || new Date(),
              expiresAt: cartData.expiresAt?.toDate()
            };
          }
          return null;
        } catch (error) {
          console.error('Error getting cart by user ID:', error);
          throw error;
        }
      })()
    );
  }

  // Add item to cart
  addToCart(userId: string, product: Product, quantity: number = 1): Observable<void> {
    return from(this.getOrCreateCart(userId)).pipe(
      mergeMap(async (cart) => {
        // Check if item already exists
        const existingItemIndex = cart.items.findIndex(item => item.productId === product.id);
        
        if (existingItemIndex >= 0) {
          // Update existing item quantity
          cart.items[existingItemIndex].quantity += quantity;
          cart.items[existingItemIndex].totalPrice = cart.items[existingItemIndex].quantity * cart.items[existingItemIndex].unitPrice;
          cart.items[existingItemIndex].updatedAt = new Date();
        } else {
          // Add new item
          const newItem: CartItem = {
            id: this.generateId(),
            productId: product.id,
            productName: product.name,
            productImage: product.images[0]?.url,
            sku: product.sku,
            quantity,
            unitPrice: product.price,
            totalPrice: product.price * quantity,
            weight: product.weight,
            isAvailable: product.stock > 0,
            stockLevel: product.stock,
            addedAt: new Date(),
            updatedAt: new Date()
          };
          cart.items.push(newItem);
        }

        // Recalculate cart totals
        await this.recalculateCartTotals(cart).toPromise();
        
        // Update cart in database
        await this.updateCart(cart.id, cart).toPromise();
      }),
      catchError(error => {
        console.error('Error adding item to cart:', error);
        throw error;
      })
    );
  }

  // Update cart item quantity
  updateCartItemQuantity(userId: string, itemId: string, quantity: number): Observable<void> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          throw new Error('Cart not found');
        }

        const itemIndex = cart.items.findIndex(item => item.id === itemId);
        if (itemIndex === -1) {
          throw new Error('Cart item not found');
        }

        if (quantity <= 0) {
          // Remove item if quantity is 0 or negative
          cart.items.splice(itemIndex, 1);
        } else {
          // Update quantity
          cart.items[itemIndex].quantity = quantity;
          cart.items[itemIndex].totalPrice = cart.items[itemIndex].unitPrice * quantity;
          cart.items[itemIndex].updatedAt = new Date();
        }

        // Recalculate cart totals
        await this.recalculateCartTotals(cart).toPromise();
        
        // Update cart in database
        await this.updateCart(cart.id, cart).toPromise();
      }),
      catchError(error => {
        console.error('Error updating cart item quantity:', error);
        throw error;
      })
    );
  }

  // Remove item from cart
  removeFromCart(userId: string, productId: string): Observable<void> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          throw new Error('Cart not found');
        }

        const itemIndex = cart.items.findIndex(item => item.productId === productId);
        if (itemIndex === -1) {
          throw new Error('Cart item not found');
        }

        cart.items.splice(itemIndex, 1);
        
        // Recalculate cart totals
        await this.recalculateCartTotals(cart).toPromise();
        
        // Update cart in database
        await this.updateCart(cart.id, cart).toPromise();
      }),
      catchError(error => {
        console.error('Error removing item from cart:', error);
        throw error;
      })
    );
  }

  // Update cart item quantity
  updateCartItem(userId: string, productId: string, quantity: number): Observable<void> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          throw new Error('Cart not found');
        }

        const itemIndex = cart.items.findIndex(item => item.productId === productId);
        if (itemIndex === -1) {
          throw new Error('Cart item not found');
        }

        if (quantity <= 0) {
          // Remove item if quantity is 0 or negative
          cart.items.splice(itemIndex, 1);
        } else {
          // Update quantity
          cart.items[itemIndex].quantity = quantity;
          cart.items[itemIndex].totalPrice = cart.items[itemIndex].unitPrice * quantity;
          cart.items[itemIndex].updatedAt = new Date();
        }

        cart.updatedAt = new Date();
        await this.recalculateCartTotals(cart).toPromise();
        await this.updateCart(cart.id, cart).toPromise();
      }),
      catchError(error => {
        console.error('Error updating cart item:', error);
        throw error;
      })
    );
  }

  // Clear cart
  clearCart(userId: string): Observable<void> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          return;
        }

        cart.items = [];
        cart.subtotal = 0;
        cart.taxAmount = 0;
        cart.shippingAmount = 0;
        cart.discountAmount = 0;
        cart.totalAmount = 0;
        cart.updatedAt = new Date();

        await this.updateCart(cart.id, cart).toPromise();
      }),
      catchError(error => {
        console.error('Error clearing cart:', error);
        throw error;
      })
    );
  }

  // Apply coupon to cart
  applyCoupon(userId: string, couponCode: string): Observable<boolean> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          throw new Error('Cart not found');
        }

        // In a real app, you would validate the coupon against a coupons collection
        // For now, we'll use a simple example
        if (couponCode === 'WELCOME10') {
          cart.couponCode = couponCode;
          cart.couponDiscount = cart.subtotal * 0.1; // 10% discount
          cart.updatedAt = new Date();
          
          await this.recalculateCartTotals(cart).toPromise();
          await this.updateCart(cart.id, cart).toPromise();
          return true;
        }

        return false;
      }),
      catchError(error => {
        console.error('Error applying coupon:', error);
        throw error;
      })
    );
  }

  // Remove coupon from cart
  removeCoupon(userId: string): Observable<void> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          return;
        }

        cart.couponCode = undefined;
        cart.couponDiscount = undefined;
        cart.updatedAt = new Date();
        
        await this.recalculateCartTotals(cart).toPromise();
        await this.updateCart(cart.id, cart).toPromise();
      }),
      catchError(error => {
        console.error('Error removing coupon:', error);
        throw error;
      })
    );
  }

  // Validate cart
  validateCart(userId: string): Observable<CartValidation> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          return {
            isValid: false,
            errors: [{ type: 'product_unavailable' as const, message: 'Cart not found' }],
            warnings: []
          };
        }

        const errors: CartValidationError[] = [];
        const warnings: CartValidationWarning[] = [];

        for (const item of cart.items) {
          const product = await this.productService.getProductById(item.productId);
          
          if (!product) {
            errors.push({
              type: 'product_unavailable',
              message: `Product ${item.productName} is no longer available`,
              itemId: item.id,
              productId: item.productId
            });
            continue;
          }

          if (!product.isActive) {
            errors.push({
              type: 'product_unavailable',
              message: `Product ${item.productName} is not available`,
              itemId: item.id,
              productId: item.productId
            });
            continue;
          }

          if (product.stock < item.quantity) {
            errors.push({
              type: 'out_of_stock',
              message: `Product ${item.productName} has insufficient stock`,
              itemId: item.id,
              productId: item.productId
            });
          } else if (product.stock <= product.minStockLevel) {
            warnings.push({
              type: 'low_stock',
              message: `Product ${item.productName} is running low on stock`,
              itemId: item.id,
              productId: item.productId
            });
          }

          if (product.price !== item.unitPrice) {
            errors.push({
              type: 'price_changed',
              message: `Price for ${item.productName} has changed`,
              itemId: item.id,
              productId: item.productId
            });
          }
        }

        return {
          isValid: errors.length === 0,
          errors,
          warnings
        };
      }),
      catchError(error => {
        console.error('Error validating cart:', error);
        return of({
          isValid: false,
          errors: [{ type: 'product_unavailable' as const, message: 'Error validating cart' }],
          warnings: []
        });
      })
    );
  }

  // Get cart summary
  getCartSummary(userId: string): Observable<CartSummary | null> {
    return from(this.getCartByUserId(userId)).pipe(
      mergeMap(async (cart) => {
        if (!cart) {
          return null;
        }

        return {
          itemCount: cart.items.reduce((total, item) => total + item.quantity, 0),
          subtotal: cart.subtotal,
          taxAmount: cart.taxAmount,
          shippingAmount: cart.shippingAmount,
          discountAmount: cart.discountAmount,
          totalAmount: cart.totalAmount,
          currency: cart.currency
        };
      }),
      catchError(error => {
        console.error('Error getting cart summary:', error);
        throw error;
      })
    );
  }

  // Private methods
  private recalculateCartTotals(cart: Cart): Observable<void> {
    return from(
      (async () => {
        // Calculate subtotal
        cart.subtotal = cart.items.reduce((total: number, item: CartItem) => total + item.totalPrice, 0);
        
        // Calculate tax (example: 18% VAT)
        cart.taxAmount = cart.subtotal * 0.18;
        
        // Calculate shipping (example: free shipping over 500 TL, otherwise 25 TL)
        cart.shippingAmount = cart.subtotal >= 500 ? 0 : 25;
        
        // Apply coupon discount
        const couponDiscount = cart.couponDiscount || 0;
        
        // Calculate total
        cart.totalAmount = cart.subtotal + cart.taxAmount + cart.shippingAmount - couponDiscount;
        
        cart.updatedAt = new Date();
      })()
    );
  }

  private updateCart(cartId: string, cartData: Partial<Cart>): Observable<void> {
    return from(
      (async () => {
        try {
          const cartDoc = doc(this.firestore, 'carts', cartId);
          await updateDoc(cartDoc, {
            ...cartData,
            updatedAt: Timestamp.now()
          });
        } catch (error) {
          console.error('Error updating cart:', error);
          throw error;
        }
      })()
    );
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
