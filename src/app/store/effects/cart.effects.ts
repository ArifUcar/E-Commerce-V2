import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of, from } from 'rxjs';
import { map, mergeMap, catchError, withLatestFrom, switchMap } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { ProductService } from '../../services/product.service';
import * as CartActions from '../actions/cart.actions';
import { CartItem } from '../../models/cart.model';

@Injectable()
export class CartEffects {
  private actions$ = inject(Actions);
  private cartService = inject(CartService);
  private authService = inject(AuthService);
  private productService = inject(ProductService);
  private store = inject(Store);

  // Load Cart Effect
  loadCart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.loadCart),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of(CartActions.loadCartFailure({ error: 'Kullanıcı girişi yapılmamış' }));
        }

        return this.cartService.getOrCreateCart(user.uid).pipe(
          map(cart => CartActions.loadCartSuccess({ items: cart.items })),
          catchError(error => of(CartActions.loadCartFailure({ error: error.message })))
        );
      })
    )
  );

  // Add to Cart Effect
  addToCart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.addToCart),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of(CartActions.addToCartFailure({ error: 'Kullanıcı girişi yapılmamış' }));
        }

        // We need to get the product first since CartItem doesn't have the product object
        return from(this.productService.getProductById(action.item.productId)).pipe(
          mergeMap(product => {
            if (!product) {
              return of(CartActions.addToCartFailure({ error: 'Ürün bulunamadı' }));
            }
            return this.cartService.addToCart(user.uid, product, action.item.quantity).pipe(
              map(() => CartActions.addToCartSuccess({ item: action.item })),
              catchError(error => of(CartActions.addToCartFailure({ error: error.message })))
            );
          }),
          catchError(error => of(CartActions.addToCartFailure({ error: 'Ürün bilgisi alınamadı' })))
        );
      })
    )
  );

  // Remove from Cart Effect
  removeFromCart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.removeFromCart),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of(CartActions.removeFromCartFailure({ error: 'Kullanıcı girişi yapılmamış' }));
        }

        return this.cartService.removeFromCart(user.uid, action.productId).pipe(
          map(() => CartActions.removeFromCartSuccess({ productId: action.productId })),
          catchError(error => of(CartActions.removeFromCartFailure({ error: error.message })))
        );
      })
    )
  );

  // Update Cart Item Effect
  updateCartItem$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.updateCartItem),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of(CartActions.updateCartItemFailure({ error: 'Kullanıcı girişi yapılmamış' }));
        }

        return this.cartService.updateCartItem(user.uid, action.productId, action.quantity).pipe(
          map(() => CartActions.updateCartItemSuccess({ productId: action.productId, quantity: action.quantity })),
          catchError(error => of(CartActions.updateCartItemFailure({ error: error.message })))
        );
      })
    )
  );

  // Clear Cart Effect
  clearCart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.clearCart),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of(CartActions.clearCartFailure({ error: 'Kullanıcı girişi yapılmamış' }));
        }

        return this.cartService.clearCart(user.uid).pipe(
          map(() => CartActions.clearCartSuccess()),
          catchError(error => of(CartActions.clearCartFailure({ error: error.message })))
        );
      })
    )
  );

  // Sync Cart with Firestore Effect
  syncCartWithFirestore$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        CartActions.addToCartSuccess,
        CartActions.removeFromCartSuccess,
        CartActions.updateCartItemSuccess,
        CartActions.clearCartSuccess
      ),
      withLatestFrom(this.authService.currentUser$),
      switchMap(([action, user]) => {
        if (!user) {
          return of();
        }

        // Reload cart to sync with Firestore
        return of(CartActions.loadCart());
      })
    )
  );

  // Validate Cart Effect
  validateCart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.loadCartSuccess),
      withLatestFrom(this.authService.currentUser$),
      mergeMap(([action, user]) => {
        if (!user) {
          return of();
        }
        return this.cartService.validateCart(user.uid).pipe(
          map(validation => {
            if (!validation.isValid) {
              // Handle validation errors
              console.warn('Cart validation failed:', validation.errors);
            }
            return { type: '[Cart] Validation Complete', validation };
          }),
          catchError(error => {
            console.error('Cart validation error:', error);
            return of();
          })
        );
      })
    )
  );
}
