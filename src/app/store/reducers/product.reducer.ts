import { createReducer, on } from '@ngrx/store';
import { Product, ProductFilter, ProductSort } from '../../models/product.model';
import * as ProductActions from '../actions/product.actions';

export interface ProductState {
  products: Product[];
  featuredProducts: Product[];
  productsOnSale: Product[];
  categories: any[];
  currentProduct: Product | null;
  searchResults: Product[];
  
  // Pagination
  total: number;
  hasMore: boolean;
  currentPage: number;
  pageSize: number;
  
  // Filters and Sorting
  currentFilters: ProductFilter | null;
  currentSort: ProductSort | null;
  
  // Loading States
  loading: boolean;
  loadingFeatured: boolean;
  loadingOnSale: boolean;
  loadingCategories: boolean;
  loadingSearch: boolean;
  
  // Error States
  error: string | null;
  searchError: string | null;
}

export const initialState: ProductState = {
  products: [],
  featuredProducts: [],
  productsOnSale: [],
  categories: [],
  currentProduct: null,
  searchResults: [],
  
  // Pagination
  total: 0,
  hasMore: false,
  currentPage: 1,
  pageSize: 12,
  
  // Filters and Sorting
  currentFilters: null,
  currentSort: null,
  
  // Loading States
  loading: false,
  loadingFeatured: false,
  loadingOnSale: false,
  loadingCategories: false,
  loadingSearch: false,
  
  // Error States
  error: null,
  searchError: null
};

export const productReducer = createReducer(
  initialState,
  
  // Load Products
  on(ProductActions.loadProducts, (state) => ({
    ...state,
    loading: true,
    error: null
  })),
  
  on(ProductActions.loadProductsSuccess, (state, { products, total, hasMore }) => ({
    ...state,
    products: products, // Mevcut ürünleri temizle, yeni ürünleri ekle
    total,
    hasMore,
    loading: false,
    error: null
  })),
  
  on(ProductActions.loadProductsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),
  
  // Load Single Product
  on(ProductActions.loadProduct, (state) => ({
    ...state,
    loading: true,
    error: null
  })),
  
  on(ProductActions.loadProductSuccess, (state, { product }) => ({
    ...state,
    currentProduct: product,
    loading: false,
    error: null
  })),
  
  on(ProductActions.loadProductFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),
  
  // Search Products
  on(ProductActions.searchProducts, (state) => ({
    ...state,
    loadingSearch: true,
    searchError: null
  })),
  
  on(ProductActions.searchProductsSuccess, (state, { products, total }) => ({
    ...state,
    searchResults: products,
    total,
    loadingSearch: false,
    searchError: null
  })),
  
  on(ProductActions.searchProductsFailure, (state, { error }) => ({
    ...state,
    loadingSearch: false,
    searchError: error
  })),
  
  // Load Featured Products
  on(ProductActions.loadFeaturedProducts, (state) => ({
    ...state,
    loadingFeatured: true,
    error: null
  })),
  
  on(ProductActions.loadFeaturedProductsSuccess, (state, { products }) => ({
    ...state,
    featuredProducts: products,
    loadingFeatured: false,
    error: null
  })),
  
  on(ProductActions.loadFeaturedProductsFailure, (state, { error }) => ({
    ...state,
    loadingFeatured: false,
    error
  })),
  
  // Load Products on Sale
  on(ProductActions.loadProductsOnSale, (state) => ({
    ...state,
    loadingOnSale: true,
    error: null
  })),
  
  on(ProductActions.loadProductsOnSaleSuccess, (state, { products }) => ({
    ...state,
    productsOnSale: products,
    loadingOnSale: false,
    error: null
  })),
  
  on(ProductActions.loadProductsOnSaleFailure, (state, { error }) => ({
    ...state,
    loadingOnSale: false,
    error
  })),
  
  // Load Categories
  on(ProductActions.loadCategories, (state) => ({
    ...state,
    loadingCategories: true,
    error: null
  })),
  
  on(ProductActions.loadCategoriesSuccess, (state, { categories }) => ({
    ...state,
    categories,
    loadingCategories: false,
    error: null
  })),
  
  on(ProductActions.loadCategoriesFailure, (state, { error }) => ({
    ...state,
    loadingCategories: false,
    error
  })),
  
  // Update Filters and Sort
  on(ProductActions.updateFilters, (state, { filters }) => ({
    ...state,
    currentFilters: filters,
    currentPage: 1, // Reset to first page when filters change
    products: [] // Clear existing products to load new filtered results
  })),
  
  on(ProductActions.updateSort, (state, { sort }) => ({
    ...state,
    currentSort: sort,
    currentPage: 1, // Reset to first page when sort changes
    products: [] // Clear existing products to load new sorted results
  })),
  
  on(ProductActions.clearFilters, (state) => ({
    ...state,
    currentFilters: null,
    currentPage: 1,
    products: []
  })),
  
  on(ProductActions.clearSort, (state) => ({
    ...state,
    currentSort: null,
    currentPage: 1,
    products: []
  })),
  
  // Pagination
  on(ProductActions.loadMoreProducts, (state) => ({
    ...state,
    currentPage: state.currentPage + 1
  })),
  
  on(ProductActions.resetPagination, (state) => ({
    ...state,
    currentPage: 1,
    products: [],
    hasMore: false
  })),
  
  // Clear State
  on(ProductActions.clearProductState, () => initialState),

  // Create Product
  on(ProductActions.createProductSuccess, (state, { product }) => ({
    ...state,
    products: [product, ...state.products],
    error: null
  })),

  on(ProductActions.createProductFailure, (state, { error }) => ({
    ...state,
    error
  })),

  // Update Product
  on(ProductActions.updateProductSuccess, (state, { product }) => ({
    ...state,
    products: state.products.map(p => p.id === product.id ? product : p),
    currentProduct: state.currentProduct?.id === product.id ? product : state.currentProduct,
    featuredProducts: state.featuredProducts.map(p => p.id === product.id ? product : p),
    productsOnSale: state.productsOnSale.map(p => p.id === product.id ? product : p),
    searchResults: state.searchResults.map(p => p.id === product.id ? product : p),
    error: null
  })),

  on(ProductActions.updateProductFailure, (state, { error }) => ({
    ...state,
    error
  })),

  // Delete Product
  on(ProductActions.deleteProductSuccess, (state, { productId }) => ({
    ...state,
    products: state.products.filter(p => p.id !== productId),
    featuredProducts: state.featuredProducts.filter(p => p.id !== productId),
    productsOnSale: state.productsOnSale.filter(p => p.id !== productId),
    searchResults: state.searchResults.filter(p => p.id !== productId),
    currentProduct: state.currentProduct?.id === productId ? null : state.currentProduct,
    error: null
  })),

  on(ProductActions.deleteProductFailure, (state, { error }) => ({
    ...state,
    error
  }))
);
