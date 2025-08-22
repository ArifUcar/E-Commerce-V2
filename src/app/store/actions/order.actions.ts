import { createAction, props } from '@ngrx/store';
import { Order, OrderStatus, OrderFilter, OrderSort } from '../../models/order.model';

// Load Orders
export const loadOrders = createAction(
  '[Order] Load Orders',
  props<{ filter?: OrderFilter; sort?: OrderSort }>()
);

export const loadOrdersSuccess = createAction(
  '[Order] Load Orders Success',
  props<{ orders: Order[] }>()
);

export const loadOrdersFailure = createAction(
  '[Order] Load Orders Failure',
  props<{ error: string }>()
);

// Load Order by ID
export const loadOrder = createAction(
  '[Order] Load Order',
  props<{ orderId: string }>()
);

export const loadOrderSuccess = createAction(
  '[Order] Load Order Success',
  props<{ order: Order }>()
);

export const loadOrderFailure = createAction(
  '[Order] Load Order Failure',
  props<{ error: string }>()
);

// Create Order
export const createOrder = createAction(
  '[Order] Create Order',
  props<{ orderData: Partial<Order> }>()
);

export const createOrderSuccess = createAction(
  '[Order] Create Order Success',
  props<{ order: Order }>()
);

export const createOrderFailure = createAction(
  '[Order] Create Order Failure',
  props<{ error: string }>()
);

// Update Order Status
export const updateOrderStatus = createAction(
  '[Order] Update Order Status',
  props<{ orderId: string; status: OrderStatus; comment?: string }>()
);

export const updateOrderStatusSuccess = createAction(
  '[Order] Update Order Status Success',
  props<{ orderId: string; status: OrderStatus }>()
);

export const updateOrderStatusFailure = createAction(
  '[Order] Update Order Status Failure',
  props<{ error: string }>()
);

// Cancel Order
export const cancelOrder = createAction(
  '[Order] Cancel Order',
  props<{ orderId: string; reason?: string }>()
);

export const cancelOrderSuccess = createAction(
  '[Order] Cancel Order Success',
  props<{ orderId: string }>()
);

export const cancelOrderFailure = createAction(
  '[Order] Cancel Order Failure',
  props<{ error: string }>()
);

// Load User Orders
export const loadUserOrders = createAction(
  '[Order] Load User Orders',
  props<{ userId: string; limitCount?: number }>()
);

export const loadUserOrdersSuccess = createAction(
  '[Order] Load User Orders Success',
  props<{ orders: Order[] }>()
);

export const loadUserOrdersFailure = createAction(
  '[Order] Load User Orders Failure',
  props<{ error: string }>()
);

// Clear Orders
export const clearOrders = createAction('[Order] Clear Orders');

// Set Current Order
export const setCurrentOrder = createAction(
  '[Order] Set Current Order',
  props<{ order: Order | null }>()
);
