import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, combineLatest, map } from 'rxjs';
import { AppState } from '../../store/app.state';
import { selectUser, selectIsAuthenticated } from '../../store/selectors/auth.selectors';
import { selectProducts, selectProductLoading, selectProductError } from '../../store/selectors/product.selectors';
import { Product } from '../../models/product.model';
import * as ProductActions from '../../store/actions/product.actions';

// Import all product components
import { ProductListComponent } from '../product-list/product-list.component';
import { ProductFiltersComponent } from '../product-filters/product-filters.component';
import { ProductSortingComponent } from '../product-sorting/product-sorting.component';

interface ProductsViewModel {
  currentUser: any;
  isAuthenticated: boolean;
  products: Product[];
  productsLoading: boolean;
  productsError: string | null;
}

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule,
    ProductListComponent,
    ProductFiltersComponent,
    ProductSortingComponent
  ],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductsComponent implements OnInit, OnDestroy {
  vm$: Observable<ProductsViewModel>;
  selectedCategory: string = 'all';
  searchTerm: string = '';
  sortBy: string = 'name';

  private readonly destroy$ = new Subject<void>();

  constructor(
    private store: Store<AppState>,
    private cdr: ChangeDetectorRef
  ) {
    this.vm$ = combineLatest({
      currentUser: this.store.select(selectUser),
      isAuthenticated: this.store.select(selectIsAuthenticated),
      products: this.store.select(selectProducts),
      productsLoading: this.store.select(selectProductLoading),
      productsError: this.store.select(selectProductError)
    }).pipe(
      map(({ currentUser, isAuthenticated, products, productsLoading, productsError }) => ({
        currentUser,
        isAuthenticated,
        products: products || [],
        productsLoading,
        productsError
      }))
    );
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProducts(): void {
    console.log('🔄 Products component: Ürünler yükleniyor...');
    this.store.dispatch(ProductActions.loadProducts({}));
  }

  addToCart(product: Product): void {
    console.log('Adding to cart:', product.name);
    alert(`${product.name} sepete eklendi!`);
  }

  trackByProductId(index: number, product: Product): string {
    return product.id;
  }

  getProductImageUrl(product: Product): string {
    return product.images?.[0]?.url || 'assets/images/placeholder.jpg';
  }

  getProductDescription(product: Product): string {
    const description = product.description || '';
    return description.length > 80 ? `${description.slice(0, 80)}...` : description;
  }

  isProductInStock(product: Product): boolean {
    return product.stock > 0;
  }

  getProductStockText(product: Product): string {
    return this.isProductInStock(product) ? '✓ Stokta' : '✗ Tükendi';
  }

  getProductStockClass(product: Product): string {
    return this.isProductInStock(product) ? 'in-stock' : 'out-of-stock';
  }

  getFilteredProducts(): Observable<Product[]> {
    return this.vm$.pipe(
      map(vm => {
        let filtered = vm.products || [];
        
        // Kategori filtresi
        if (this.selectedCategory !== 'all') {
          filtered = filtered.filter(product => product.category === this.selectedCategory);
        }
        
        // Arama filtresi
        if (this.searchTerm) {
          filtered = filtered.filter(product => 
            product.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
            product.description.toLowerCase().includes(this.searchTerm.toLowerCase())
          );
        }
        
        // Sıralama
        filtered.sort((a, b) => {
          switch (this.sortBy) {
            case 'name':
              return a.name.localeCompare(b.name);
            case 'price-low':
              return a.price - b.price;
            case 'price-high':
              return b.price - a.price;
            case 'newest':
              return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
            default:
              return 0;
          }
        });
        
        return filtered;
      })
    );
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  onSearchChange(event: any): void {
    this.searchTerm = event.target.value;
  }

  onSortChange(event: any): void {
    this.sortBy = event.target.value;
  }

  // Event handlers for child components
  onSearchChanged(searchTerm: string): void {
    this.searchTerm = searchTerm;
    console.log('🔍 Search changed:', searchTerm);
  }

  onSortChanged(sort: any): void {
    if (sort.field === 'name') {
      this.sortBy = sort.direction === 'asc' ? 'name' : 'name-desc';
    } else if (sort.field === 'price') {
      this.sortBy = sort.direction === 'asc' ? 'price-low' : 'price-high';
    } else if (sort.field === 'createdAt') {
      this.sortBy = sort.direction === 'desc' ? 'newest' : 'oldest';
    }
    console.log('📊 Sort changed:', sort);
  }

  onFiltersChanged(filters: any): void {
    if (filters.category) {
      this.selectedCategory = filters.category;
    }
    if (filters.priceRange) {
      // Handle price range filtering
      console.log('💰 Price range changed:', filters.priceRange);
    }
    if (filters.brands) {
      // Handle brand filtering
      console.log('🏷️ Brands changed:', filters.brands);
    }
    console.log('🔧 Filters changed:', filters);
  }
}
