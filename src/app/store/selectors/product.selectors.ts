import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ProductState } from '../reducers/product.reducer';

export const selectProductState = createFeatureSelector<ProductState>('products');

// Basic Selectors
export const selectProducts = createSelector(
  selectProductState,
  (state: ProductState) => state.products
);

export const selectFeaturedProducts = createSelector(
  selectProductState,
  (state: ProductState) => state.featuredProducts
);

export const selectProductsOnSale = createSelector(
  selectProductState,
  (state: ProductState) => state.productsOnSale
);

export const selectCategories = createSelector(
  selectProductState,
  (state: ProductState) => state.categories
);

export const selectCurrentProduct = createSelector(
  selectProductState,
  (state: ProductState) => state.currentProduct
);

export const selectSearchResults = createSelector(
  selectProductState,
  (state: ProductState) => state.searchResults
);

// Pagination Selectors
export const selectTotal = createSelector(
  selectProductState,
  (state: ProductState) => state.total
);

export const selectHasMore = createSelector(
  selectProductState,
  (state: ProductState) => state.hasMore
);

export const selectCurrentPage = createSelector(
  selectProductState,
  (state: ProductState) => state.currentPage
);

export const selectPageSize = createSelector(
  selectProductState,
  (state: ProductState) => state.pageSize
);

// Filter and Sort Selectors
export const selectCurrentFilters = createSelector(
  selectProductState,
  (state: ProductState) => state.currentFilters
);

export const selectCurrentSort = createSelector(
  selectProductState,
  (state: ProductState) => state.currentSort
);

// Loading State Selectors
export const selectProductLoading = createSelector(
  selectProductState,
  (state: ProductState) => state.loading
);

export const selectFeaturedLoading = createSelector(
  selectProductState,
  (state: ProductState) => state.loadingFeatured
);

export const selectOnSaleLoading = createSelector(
  selectProductState,
  (state: ProductState) => state.loadingOnSale
);

export const selectCategoriesLoading = createSelector(
  selectProductState,
  (state: ProductState) => state.loadingCategories
);

export const selectSearchLoading = createSelector(
  selectProductState,
  (state: ProductState) => state.loadingSearch
);

// Error State Selectors
export const selectProductError = createSelector(
  selectProductState,
  (state: ProductState) => state.error
);

export const selectSearchError = createSelector(
  selectProductState,
  (state: ProductState) => state.searchError
);

// Computed Selectors
export const selectProductsCount = createSelector(
  selectProducts,
  (products) => products.length
);

export const selectIsProductsEmpty = createSelector(
  selectProducts,
  (products) => products.length === 0
);

export const selectIsSearchResultsEmpty = createSelector(
  selectSearchResults,
  (results) => results.length === 0
);

export const selectProductById = (productId: string) => createSelector(
  selectProducts,
  (products) => products.find(product => product.id === productId)
);

export const selectProductsByCategory = (categoryId: string) => createSelector(
  selectProducts,
  (products) => products.filter(product => product.category === categoryId)
);

export const selectProductsByPriceRange = (minPrice: number, maxPrice: number) => createSelector(
  selectProducts,
  (products) => products.filter(product => 
    product.price >= minPrice && product.price <= maxPrice
  )
);

export const selectProductsOnSaleCount = createSelector(
  selectProductsOnSale,
  (products) => products.length
);

export const selectFeaturedProductsCount = createSelector(
  selectFeaturedProducts,
  (products) => products.length
);

// Combined Loading State
export const selectAnyProductLoading = createSelector(
  selectProductLoading,
  selectFeaturedLoading,
  selectOnSaleLoading,
  selectCategoriesLoading,
  selectSearchLoading,
  (loading, featuredLoading, onSaleLoading, categoriesLoading, searchLoading) =>
    loading || featuredLoading || onSaleLoading || categoriesLoading || searchLoading
);

// Combined Error State
export const selectAnyProductError = createSelector(
  selectProductError,
  selectSearchError,
  (error, searchError) => error || searchError
);
