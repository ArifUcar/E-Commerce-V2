import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, debounceTime, distinctUntilChanged, switchMap, map, of } from 'rxjs';
import { AuthService, AuthUser } from '../../services/auth.service';
import { selectCartItemCount } from '../../store/selectors/cart.selectors';
import { selectProducts } from '../../store/selectors/product.selectors';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  template: `
    <header class="header">
      <div class="header-container">
        <div class="header-left">
          <a routerLink="/" class="logo">
            <h1>TFunny Hat Store</h1>
          </a>
        </div>

        <!-- Search Section -->
        <div class="header-search">
          <div class="search-container">
            <input 
              type="text" 
              formControlName="searchQuery"
              placeholder="Ürün ara..."
              class="search-input"
              (focus)="showSearchResults = true"
              (blur)="onSearchBlur()"
            />
            <button 
              type="button"
              (click)="clearSearch()" 
              class="clear-btn"
              *ngIf="hasSearchQuery()"
            >
              ✕
            </button>
          </div>
          
          <!-- Search Results Dropdown -->
          <div class="search-results-dropdown" *ngIf="showSearchResults && hasSearchQuery() && (searchResults$ | async)?.length > 0">
            <div class="search-results-header">
              <span class="results-count">{{ (searchResults$ | async)?.length || 0 }} ürün bulundu</span>
              <button class="view-all-btn" (click)="viewAllResults()">Tümünü Gör</button>
            </div>
            <div class="search-results-list">
              <div 
                *ngFor="let product of (searchResults$ | async) || []; trackBy: trackByProductId" 
                class="search-result-item"
                (click)="selectProduct(product)"
              >
                <div class="product-image">
                  <img [src]="getProductImageUrl(product)" [alt]="product.name" />
                </div>
                <div class="product-info">
                  <div class="product-name">{{ product.name }}</div>
                  <div class="product-price">{{ product.price | currency:'TRY':'symbol':'1.2-2' }}</div>
                  <div class="product-category">{{ product.category }}</div>
                </div>
                <div class="product-actions">
                  <button class="add-to-cart-btn" (click)="addToCart(product); $event.stopPropagation()">
                    🛒
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Filters and Sorting Buttons -->
          <div class="search-controls">
            <button 
              (click)="openFilters()" 
              class="control-btn filter-btn"
              [class.active]="hasActiveFilters"
            >
              <span class="btn-icon">⚙️</span>
              <span class="btn-text">Filtreler</span>
              <span *ngIf="hasActiveFilters" class="filter-count">{{ activeFilterCount }}</span>
            </button>

            <button 
              (click)="openSorting()" 
              class="control-btn sort-btn"
              [class.active]="hasActiveSort"
            >
              <span class="btn-icon">📊</span>
              <span class="btn-text">Sıralama</span>
              <span *ngIf="hasActiveSort" class="sort-indicator">{{ currentSortText }}</span>
            </button>
          </div>
        </div>

        <nav class="header-nav">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}">Ana Sayfa</a>
          <a routerLink="/products" routerLinkActive="active">Ürünler</a>
          <a routerLink="/orders" routerLinkActive="active" *ngIf="currentUser$ | async">Siparişlerim</a>
          <a routerLink="/admin" routerLinkActive="active" *ngIf="(currentUser$ | async)?.role === 'admin'">Admin Panel</a>
          <a routerLink="/cloud-functions-test" routerLinkActive="active">Cloud Functions Test</a>
          <a routerLink="/about" routerLinkActive="active">Hakkımızda</a>
          <a routerLink="/contact" routerLinkActive="active">İletişim</a>
        </nav>

        <div class="header-right">
          <div class="cart-icon" routerLink="/cart">
            <i class="fas fa-shopping-cart"></i>
            <span class="cart-count" *ngIf="cartItemCount$ | async as count">{{ count }}</span>
          </div>

          <div class="user-menu" *ngIf="currentUser$ | async as user; else authButtons">
            <div class="user-info">
              <span class="user-name">{{ user.displayName || user.email }}</span>
              <button class="logout-btn" (click)="logout()">Çıkış</button>
            </div>
          </div>

          <ng-template #authButtons>
            <div class="auth-buttons">
              <a routerLink="/login" class="btn btn-primary">Giriş</a>
              <a routerLink="/register" class="btn btn-secondary">Kayıt Ol</a>
            </div>
          </ng-template>
        </div>
      </div>

      <!-- Filters Modal -->
      <div *ngIf="isFiltersModalOpen" class="modal-overlay" (click)="closeFilters()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Filtreler</h3>
            <button (click)="closeFilters()" class="close-btn">✕</button>
          </div>
          <div class="modal-body">
            <!-- Filter content will be here -->
            <div class="filter-placeholder">
              <p>Filtre seçenekleri burada olacak</p>
            </div>
          </div>
          <div class="modal-footer">
            <button (click)="clearAllFilters()" class="clear-btn">Temizle</button>
            <button (click)="applyFilters()" class="apply-btn">Uygula</button>
          </div>
        </div>
      </div>

      <!-- Sorting Modal -->
      <div *ngIf="isSortingModalOpen" class="modal-overlay" (click)="closeSorting()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Sıralama Seçenekleri</h3>
            <button (click)="closeSorting()" class="close-btn">✕</button>
          </div>
          <div class="modal-body">
            <!-- Sorting content will be here -->
            <div class="sort-placeholder">
              <p>Sıralama seçenekleri burada olacak</p>
            </div>
          </div>
          <div class="modal-footer">
            <button (click)="clearSort()" class="clear-btn">Temizle</button>
            <button (click)="applySorting()" class="apply-btn">Uygula</button>
          </div>
        </div>
      </div>
    </header>
  `,
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit, OnDestroy {
  @Output() searchChanged = new EventEmitter<string>();
  @Output() filtersChanged = new EventEmitter<any>();
  @Output() sortChanged = new EventEmitter<any>();

  currentUser$: Observable<AuthUser | null>;
  cartItemCount$: Observable<number>;
  products$: Observable<Product[]>;
  
  searchForm!: FormGroup;
  isFiltersModalOpen = false;
  isSortingModalOpen = false;
  hasActiveFilters = false;
  hasActiveSort = false;
  activeFilterCount = 0;
  currentSortText = '';
  showSearchResults = false;

  searchResults$!: Observable<Product[]>;

  private destroy$ = new Subject<void>();

  constructor(
    private store: Store,
    private authService: AuthService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.currentUser$ = this.authService.currentUser$;
    this.cartItemCount$ = this.store.select(selectCartItemCount);
    this.products$ = this.store.select(selectProducts);
    this.searchResults$ = of([]); // Initialize with empty array
    this.initSearchForm();
    this.initSearchResults();
  }

  ngOnInit(): void {
    this.setupSearchListener();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initSearchForm(): void {
    this.searchForm = this.fb.group({
      searchQuery: ['']
    });
  }

  private initSearchResults(): void {
    const searchQueryControl = this.searchForm.get('searchQuery');
    if (searchQueryControl) {
      this.searchResults$ = searchQueryControl.valueChanges.pipe(
        takeUntil(this.destroy$),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(query => {
          if (query && query.length >= 2) {
            return this.products$.pipe(
              map(products => this.filterProducts(products, query))
            );
          }
          return of([]);
        })
      );
    }
  }

  private filterProducts(products: Product[], query: string): Product[] {
    if (!products || !query) return [];
    
    const searchTerm = query.toLowerCase();
    return products.filter(product => 
      product.name.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm)
    ).slice(0, 5); // Show only first 5 results
  }

  private setupSearchListener(): void {
    this.searchForm.get('searchQuery')?.valueChanges.pipe(
      takeUntil(this.destroy$),
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      if (query && query.length >= 2) {
        this.searchChanged.emit(query);
        this.showSearchResults = true;
      } else if (query === '') {
        this.searchChanged.emit('');
        this.showSearchResults = false;
      }
    });
  }

  hasSearchQuery(): boolean {
    return !!(this.searchForm.get('searchQuery')?.value);
  }

  clearSearch(): void {
    this.searchForm.reset();
    this.searchChanged.emit('');
    this.showSearchResults = false;
  }

  onSearchBlur(): void {
    // Delay hiding to allow clicking on results
    setTimeout(() => {
      this.showSearchResults = false;
    }, 200);
  }

  selectProduct(product: Product): void {
    this.router.navigate(['/products'], { queryParams: { product: product.id } });
    this.showSearchResults = false;
    this.searchForm.reset();
  }

  viewAllResults(): void {
    const query = this.searchForm.get('searchQuery')?.value;
    if (query) {
      this.router.navigate(['/products'], { queryParams: { search: query } });
      this.showSearchResults = false;
    }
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

  openFilters(): void {
    this.isFiltersModalOpen = true;
  }

  closeFilters(): void {
    this.isFiltersModalOpen = false;
  }

  openSorting(): void {
    this.isSortingModalOpen = true;
  }

  closeSorting(): void {
    this.isSortingModalOpen = false;
  }

  clearAllFilters(): void {
    this.hasActiveFilters = false;
    this.activeFilterCount = 0;
    this.filtersChanged.emit({});
    this.closeFilters();
  }

  applyFilters(): void {
    // This will be implemented when filters are added
    this.closeFilters();
  }

  clearSort(): void {
    this.hasActiveSort = false;
    this.currentSortText = '';
    this.sortChanged.emit(null);
    this.closeSorting();
  }

  applySorting(): void {
    // This will be implemented when sorting is added
    this.closeSorting();
  }

  logout(): void {
    this.authService.signOut();
    this.router.navigate(['/']);
  }
}
