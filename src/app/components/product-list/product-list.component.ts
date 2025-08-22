import { Component, OnInit, OnDestroy, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil } from 'rxjs';

import { Product } from '../../models/product.model';
import * as ProductActions from '../../store/actions/product.actions';
import * as ProductSelectors from '../../store/selectors/product.selectors';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="product-list-container">
      <!-- Header Section -->
      <div class="product-list-header">
        <div class="header-content">
          <h1 class="main-title">Ürün Kataloğu</h1>
          <div class="header-decoration">
            <span class="decoration-line"></span>
            <span class="decoration-icon">✨</span>
            <span class="decoration-line"></span>
          </div>
        </div>
        <div class="product-count">
          <div class="count-badge">
            <span class="count-icon">📦</span>
            <span *ngIf="!loading" class="count-text">
              {{ products?.length || 0 }} ürün bulundu
            </span>
            <span *ngIf="loading" class="count-text">Yükleniyor...</span>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="loading-container">
        <div class="loading-spinner"></div>
        <p class="loading-text">Ürünler yükleniyor...</p>
        <div class="loading-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>

      <!-- Error State -->
      <div *ngIf="error" class="error-container">
        <div class="error-icon">⚠️</div>
        <p class="error-message">{{ error }}</p>
        <button (click)="retryLoad()" class="retry-button">
          <span class="retry-icon">🔄</span>
          Tekrar Dene
        </button>
      </div>

      <!-- Products Grid -->
      <div *ngIf="!loading && !error" class="products-grid">
        <div 
          *ngFor="let product of products; trackBy: trackByProductId" 
          class="product-card"
          [routerLink]="['/products', product.id]"
        >
          <div class="product-image">
            <img 
              [src]="product.images?.[0]?.url || 'assets/images/placeholder.jpg'" 
              [alt]="product.name"
              loading="lazy"
            />
            <div *ngIf="product.discountPercentage && product.discountPercentage > 0" class="discount-badge">
              <span class="discount-icon">🔥</span>
              -{{ product.discountPercentage }}%
            </div>
            <div class="product-overlay">
              <div class="overlay-content">
                <span class="view-details-text">Detayları Gör</span>
                <span class="overlay-arrow">→</span>
              </div>
            </div>
          </div>
          
          <div class="product-info">
            <div class="product-header">
              <h3 class="product-name">{{ product.name }}</h3>
              <div class="product-category-badge">
                <span class="category-icon">🏷️</span>
                {{ product.categoryName || product.category }}
              </div>
            </div>
            
            <div class="product-price-section">
              <span *ngIf="product.discountPercentage && product.discountPercentage > 0" class="original-price">
                {{ product.price | currency:'TRY':'symbol':'1.2-2' }}
              </span>
              <span class="current-price">
                {{ getDiscountedPrice(product) | currency:'TRY':'symbol':'1.2-2' }}
              </span>
            </div>
            
            <div class="product-rating" *ngIf="product.rating">
              <div class="stars-container">
                <span *ngFor="let star of getStars(product.rating)" class="star">
                  {{ star === 'filled' ? '★' : '☆' }}
                </span>
              </div>
              <span class="rating-text">({{ product.rating }})</span>
            </div>
            
            <div class="product-actions">
              <button 
                class="view-details-btn"
                (click)="$event.stopPropagation()"
                [routerLink]="['/products', product.id]"
              >
                <span class="btn-icon">👁️</span>
                Detayları Gör
              </button>
              <button 
                class="add-to-cart-btn"
                (click)="$event.stopPropagation(); addToCart.emit(product)"
                title="Sepete Ekle"
              >
                <span class="btn-icon">🛒</span>
                Sepete Ekle
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div *ngIf="!loading && !error && (!products || products.length === 0)" class="empty-state">
        <div class="empty-icon">📦</div>
        <h3 class="empty-title">Henüz ürün bulunmamaktadır</h3>
        <p class="empty-description">Yakında harika ürünler ekleyeceğiz!</p>
      </div>
    </div>
  `,
  styles: [`
    /* Modern CSS Variables - Beautiful Color Palette */
    :root {
      --primary-color: #667eea;
      --primary-dark: #5a67d8;
      --secondary-color: #764ba2;
      --accent-color: #f093fb;
      --success-color: #4facfe;
      --error-color: #ff6b6b;
      --warning-color: #feca57;
      --text-primary: #2d3436;
      --text-secondary: #636e72;
      --text-light: #b2bec3;
      --bg-primary: #ffffff;
      --bg-secondary: #f8fafc;
      --bg-tertiary: #e2e8f0;
      --border-color: #e2e8f0;
      --shadow-sm: 0 2px 8px rgba(102, 126, 234, 0.1);
      --shadow-md: 0 4px 16px rgba(102, 126, 234, 0.15);
      --shadow-lg: 0 8px 32px rgba(102, 126, 234, 0.2);
      --shadow-xl: 0 16px 48px rgba(102, 126, 234, 0.25);
      --radius-sm: 0.75rem;
      --radius-md: 1rem;
      --radius-lg: 1.25rem;
      --radius-xl: 1.5rem;
      --radius-2xl: 2rem;
    }

    .product-list-container {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      min-height: 100vh;
    }

    .product-list-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 3rem;
      padding: 2rem;
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-lg);
      border: 1px solid rgba(102, 126, 234, 0.1);
      position: relative;
      overflow: hidden;
    }

    .product-list-header::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, #667eea, #764ba2, #f093fb);
      animation: shimmer 3s ease-in-out infinite;
    }

    @keyframes shimmer {
      0%, 100% { transform: translateX(-100%); }
      50% { transform: translateX(100%); }
    }

    .header-content {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .main-title {
      margin: 0;
      background: linear-gradient(135deg, #667eea, #764ba2);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      font-size: 2.5rem;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 2px;
    }

    .header-decoration {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .decoration-line {
      width: 60px;
      height: 3px;
      background: linear-gradient(90deg, #667eea, #764ba2);
      border-radius: 2px;
    }

    .decoration-icon {
      font-size: 1.5rem;
      animation: sparkle 2s ease-in-out infinite;
    }

    @keyframes sparkle {
      0%, 100% { transform: scale(1) rotate(0deg); }
      50% { transform: scale(1.2) rotate(180deg); }
    }

    .product-count {
      display: flex;
      align-items: center;
    }

    .count-badge {
      padding: 1rem 1.5rem;
      background: linear-gradient(135deg, #ebf8ff, #bee3f8);
      border: 2px solid #667eea;
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      gap: 0.75rem;
      box-shadow: var(--shadow-md);
      animation: slideInDown 0.5s ease-out;
    }

    @keyframes slideInDown {
      from {
        opacity: 0;
        transform: translateY(-10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .count-icon {
      font-size: 1.5rem;
      animation: bounce 2s ease-in-out infinite;
    }

    @keyframes bounce {
      0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
      40% { transform: translateY(-5px); }
      60% { transform: translateY(-2px); }
    }

    .count-text {
      color: #2b6cb0;
      font-weight: 800;
      font-size: 1.1rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .loading-container {
      text-align: center;
      padding: 4rem 2rem;
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-lg);
      margin-bottom: 2rem;
      border: 1px solid rgba(102, 126, 234, 0.1);
    }

    .loading-spinner {
      width: 60px;
      height: 60px;
      border: 4px solid rgba(102, 126, 234, 0.1);
      border-top: 4px solid #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 2rem;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .loading-text {
      color: var(--text-primary);
      font-size: 1.2rem;
      font-weight: 600;
      margin-bottom: 1.5rem;
    }

    .loading-dots {
      display: flex;
      justify-content: center;
      gap: 0.5rem;
    }

    .loading-dots span {
      width: 12px;
      height: 12px;
      background: #667eea;
      border-radius: 50%;
      animation: pulse 1.5s ease-in-out infinite;
    }

    .loading-dots span:nth-child(2) {
      animation-delay: 0.2s;
    }

    .loading-dots span:nth-child(3) {
      animation-delay: 0.4s;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.2); opacity: 0.7; }
    }

    .error-container {
      text-align: center;
      padding: 3rem 2rem;
      background: linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%);
      border: 2px solid #ff6b6b;
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-lg);
      margin-bottom: 2rem;
      animation: shake 0.5s ease-in-out;
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-5px); }
      75% { transform: translateX(5px); }
    }

    .error-icon {
      font-size: 4rem;
      margin-bottom: 1.5rem;
      animation: bounce 1s ease-in-out infinite;
    }

    .error-message {
      color: var(--error-color);
      margin: 0 0 2rem 0;
      font-size: 1.2rem;
      font-weight: 600;
    }

    .retry-button {
      background: linear-gradient(135deg, #ff6b6b, #ee5a52);
      color: white;
      border: none;
      padding: 1rem 2rem;
      border-radius: var(--radius-lg);
      cursor: pointer;
      font-size: 1rem;
      font-weight: 700;
      transition: all 0.4s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      box-shadow: var(--shadow-md);
    }

    .retry-button:hover {
      background: linear-gradient(135deg, #ee5a52, #d63031);
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
    }

    .retry-icon {
      font-size: 1.2rem;
      animation: spin 2s linear infinite;
    }

    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 2rem;
      margin-bottom: 3rem;
    }

    .product-card {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border-radius: var(--radius-xl);
      overflow: hidden;
      box-shadow: var(--shadow-md);
      transition: all 0.4s ease;
      cursor: pointer;
      border: 1px solid rgba(102, 126, 234, 0.1);
      position: relative;
      backdrop-filter: blur(20px);
    }

    .product-card:hover {
      transform: translateY(-8px);
      box-shadow: var(--shadow-xl);
      border-color: rgba(102, 126, 234, 0.3);
    }

    .product-image {
      position: relative;
      height: 250px;
      overflow: hidden;
    }

    .product-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }

    .product-card:hover .product-image img {
      transform: scale(1.05);
    }

    .discount-badge {
      position: absolute;
      top: 1rem;
      right: 1rem;
      background: linear-gradient(135deg, #ff6b6b, #ee5a52);
      color: white;
      padding: 0.5rem 0.75rem;
      border-radius: var(--radius-lg);
      font-size: 0.9rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      box-shadow: var(--shadow-md);
      animation: float 3s ease-in-out infinite;
    }

    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-3px); }
    }

    .discount-icon {
      font-size: 1rem;
    }

    .product-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(135deg, rgba(102, 126, 234, 0.9), rgba(118, 75, 162, 0.9));
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.4s ease;
    }

    .product-card:hover .product-overlay {
      opacity: 1;
    }

    .overlay-content {
      color: white;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
    }

    .view-details-text {
      font-size: 1.1rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .overlay-arrow {
      font-size: 1.5rem;
      font-weight: 800;
      animation: slideInRight 0.6s ease-out;
    }

    @keyframes slideInRight {
      from {
        opacity: 0;
        transform: translateX(-10px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    .product-info {
      padding: 1.5rem;
    }

    .product-header {
      margin-bottom: 1rem;
    }

    .product-name {
      margin: 0 0 0.75rem 0;
      color: var(--text-primary);
      font-size: 1.3rem;
      font-weight: 800;
      line-height: 1.3;
    }

    .product-category-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0.75rem;
      background: linear-gradient(135deg, #ebf8ff, #bee3f8);
      border: 1px solid #667eea;
      border-radius: var(--radius-lg);
      font-size: 0.85rem;
      color: #2b6cb0;
      font-weight: 600;
    }

    .category-icon {
      font-size: 0.9rem;
    }

    .product-price-section {
      margin-bottom: 1rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .original-price {
      color: var(--text-light);
      text-decoration: line-through;
      font-size: 1rem;
      font-weight: 500;
    }

    .current-price {
      color: var(--primary-color);
      font-size: 1.5rem;
      font-weight: 900;
      text-shadow: 0 2px 4px rgba(102, 126, 234, 0.2);
    }

    .product-rating {
      margin-bottom: 1.5rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .stars-container {
      display: flex;
      gap: 0.25rem;
    }

    .star {
      font-size: 1.1rem;
      color: #feca57;
      text-shadow: 0 1px 2px rgba(254, 202, 87, 0.3);
    }

    .rating-text {
      color: var(--text-secondary);
      font-size: 0.9rem;
      font-weight: 600;
    }

    .product-actions {
      display: flex;
      gap: 1rem;
    }

    .view-details-btn,
    .add-to-cart-btn {
      flex: 1;
      padding: 0.875rem 1rem;
      border: none;
      border-radius: var(--radius-lg);
      cursor: pointer;
      font-size: 0.9rem;
      font-weight: 700;
      transition: all 0.4s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      box-shadow: var(--shadow-sm);
      position: relative;
      overflow: hidden;
    }

    .view-details-btn {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
    }

    .add-to-cart-btn {
      background: linear-gradient(135deg, #4facfe, #00f2fe);
      color: white;
    }

    .view-details-btn::before,
    .add-to-cart-btn::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
      transition: left 0.6s ease;
    }

    .view-details-btn:hover::before,
    .add-to-cart-btn:hover::before {
      left: 100%;
    }

    .view-details-btn:hover {
      background: linear-gradient(135deg, #5a67d8, #6b46c1);
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }

    .add-to-cart-btn:hover {
      background: linear-gradient(135deg, #00f2fe, #4facfe);
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }

    .btn-icon {
      font-size: 1rem;
    }

    .empty-state {
      text-align: center;
      padding: 4rem 2rem;
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-lg);
      border: 1px solid rgba(102, 126, 234, 0.1);
    }

    .empty-icon {
      font-size: 4rem;
      margin-bottom: 1.5rem;
      animation: float 3s ease-in-out infinite;
    }

    .empty-title {
      color: var(--text-primary);
      font-size: 1.5rem;
      font-weight: 800;
      margin: 0 0 1rem 0;
    }

    .empty-description {
      color: var(--text-secondary);
      font-size: 1.1rem;
      margin: 0;
      line-height: 1.6;
    }

    /* Responsive Design */
    @media (max-width: 1024px) {
      .products-grid {
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 1.5rem;
      }

      .main-title {
        font-size: 2rem;
      }

      .count-badge {
        padding: 0.875rem 1.25rem;
      }
    }

    @media (max-width: 768px) {
      .product-list-container {
        padding: 1.5rem;
      }

      .product-list-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 1.5rem;
        padding: 1.5rem;
      }

      .products-grid {
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 1.25rem;
      }

      .product-actions {
        flex-direction: column;
        gap: 0.75rem;
      }

      .view-details-btn,
      .add-to-cart-btn {
        width: 100%;
      }
    }

    @media (max-width: 480px) {
      .product-list-container {
        padding: 1rem;
      }

      .product-list-header {
        padding: 1rem;
      }

      .main-title {
        font-size: 1.5rem;
      }

      .count-badge {
        padding: 0.75rem 1rem;
        font-size: 1rem;
      }

      .products-grid {
        grid-template-columns: 1fr;
        gap: 1rem;
      }

      .product-info {
        padding: 1.25rem;
      }

      .product-name {
        font-size: 1.2rem;
      }

      .current-price {
        font-size: 1.3rem;
      }
    }
  `]
})
export class ProductListComponent implements OnInit, OnDestroy {
  @Input() products: Product[] | null = null;
  @Input() loading: boolean = false;
  @Input() error: string | null = null;
  @Output() addToCart = new EventEmitter<Product>();

  private destroy$ = new Subject<void>();

  // Observables for internal use
  products$: Observable<Product[]>;
  loading$: Observable<boolean>;
  error$: Observable<string | null>;
  total$: Observable<number>;
  hasMore$: Observable<boolean>;

  constructor(private store: Store) {
    this.products$ = this.store.select(ProductSelectors.selectProducts);
    this.loading$ = this.store.select(ProductSelectors.selectProductLoading);
    this.error$ = this.store.select(ProductSelectors.selectProductError);
    this.total$ = this.store.select(ProductSelectors.selectTotal);
    this.hasMore$ = this.store.select(ProductSelectors.selectHasMore);
  }

  ngOnInit(): void {
    // Only load products if no products are provided via input
    if (!this.products) {
      this.loadProducts();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProducts(): void {
    this.store.dispatch(ProductActions.loadProducts({ page: 1, limit: 12 }));
  }

  retryLoad(): void {
    this.loadProducts();
  }

  trackByProductId(index: number, product: Product): string {
    return product.id;
  }

  getDiscountedPrice(product: Product): number {
    if (product.discountPercentage && product.discountPercentage > 0) {
      return product.price * (1 - product.discountPercentage / 100);
    }
    return product.price;
  }

  getStars(rating: number): string[] {
    const stars: string[] = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push('filled');
      } else if (i === fullStars && hasHalfStar) {
        stars.push('filled');
      } else {
        stars.push('empty');
      }
    }

    return stars;
  }
}
