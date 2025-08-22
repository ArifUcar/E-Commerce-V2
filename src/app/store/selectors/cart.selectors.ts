import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CartState } from '../reducers/cart.reducer';

export const selectCartState = createFeatureSelector<CartState>('cart');

export const selectCartItems = createSelector(
  selectCartState,
  (state: CartState) => state.items
);

export const selectCartLoading = createSelector(
  selectCartState,
  (state: CartState) => state.loading
);

export const selectCartError = createSelector(
  selectCartState,
  (state: CartState) => state.error
);

export const selectCartSummary = createSelector(
  selectCartState,
  (state: CartState) => {
    const items = state.items;
    const subtotal = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const taxAmount = subtotal * 0.18; // %18 KDV
    const shippingAmount = subtotal > 100 ? 0 : 15; // 100 TL üzeri ücretsiz kargo
    const discountAmount = 0; // İndirim kuponları için
    const totalAmount = subtotal + taxAmount + shippingAmount - discountAmount;

    return {
      subtotal,
      taxAmount,
      shippingAmount,
      discountAmount,
      totalAmount,
      currency: 'TRY'
    };
  }
);

export const selectCartItemCount = createSelector(
  selectCartState,
  (state: CartState) => state.items.reduce((sum, item) => sum + item.quantity, 0)
);

export const selectCartTotal = createSelector(
  selectCartState,
  (state: CartState) => state.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0)
);

export const selectCartItemById = (productId: string) => createSelector(
  selectCartState,
  (state: CartState) => state.items.find(item => item.productId === productId)
);

export const selectCartValidation = createSelector(
  selectCartState,
  (state: CartState) => {
    const items = state.items;
    const errors: any[] = [];
    const warnings: any[] = [];

    items.forEach(item => {
      if (item.stockLevel === 0) {
        errors.push({
          type: 'out_of_stock',
          message: `${item.productName} stokta bulunmamaktadır.`,
          itemId: item.id,
          productId: item.productId
        });
      } else if (item.stockLevel <= 5 && item.quantity > item.stockLevel) {
        warnings.push({
          type: 'low_stock',
          message: `${item.productName} için yeterli stok bulunmamaktadır.`,
          itemId: item.id,
          productId: item.productId
        });
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
);
