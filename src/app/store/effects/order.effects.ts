import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of, from } from 'rxjs';
import { map, mergeMap, catchError, withLatestFrom, switchMap } from 'rxjs/operators';

import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import * as OrderActions from '../actions/order.actions';

@Injectable()
export class OrderEffects {
  private actions$ = inject(Actions);
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
  private store = inject(Store);

  // Load Orders Effect
  loadOrders$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OrderActions.loadOrders),
      mergeMap(action => 
        from(this.orderService.getAllOrders(action.filter, action.sort)).pipe(
          map(orders => OrderActions.loadOrdersSuccess({ orders })),
          catchError(error => of(OrderActions.loadOrdersFailure({ error: error.message })))
        )
      )
    )
  );

  // Load Order by ID Effect
  loadOrder$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OrderActions.loadOrder),
      mergeMap(action => 
        from(this.orderService.getOrderById(action.orderId)).pipe(
          map(order => {
            if (order) {
              return OrderActions.loadOrderSuccess({ order });
            } else {
              return OrderActions.loadOrderFailure({ error: 'Sipariş bulunamadı' });
            }
          }),
          catchError(error => of(OrderActions.loadOrderFailure({ error: error.message })))
        )
      )
    )
  );

  // Create Order Effect
  createOrder$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OrderActions.createOrder),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of(OrderActions.createOrderFailure({ error: 'Kullanıcı girişi yapılmamış' }));
        }

        const orderData = {
          ...action.orderData,
          userId: user.uid
        };

        return from(this.orderService.createOrder(orderData)).pipe(
          switchMap(orderId => 
            from(this.orderService.getOrderById(orderId)).pipe(
              map(order => {
                if (order) {
                  return OrderActions.createOrderSuccess({ order });
                } else {
                  return OrderActions.createOrderFailure({ error: 'Sipariş oluşturulamadı' });
                }
              })
            )
          ),
          catchError(error => of(OrderActions.createOrderFailure({ error: error.message })))
        );
      })
    )
  );

  // Update Order Status Effect
  updateOrderStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OrderActions.updateOrderStatus),
      mergeMap(action => 
        from(this.orderService.updateOrderStatus(action.orderId, action.status, action.comment)).pipe(
          map(() => OrderActions.updateOrderStatusSuccess({ 
            orderId: action.orderId, 
            status: action.status 
          })),
          catchError(error => of(OrderActions.updateOrderStatusFailure({ error: error.message })))
        )
      )
    )
  );

  // Cancel Order Effect
  cancelOrder$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OrderActions.cancelOrder),
      mergeMap(action => 
        from(this.orderService.cancelOrder(action.orderId, action.reason)).pipe(
          map(() => OrderActions.cancelOrderSuccess({ orderId: action.orderId })),
          catchError(error => of(OrderActions.cancelOrderFailure({ error: error.message })))
        )
      )
    )
  );

  // Load User Orders Effect
  loadUserOrders$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OrderActions.loadUserOrders),
      mergeMap(action => 
        from(this.orderService.getOrdersByUserId(action.userId, action.limitCount)).pipe(
          map(orders => OrderActions.loadUserOrdersSuccess({ orders })),
          catchError(error => of(OrderActions.loadUserOrdersFailure({ error: error.message })))
        )
      )
    )
  );
}
