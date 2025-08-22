import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil } from 'rxjs';

import { Order, OrderStatus } from '../../models/order.model';
import * as OrderActions from '../../store/actions/order.actions';
import { 
  selectCurrentOrder, 
  selectOrdersLoading, 
  selectOrdersError,
  selectUpdateOrderLoading
} from '../../store/selectors/order.selectors';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="order-detail-container">
      <!-- Loading State -->
      <div class="loading-container" *ngIf="orderLoading$ | async">
        <div class="loading-spinner">
          <i class="fas fa-spinner fa-spin"></i>
          <p>Sipariş detayları yükleniyor...</p>
        </div>
      </div>

      <!-- Error State -->
      <div class="error-container" *ngIf="orderError$ | async as error">
        <div class="error-message">
          <i class="fas fa-exclamation-triangle"></i>
          <h3>Hata Oluştu</h3>
          <p>{{ error }}</p>
          <button class="retry-btn" (click)="loadOrder()">Tekrar Dene</button>
        </div>
      </div>

      <!-- Order Detail -->
      <div class="order-detail" *ngIf="order$ | async as order">
        <!-- Header -->
        <div class="order-header">
          <div class="header-left">
            <button class="back-btn" (click)="goBack()">
              <i class="fas fa-arrow-left"></i>
              Geri Dön
            </button>
            <div class="order-info">
              <h1>Sipariş #{{ order.orderNumber || order.id }}</h1>
              <p class="order-date">{{ order.createdAt | date:'dd/MM/yyyy HH:mm' }}</p>
            </div>
          </div>
          <div class="header-right">
            <span class="status-badge" [class]="getStatusClass(order.status)">
              {{ getStatusText(order.status) }}
            </span>
          </div>
        </div>

        <!-- Order Progress -->
        <div class="order-progress">
          <div class="progress-steps">
            <div class="step" [class.active]="isStepActive(order.status, 'pending')" [class.completed]="isStepCompleted(order.status, 'pending')">
              <div class="step-icon">
                <i class="fas fa-clock"></i>
              </div>
              <span class="step-label">Sipariş Alındı</span>
            </div>
            <div class="step" [class.active]="isStepActive(order.status, 'processing')" [class.completed]="isStepCompleted(order.status, 'processing')">
              <div class="step-icon">
                <i class="fas fa-cog"></i>
              </div>
              <span class="step-label">Hazırlanıyor</span>
            </div>
            <div class="step" [class.active]="isStepActive(order.status, 'shipped')" [class.completed]="isStepCompleted(order.status, 'shipped')">
              <div class="step-icon">
                <i class="fas fa-truck"></i>
              </div>
              <span class="step-label">Kargoda</span>
            </div>
            <div class="step" [class.active]="isStepActive(order.status, 'delivered')" [class.completed]="isStepCompleted(order.status, 'delivered')">
              <div class="step-icon">
                <i class="fas fa-check"></i>
              </div>
              <span class="step-label">Teslim Edildi</span>
            </div>
          </div>
        </div>

        <!-- Order Content -->
        <div class="order-content">
          <!-- Order Items -->
          <div class="order-items">
            <h3>Sipariş Ürünleri</h3>
            <div class="item-list">
              <div class="item" *ngFor="let item of order.items">
                <div class="item-image">
                  <img 
                    [src]="item.productImage || 'assets/images/placeholder.jpg'" 
                    [alt]="item.productName"
                  />
                </div>
                <div class="item-details">
                  <h4 class="item-name">{{ item.productName }}</h4>
                  <p class="item-sku" *ngIf="item.sku">SKU: {{ item.sku }}</p>
                  <div class="item-meta">
                    <span class="item-quantity">{{ item.quantity }} adet</span>
                    <span class="item-price">{{ item.unitPrice | currency:'TRY':'symbol':'1.2-2' }}</span>
                  </div>
                </div>
                <div class="item-total">
                  {{ (item.unitPrice * item.quantity) | currency:'TRY':'symbol':'1.2-2' }}
                </div>
              </div>
            </div>
          </div>

          <!-- Order Summary -->
          <div class="order-summary">
            <h3>Sipariş Özeti</h3>
            <div class="summary-details">
              <div class="summary-row">
                <span>Ara Toplam:</span>
                <span>{{ order.subtotal | currency:'TRY':'symbol':'1.2-2' }}</span>
              </div>
              <div class="summary-row" *ngIf="order.taxAmount && order.taxAmount > 0">
                <span>KDV:</span>
                <span>{{ order.taxAmount | currency:'TRY':'symbol':'1.2-2' }}</span>
              </div>
              <div class="summary-row" *ngIf="order.shippingAmount && order.shippingAmount > 0">
                <span>Kargo:</span>
                <span>{{ order.shippingAmount | currency:'TRY':'symbol':'1.2-2' }}</span>
              </div>
              <div class="summary-row" *ngIf="order.discountAmount && order.discountAmount > 0">
                <span>İndirim:</span>
                <span class="discount">-{{ order.discountAmount | currency:'TRY':'symbol':'1.2-2' }}</span>
              </div>
              <div class="summary-row total">
                <span>Toplam:</span>
                <span>{{ order.totalAmount | currency:'TRY':'symbol':'1.2-2' }}</span>
              </div>
            </div>
          </div>

          <!-- Delivery Information -->
          <div class="delivery-info" *ngIf="order.shippingAddress">
            <h3>Teslimat Bilgileri</h3>
            <div class="address-card">
              <h4>{{ order.shippingAddress.firstName }} {{ order.shippingAddress.lastName }}</h4>
              <p>{{ order.shippingAddress.addressLine1 }}</p>
              <p *ngIf="order.shippingAddress.addressLine2">{{ order.shippingAddress.addressLine2 }}</p>
              <p>{{ order.shippingAddress.city }}, {{ order.shippingAddress.state }} {{ order.shippingAddress.postalCode }}</p>
              <p *ngIf="order.shippingAddress.phone">Tel: {{ order.shippingAddress.phone }}</p>
            </div>
            <div class="delivery-dates" *ngIf="order.estimatedDeliveryDate">
              <div class="date-info">
                <span class="label">Tahmini Teslimat:</span>
                <span class="date">{{ order.estimatedDeliveryDate | date:'dd/MM/yyyy' }}</span>
              </div>
              <div class="date-info" *ngIf="order.actualDeliveryDate">
                <span class="label">Gerçek Teslimat:</span>
                <span class="date">{{ order.actualDeliveryDate | date:'dd/MM/yyyy HH:mm' }}</span>
              </div>
            </div>
          </div>

          <!-- Payment Information -->
          <div class="payment-info">
            <h3>Ödeme Bilgileri</h3>
            <div class="payment-details">
              <div class="payment-row">
                <span>Ödeme Yöntemi:</span>
                <span>{{ order.paymentMethod || 'Belirtilmemiş' }}</span>
              </div>
              <div class="payment-row">
                <span>Ödeme Durumu:</span>
                <span class="payment-status" [class]="getPaymentStatusClass(order.paymentStatus)">
                  {{ getPaymentStatusText(order.paymentStatus) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Order Actions -->
        <div class="order-actions" *ngIf="canShowActions(order)">
          <button 
            class="action-btn cancel-btn" 
            *ngIf="canCancelOrder(order)"
            (click)="cancelOrder(order)"
            [disabled]="updateLoading$ | async"
          >
            <i class="fas fa-times"></i>
            Siparişi İptal Et
          </button>
          <button 
            class="action-btn reorder-btn" 
            *ngIf="order.status === orderStatus.DELIVERED"
            (click)="reorderItems(order)"
          >
            <i class="fas fa-redo"></i>
            Tekrar Sipariş Ver
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./order-detail.component.scss']
})
export class OrderDetailComponent implements OnInit, OnDestroy {
  order$: Observable<Order | null>;
  orderLoading$: Observable<boolean>;
  orderError$: Observable<string | null>;
  updateLoading$: Observable<boolean>;
  
