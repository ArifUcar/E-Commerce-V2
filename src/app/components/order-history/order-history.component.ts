import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil } from 'rxjs';

import { Order, OrderStatus } from '../../models/order.model';
import { AuthService, AuthUser } from '../../services/auth.service';
import * as OrderActions from '../../store/actions/order.actions';
import { 
  selectAllOrders, 
  selectOrdersLoading, 
  selectOrdersError,
  selectOrderStatistics 
} from '../../store/selectors/order.selectors';

@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="order-history-container">
      <div class="order-history-header">
        <h1>Sipariş Geçmişi</h1>
        <div class="order-stats" *ngIf="orderStats$ | async as stats">
          <div class="stat-item">
            <span class="stat-number">{{ stats.total }}</span>
            <span class="stat-label">Toplam Sipariş</span>
          </div>
          <div class="stat-item">
            <span class="stat-number">{{ stats.totalAmount | currency:'TRY':'symbol':'1.2-2' }}</span>
            <span class="stat-label">Toplam Tutar</span>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div class="loading-container" *ngIf="ordersLoading$ | async">
        <div class="loading-spinner">
          <i class="fas fa-spinner fa-spin"></i>
          <p>Siparişler yükleniyor...</p>
        </div>
      </div>

      <!-- Error State -->
      <div class="error-container" *ngIf="ordersError$ | async as error">
        <div class="error-message">
          <i class="fas fa-exclamation-triangle"></i>
          <h3>Hata Oluştu</h3>
          <p>{{ error }}</p>
          <button class="retry-btn" (click)="loadOrders()">Tekrar Dene</button>
        </div>
      </div>

      <!-- Orders List -->
      <div class="orders-list" *ngIf="orders$ | async as orders">
        <!-- Empty State -->
        <div class="empty-orders" *ngIf="orders.length === 0">
          <div class="empty-icon">
            <i class="fas fa-shopping-bag"></i>
          </div>
          <h2>Henüz Siparişiniz Yok</h2>
          <p>İlk siparişinizi vermek için alışverişe başlayın.</p>
          <button class="start-shopping-btn" (click)="goToProducts()">
            Alışverişe Başla
          </button>
        </div>

        <!-- Order Items -->
        <div class="order-item" *ngFor="let order of orders; trackBy: trackByOrderId">
          <div class="order-header">
            <div class="order-info">
              <h3 class="order-number">Sipariş #{{ order.orderNumber || order.id }}</h3>
              <p class="order-date">{{ order.createdAt | date:'dd/MM/yyyy HH:mm' }}</p>
            </div>
            <div class="order-status">
              <span class="status-badge" [class]="getStatusClass(order.status)">
                {{ getStatusText(order.status) }}
              </span>
            </div>
          </div>

          <div class="order-details">
            <div class="order-items">
              <div class="item" *ngFor="let item of order.items?.slice(0, 3)">
                <img 
                  [src]="item.productImage || 'assets/images/placeholder.jpg'" 
                  [alt]="item.productName"
                  class="item-image"
                />
                <div class="item-info">
                  <span class="item-name">{{ item.productName }}</span>
                  <span class="item-quantity">{{ item.quantity }} adet</span>
                </div>
              </div>
              <div class="more-items" *ngIf="order.items && order.items.length > 3">
                +{{ order.items.length - 3 }} ürün daha
              </div>
            </div>

            <div class="order-summary">
              <div class="summary-row">
                <span>Toplam:</span>
                <span class="total-amount">{{ order.totalAmount | currency:'TRY':'symbol':'1.2-2' }}</span>
              </div>
              <div class="summary-row" *ngIf="order.paymentMethod">
                <span>Ödeme:</span>
                <span>{{ order.paymentMethod }}</span>
              </div>
            </div>
          </div>

          <div class="order-actions">
            <button class="action-btn view-btn" (click)="viewOrder(order.id)">
              <i class="fas fa-eye"></i>
              Detay
            </button>
            <button 
              class="action-btn cancel-btn" 
              *ngIf="canCancelOrder(order)"
              (click)="cancelOrder(order)"
            >
              <i class="fas fa-times"></i>
              İptal Et
            </button>
            <button 
              class="action-btn reorder-btn" 
              *ngIf="order.status === orderStatus.DELIVERED"
              (click)="reorderItems(order)"
            >
              <i class="fas fa-redo"></i>
              Tekrar Sipariş
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./order-history.component.scss']
})
export class OrderHistoryComponent implements OnInit, OnDestroy {
  orders$: Observable<Order[]>;
  ordersLoading$: Observable<boolean>;
  ordersError$: Observable<string | null>;
  orderStats$: Observable<any>;
  
  currentUser$: Observable<AuthUser | null>;
  orderStatus = OrderStatus;

  private destroy$ = new Subject<void>();

  constructor(
    private store: Store,
    private router: Router,
    private authService: AuthService
  ) {
    this.orders$ = this.store.select(selectAllOrders);
    this.ordersLoading$ = this.store.select(selectOrdersLoading);
    this.ordersError$ = this.store.select(selectOrdersError);
    this.orderStats$ = this.store.select(selectOrderStatistics);
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadOrders(): void {
    this.currentUser$.pipe(takeUntil(this.destroy$)).subscribe(user => {
      if (user) {
        this.store.dispatch(OrderActions.loadUserOrders({ userId: user.uid }));
      }
    });
  }

  viewOrder(orderId: string): void {
    this.router.navigate(['/orders', orderId]);
  }

  cancelOrder(order: Order): void {
    if (confirm('Bu siparişi iptal etmek istediğinizden emin misiniz?')) {
      this.store.dispatch(OrderActions.cancelOrder({ 
        orderId: order.id,
        reason: 'Kullanıcı tarafından iptal edildi'
      }));
    }
  }

  reorderItems(order: Order): void {
    // Add order items back to cart
    if (order.items) {
      // This would dispatch add to cart actions for each item
      console.log('Reordering items:', order.items);
      // Navigate to cart
      this.router.navigate(['/cart']);
    }
  }

  goToProducts(): void {
    this.router.navigate(['/products']);
  }

  canCancelOrder(order: Order): boolean {
    return order.status === OrderStatus.PENDING || order.status === OrderStatus.PROCESSING;
  }

  getStatusClass(status: OrderStatus): string {
    switch (status) {
      case OrderStatus.PENDING:
        return 'status-pending';
      case OrderStatus.PROCESSING:
        return 'status-processing';
      case OrderStatus.SHIPPED:
        return 'status-shipped';
      case OrderStatus.DELIVERED:
        return 'status-delivered';
      case OrderStatus.CANCELLED:
        return 'status-cancelled';
      default:
        return 'status-pending';
    }
  }

  getStatusText(status: OrderStatus): string {
    switch (status) {
      case OrderStatus.PENDING:
        return 'Beklemede';
      case OrderStatus.PROCESSING:
        return 'İşleniyor';
      case OrderStatus.SHIPPED:
        return 'Kargoda';
      case OrderStatus.DELIVERED:
        return 'Teslim Edildi';
      case OrderStatus.CANCELLED:
        return 'İptal Edildi';
      default:
        return 'Bilinmeyen';
    }
  }

  trackByOrderId(index: number, order: Order): string {
    return order.id;
  }
}
