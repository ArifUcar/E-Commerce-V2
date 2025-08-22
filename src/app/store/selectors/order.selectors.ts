import { createFeatureSelector, createSelector } from '@ngrx/store';
import { OrderState } from '../reducers/order.reducer';
import { OrderStatus } from '../../models/order.model';

export const selectOrderState = createFeatureSelector<OrderState>('orders');

// Basic selectors
export const selectAllOrders = createSelector(
  selectOrderState,
  (state) => state.orders
);

export const selectCurrentOrder = createSelector(
  selectOrderState,
  (state) => state.currentOrder
);

export const selectOrdersLoading = createSelector(
  selectOrderState,
  (state) => state.loading
);

export const selectOrdersError = createSelector(
  selectOrderState,
  (state) => state.error
);

export const selectCreateOrderLoading = createSelector(
  selectOrderState,
  (state) => state.createLoading
);

export const selectUpdateOrderLoading = createSelector(
  selectOrderState,
  (state) => state.updateLoading
);

// Derived selectors
export const selectOrderById = (orderId: string) => createSelector(
  selectAllOrders,
  (orders) => orders.find(order => order.id === orderId)
);

export const selectOrdersByStatus = (status: OrderStatus) => createSelector(
  selectAllOrders,
  (orders) => orders.filter(order => order.status === status)
);

export const selectPendingOrders = createSelector(
  selectAllOrders,
  (orders) => orders.filter(order => order.status === OrderStatus.PENDING)
);

export const selectProcessingOrders = createSelector(
  selectAllOrders,
  (orders) => orders.filter(order => order.status === OrderStatus.PROCESSING)
);

export const selectShippedOrders = createSelector(
  selectAllOrders,
  (orders) => orders.filter(order => order.status === OrderStatus.SHIPPED)
);

export const selectDeliveredOrders = createSelector(
  selectAllOrders,
  (orders) => orders.filter(order => order.status === OrderStatus.DELIVERED)
);

export const selectCancelledOrders = createSelector(
  selectAllOrders,
  (orders) => orders.filter(order => order.status === OrderStatus.CANCELLED)
);

export const selectOrdersCount = createSelector(
  selectAllOrders,
  (orders) => orders.length
);

export const selectOrdersTotal = createSelector(
  selectAllOrders,
  (orders) => orders.reduce((total, order) => total + order.totalAmount, 0)
);

export const selectRecentOrders = createSelector(
  selectAllOrders,
  (orders) => [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)
);

export const selectOrderStatistics = createSelector(
  selectAllOrders,
  (orders) => ({
    total: orders.length,
    pending: orders.filter(o => o.status === OrderStatus.PENDING).length,
    processing: orders.filter(o => o.status === OrderStatus.PROCESSING).length,
    shipped: orders.filter(o => o.status === OrderStatus.SHIPPED).length,
    delivered: orders.filter(o => o.status === OrderStatus.DELIVERED).length,
    cancelled: orders.filter(o => o.status === OrderStatus.CANCELLED).length,
    totalAmount: orders.reduce((sum, order) => sum + order.totalAmount, 0)
  })
);
