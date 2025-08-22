import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { catchError, map, mergeMap, switchMap, tap } from 'rxjs/operators';
import { of, from } from 'rxjs';
import { Router } from '@angular/router';

import { ProductService } from '../../services/product.service';
import * as ProductActions from '../actions/product.actions';
import { ProductState } from '../reducers/product.reducer';

@Injectable()
export class ProductEffects {
  private actions$ = inject(Actions);
  private productService = inject(ProductService);
  private store = inject(Store<{ product: ProductState }>);
  private router = inject(Router);

  // Load Products Effect
  loadProducts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.loadProducts),
      switchMap(({ filters, sort, page, limit }) =>
        from(this.productService.getProducts(filters, sort, limit || 20)).pipe(
          map((products) => {
            // Calculate total and hasMore based on products length
            const total = products.length;
            const hasMore = total === (limit || 20);
            return ProductActions.loadProductsSuccess({ products, total, hasMore });
          }),
          catchError((error) =>
            of(ProductActions.loadProductsFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Load Single Product Effect
  loadProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.loadProduct),
      switchMap(({ productId }) =>
        from(this.productService.getProductById(productId)).pipe(
          map((product) => {
            if (product) {
              return ProductActions.loadProductSuccess({ product });
            } else {
              throw new Error('Product not found');
            }
          }),
          catchError((error) =>
            of(ProductActions.loadProductFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Search Products Effect
  searchProducts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.searchProducts),
      switchMap(({ query, filters, sort }) =>
        from(this.productService.searchProducts(query, 20)).pipe(
          map((products) => {
            const total = products.length;
            return ProductActions.searchProductsSuccess({ products, total });
          }),
          catchError((error) =>
            of(ProductActions.searchProductsFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Load Featured Products Effect
  loadFeaturedProducts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.loadFeaturedProducts),
      switchMap(() =>
        from(this.productService.getFeaturedProducts()).pipe(
          map((products) => ProductActions.loadFeaturedProductsSuccess({ products })),
          catchError((error) =>
            of(ProductActions.loadFeaturedProductsFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Load Products on Sale Effect
  loadProductsOnSale$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.loadProductsOnSale),
      switchMap(() =>
        from(this.productService.getProductsOnSale()).pipe(
          map((products) => ProductActions.loadProductsOnSaleSuccess({ products })),
          catchError((error) =>
            of(ProductActions.loadProductsOnSaleFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Load Categories Effect
  loadCategories$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.loadCategories),
      switchMap(() =>
        from(this.productService.getProductCategories()).pipe(
          map((categories) => ProductActions.loadCategoriesSuccess({ categories })),
          catchError((error) =>
            of(ProductActions.loadCategoriesFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Load More Products Effect
  loadMoreProducts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.loadMoreProducts),
      mergeMap(() => {
        const state = this.store.select(state => state.product);
        return state.pipe(
          map((productState) => {
            const { currentFilters, currentSort, currentPage, pageSize } = productState;
            return ProductActions.loadProducts({
              filters: currentFilters || undefined,
              sort: currentSort || undefined,
              page: currentPage,
              limit: pageSize
            });
          })
        );
      })
    )
  );

  // Navigation Effect for Product Detail
  navigateToProductDetail$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(ProductActions.loadProductSuccess),
        tap(({ product }) => {
          // Navigate to product detail page if not already there
          const currentUrl = this.router.url;
          const expectedUrl = `/products/${product.id}`;
          if (!currentUrl.includes(expectedUrl)) {
            this.router.navigate([expectedUrl]);
          }
        })
      ),
    { dispatch: false }
  );

  // Clear Search Results Effect
  clearSearchResults$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.clearFilters, ProductActions.clearSort),
      map(() => ProductActions.clearProductState())
    )
  );

  // Create Product Effect
  createProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.createProduct),
      switchMap(({ product }) =>
        from(this.productService.createProduct(product)).pipe(
          switchMap((productId) => 
            from(this.productService.getProductById(productId)).pipe(
              map((newProduct) => {
                if (newProduct) {
                  return ProductActions.createProductSuccess({ product: newProduct });
                } else {
                  throw new Error('Product could not be created');
                }
              })
            )
          ),
          catchError((error) =>
            of(ProductActions.createProductFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Update Product Effect
  updateProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.updateProduct),
      switchMap(({ productId, updates }) =>
        from(this.productService.updateProduct(productId, updates)).pipe(
          switchMap(() => 
            from(this.productService.getProductById(productId)).pipe(
              map((updatedProduct) => {
                if (updatedProduct) {
                  return ProductActions.updateProductSuccess({ product: updatedProduct });
                } else {
                  throw new Error('Product could not be updated');
                }
              })
            )
          ),
          catchError((error) =>
            of(ProductActions.updateProductFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // Delete Product Effect
  deleteProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductActions.deleteProduct),
      switchMap(({ productId }) =>
        from(this.productService.deleteProduct(productId)).pipe(
          map(() => ProductActions.deleteProductSuccess({ productId })),
          catchError((error) =>
            of(ProductActions.deleteProductFailure({ error: error.message }))
          )
        )
      )
    )
  );
}
