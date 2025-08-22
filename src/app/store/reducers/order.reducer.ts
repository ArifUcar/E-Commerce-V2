import { createReducer, on } from '@ngrx/store';
import { Order, OrderStatus } from '../../models/order.model';
import * as OrderActions from '../actions/order.actions';

export interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  loading: boolean;
  error: string | null;
  createLoading: boolean;
  updateLoading: boolean;
}

export const initialState: OrderState = {
  orders: [],
  currentOrder: null,
  loading: false,
  error: null,
  createLoading: false,
  updateLoading: false
};

export const orderReducer = createReducer(
  initialState,

  // Load Orders
  on(OrderActions.loadOrders, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(OrderActions.loadOrdersSuccess, (state, { orders }) => ({
    ...state,
    orders,
    loading: false,
    error: null
  })),

  on(OrderActions.loadOrdersFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Load Order by ID
  on(OrderActions.loadOrder, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(OrderActions.loadOrderSuccess, (state, { order }) => ({
    ...state,
    currentOrder: order,
    loading: false,
    error: null
  })),

  on(OrderActions.loadOrderFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Create Order
  on(OrderActions.createOrder, (state) => ({
    ...state,
    createLoading: true,
    error: null
  })),

  on(OrderActions.createOrderSuccess, (state, { order }) => ({
    ...state,
    orders: [order, ...state.orders],
    currentOrder: order,
    createLoading: false,
    error: null
  })),

  on(OrderActions.createOrderFailure, (state, { error }) => ({
    ...state,
    createLoading: false,
    error
  })),

  // Update Order Status
  on(OrderActions.updateOrderStatus, (state) => ({
    ...state,
    updateLoading: true,
    error: null
  })),

  on(OrderActions.updateOrderStatusSuccess, (state, { orderId, status }) => ({
    ...state,
    orders: state.orders.map(order => 
      order.id === orderId 
        ? { ...order, status, updatedAt: new Date() }
        : order
    ),
    currentOrder: state.currentOrder?.id === orderId
      ? { ...state.currentOrder, status, updatedAt: new Date() }
      : state.currentOrder,
    updateLoading: false,
    error: null
  })),

  on(OrderActions.updateOrderStatusFailure, (state, { error }) => ({
    ...state,
    updateLoading: false,
    error
  })),

  // Cancel Order
  on(OrderActions.cancelOrder, (state) => ({
    ...state,
    updateLoading: true,
    error: null
  })),

  on(OrderActions.cancelOrderSuccess, (state, { orderId }) => ({
    ...state,
    orders: state.orders.map(order => 
      order.id === orderId 
        ? { ...order, status: OrderStatus.CANCELLED, updatedAt: new Date() }
        : order
    ),
    currentOrder: state.currentOrder?.id === orderId
      ? { ...state.currentOrder, status: OrderStatus.CANCELLED, updatedAt: new Date() }
      : state.currentOrder,
    updateLoading: false,
    error: null
  })),

  on(OrderActions.cancelOrderFailure, (state, { error }) => ({
    ...state,
    updateLoading: false,
    error
  })),

  // Load User Orders
  on(OrderActions.loadUserOrders, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(OrderActions.loadUserOrdersSuccess, (state, { orders }) => ({
    ...state,
    orders,
    loading: false,
    error: null
  })),

  on(OrderActions.loadUserOrdersFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Clear Orders
  on(OrderActions.clearOrders, (state) => ({
    ...state,
    orders: [],
    currentOrder: null,
    error: null
  })),

  // Set Current Order
  on(OrderActions.setCurrentOrder, (state, { order }) => ({
    ...state,
    currentOrder: order
  }))
);
