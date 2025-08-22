import { createAction, props } from '@ngrx/store';
import { Product, ProductFilter, ProductSort } from '../../models/product.model';

// Load Products Actions
export const loadProducts = createAction(
  '[Product] Load Products',
  props<{ filters?: ProductFilter; sort?: ProductSort; page?: number; limit?: number }>()
);

export const loadProductsSuccess = createAction(
  '[Product] Load Products Success',
  props<{ products: Product[]; total: number; hasMore: boolean }>()
);

export const loadProductsFailure = createAction(
  '[Product] Load Products Failure',
  props<{ error: string }>()
);

// Load Single Product Actions
export const loadProduct = createAction(
  '[Product] Load Product',
  props<{ productId: string }>()
);

export const loadProductSuccess = createAction(
  '[Product] Load Product Success',
  props<{ product: Product }>()
);

export const loadProductFailure = createAction(
  '[Product] Load Product Failure',
  props<{ error: string }>()
);

// Search Products Actions
export const searchProducts = createAction(
  '[Product] Search Products',
  props<{ query: string; filters?: ProductFilter; sort?: ProductSort }>()
);

export const searchProductsSuccess = createAction(
  '[Product] Search Products Success',
  props<{ products: Product[]; total: number }>()
);

export const searchProductsFailure = createAction(
  '[Product] Search Products Failure',
  props<{ error: string }>()
);

// Load Featured Products Actions
export const loadFeaturedProducts = createAction('[Product] Load Featured Products');

export const loadFeaturedProductsSuccess = createAction(
  '[Product] Load Featured Products Success',
  props<{ products: Product[] }>()
);

export const loadFeaturedProductsFailure = createAction(
  '[Product] Load Featured Products Failure',
  props<{ error: string }>()
);

// Load Products on Sale Actions
export const loadProductsOnSale = createAction('[Product] Load Products on Sale');

export const loadProductsOnSaleSuccess = createAction(
  '[Product] Load Products on Sale Success',
  props<{ products: Product[] }>()
);

export const loadProductsOnSaleFailure = createAction(
  '[Product] Load Products on Sale Failure',
  props<{ error: string }>()
);

// Load Categories Actions
export const loadCategories = createAction('[Product] Load Categories');

export const loadCategoriesSuccess = createAction(
  '[Product] Load Categories Success',
  props<{ categories: any[] }>()
);

export const loadCategoriesFailure = createAction(
  '[Product] Load Categories Failure',
  props<{ error: string }>()
);

// Filter and Sort Actions
export const updateFilters = createAction(
  '[Product] Update Filters',
  props<{ filters: ProductFilter }>()
);

export const updateSort = createAction(
  '[Product] Update Sort',
  props<{ sort: ProductSort }>()
);

export const clearFilters = createAction('[Product] Clear Filters');

export const clearSort = createAction('[Product] Clear Sort');

// Pagination Actions
export const loadMoreProducts = createAction('[Product] Load More Products');

export const resetPagination = createAction('[Product] Reset Pagination');

// Clear State Actions
export const clearProductState = createAction('[Product] Clear Product State');

// CRUD Actions
export const createProduct = createAction(
  '[Product] Create Product',
  props<{ product: Partial<Product> }>()
);

export const createProductSuccess = createAction(
  '[Product] Create Product Success',
  props<{ product: Product }>()
);

export const createProductFailure = createAction(
  '[Product] Create Product Failure',
  props<{ error: string }>()
);

export const updateProduct = createAction(
  '[Product] Update Product',
  props<{ productId: string; updates: Partial<Product> }>()
);

export const updateProductSuccess = createAction(
  '[Product] Update Product Success',
  props<{ product: Product }>()
);

export const updateProductFailure = createAction(
  '[Product] Update Product Failure',
  props<{ error: string }>()
);

export const deleteProduct = createAction(
  '[Product] Delete Product',
  props<{ productId: string }>()
);

export const deleteProductSuccess = createAction(
  '[Product] Delete Product Success',
  props<{ productId: string }>()
);

export const deleteProductFailure = createAction(
  '[Product] Delete Product Failure',
  props<{ error: string }>()
);