  orderStatus = OrderStatus;
  orderId: string = '';

  private destroy$ = new Subject<void>();

  constructor(
    private store: Store,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.order$ = this.store.select(selectCurrentOrder);
    this.orderLoading$ = this.store.select(selectOrdersLoading);
    this.orderError$ = this.store.select(selectOrdersError);
    this.updateLoading$ = this.store.select(selectUpdateOrderLoading);
  }

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.orderId = params['id'];
      if (this.orderId) {
        this.loadOrder();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadOrder(): void {
    if (this.orderId) {
      this.store.dispatch(OrderActions.loadOrder({ orderId: this.orderId }));
    }
  }

  goBack(): void {
    this.router.navigate(['/orders']);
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
      console.log('Reordering items:', order.items);
      this.router.navigate(['/cart']);
    }
  }

  canCancelOrder(order: Order): boolean {
    return order.status === OrderStatus.PENDING || order.status === OrderStatus.PROCESSING;
  }

  canShowActions(order: Order): boolean {
    return this.canCancelOrder(order) || order.status === OrderStatus.DELIVERED;
  }

  getStatusClass(status: OrderStatus): string {
    switch (status) {
      case OrderStatus.PENDING: return 'status-pending';
      case OrderStatus.PROCESSING: return 'status-processing';
      case OrderStatus.SHIPPED: return 'status-shipped';
      case OrderStatus.DELIVERED: return 'status-delivered';
      case OrderStatus.CANCELLED: return 'status-cancelled';
      default: return 'status-pending';
    }
  }

  getStatusText(status: OrderStatus): string {
    switch (status) {
      case OrderStatus.PENDING: return 'Beklemede';
      case OrderStatus.PROCESSING: return 'İşleniyor';
      case OrderStatus.SHIPPED: return 'Kargoda';
      case OrderStatus.DELIVERED: return 'Teslim Edildi';
      case OrderStatus.CANCELLED: return 'İptal Edildi';
      default: return 'Bilinmeyen';
    }
  }

  getPaymentStatusClass(status: any): string {
    return status === 'PAID' ? 'payment-paid' : 'payment-pending';
  }

  getPaymentStatusText(status: any): string {
    return status === 'PAID' ? 'Ödendi' : 'Ödeme Bekleniyor';
  }

  isStepActive(orderStatus: OrderStatus, step: string): boolean {
    const statusOrder = ['pending', 'processing', 'shipped', 'delivered'];
    const orderIndex = statusOrder.indexOf(orderStatus.toLowerCase());
    const stepIndex = statusOrder.indexOf(step);
    return orderIndex === stepIndex;
  }

  isStepCompleted(orderStatus: OrderStatus, step: string): boolean {
    const statusOrder = ['pending', 'processing', 'shipped', 'delivered'];
    const orderIndex = statusOrder.indexOf(orderStatus.toLowerCase());
    const stepIndex = statusOrder.indexOf(step);
    return orderIndex > stepIndex;
  }
}
