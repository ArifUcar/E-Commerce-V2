import { createReducer, on } from '@ngrx/store';
import { CartItem } from '../../models/cart.model';
import * as CartActions from '../actions/cart.actions';

export interface CartState {
  items: CartItem[];
  loading: boolean;
  error: string | null;
}

export const initialState: CartState = {
  items: [],
  loading: false,
  error: null
};

export const cartReducer = createReducer(
  initialState,
  
  // Load Cart
  on(CartActions.loadCart, (state) => ({
    ...state,
    loading: true,
    error: null
  })),
  
  on(CartActions.loadCartSuccess, (state, { items }) => ({
    ...state,
    items,
    loading: false,
    error: null
  })),
  
  on(CartActions.loadCartFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Add to Cart
  on(CartActions.addToCart, (state, { item }) => {
    const existingItemIndex = state.items.findIndex(
      existingItem => existingItem.productId === item.productId
    );

    if (existingItemIndex >= 0) {
      // Update existing item quantity
      const updatedItems = [...state.items];
      updatedItems[existingItemIndex] = {
        ...updatedItems[existingItemIndex],
        quantity: updatedItems[existingItemIndex].quantity + item.quantity,
        totalPrice: (updatedItems[existingItemIndex].quantity + item.quantity) * updatedItems[existingItemIndex].unitPrice,
        updatedAt: new Date()
      };

      return {
        ...state,
        items: updatedItems
      };
    } else {
      // Add new item
      return {
        ...state,
        items: [...state.items, item]
      };
    }
  }),

  // Remove from Cart
  on(CartActions.removeFromCart, (state, { productId }) => ({
    ...state,
    items: state.items.filter(item => item.productId !== productId)
  })),

  // Update Cart Item
  on(CartActions.updateCartItem, (state, { productId, quantity }) => ({
    ...state,
    items: state.items.map(item =>
      item.productId === productId
        ? {
            ...item,
            quantity,
            totalPrice: item.unitPrice * quantity,
            updatedAt: new Date()
          }
        : item
    )
  })),

  // Clear Cart
  on(CartActions.clearCart, (state) => ({
    ...state,
    items: []
  })),

  // Set Loading
  on(CartActions.setCartLoading, (state, { loading }) => ({
    ...state,
    loading
  })),

  // Clear Cart State
  on(CartActions.clearCartState, () => initialState)
);
