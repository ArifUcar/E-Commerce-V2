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

interface HomeViewModel {
  currentUser: any;
  isAuthenticated: boolean;
  products: Product[];
  productsLoading: boolean;
  productsError: string | null;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit, OnDestroy {
  // ViewModel for better performance
  vm$: Observable<HomeViewModel>;
  
  private readonly destroy$ = new Subject<void>();

  constructor(
    private store: Store<AppState>,
    private cdr: ChangeDetectorRef
  ) {
    // Combine all selectors into a single observable for better performance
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
    console.log('🔄 Home component: Ürünler yükleniyor...');
    this.store.dispatch(ProductActions.loadProducts({}));
  }

  addToCart(product: Product): void {
    // TODO: Implement add to cart functionality
    console.log('Adding to cart:', product.name);
    alert(`${product.name} sepete eklendi!`);
  }

  trackByProductId(index: number, product: Product): string {
    return product.id;
  }

  // Helper methods for template
  getProductImageUrl(product: Product): string {
    return product.images?.[0]?.url || 'assets/images/placeholder.jpg';
  }

  getProductDescription(product: Product): string {
    const description = product.description || '';
    return description.length > 60 ? `${description.slice(0, 60)}...` : description;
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
}
