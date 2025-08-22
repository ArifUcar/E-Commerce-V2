import { createAction, props } from '@ngrx/store';
import { CartItem } from '../../models/cart.model';

// Add to Cart Actions
export const addToCart = createAction(
  '[Cart] Add to Cart',
  props<{ item: CartItem }>()
);

export const addToCartSuccess = createAction(
  '[Cart] Add to Cart Success',
  props<{ item: CartItem }>()
);

export const addToCartFailure = createAction(
  '[Cart] Add to Cart Failure',
  props<{ error: string }>()
);

// Remove from Cart Actions
export const removeFromCart = createAction(
  '[Cart] Remove from Cart',
  props<{ productId: string }>()
);

export const removeFromCartSuccess = createAction(
  '[Cart] Remove from Cart Success',
  props<{ productId: string }>()
);

export const removeFromCartFailure = createAction(
  '[Cart] Remove from Cart Failure',
  props<{ error: string }>()
);

// Update Cart Item Actions
export const updateCartItem = createAction(
  '[Cart] Update Cart Item',
  props<{ productId: string; quantity: number }>()
);

export const updateCartItemSuccess = createAction(
  '[Cart] Update Cart Item Success',
  props<{ productId: string; quantity: number }>()
);

export const updateCartItemFailure = createAction(
  '[Cart] Update Cart Item Failure',
  props<{ error: string }>()
);

// Load Cart Actions
export const loadCart = createAction('[Cart] Load Cart');

export const loadCartSuccess = createAction(
  '[Cart] Load Cart Success',
  props<{ items: CartItem[] }>()
);

export const loadCartFailure = createAction(
  '[Cart] Load Cart Failure',
  props<{ error: string }>()
);

// Clear Cart Actions
export const clearCart = createAction('[Cart] Clear Cart');

export const clearCartSuccess = createAction('[Cart] Clear Cart Success');

export const clearCartFailure = createAction(
  '[Cart] Clear Cart Failure',
  props<{ error: string }>()
);

// Cart State Actions
export const setCartLoading = createAction(
  '[Cart] Set Loading',
  props<{ loading: boolean }>()
);

export const clearCartState = createAction('[Cart] Clear Cart State');
