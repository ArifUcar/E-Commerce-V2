import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, combineLatest } from 'rxjs';
import { CartItem } from '../../models/cart.model';
import { Product } from '../../models/product.model';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { 
  loadCart, 
  removeFromCart, 
  updateCartItem, 
  clearCart 
} from '../../store/actions/cart.actions';
import { 
  selectCartItems, 
  selectCartLoading, 
  selectCartError,
  selectCartSummary 
} from '../../store/selectors/cart.selectors';
import { AuthUser } from '../../services/auth.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss']
})
export class CartComponent implements OnInit, OnDestroy {
  cartItems$: Observable<CartItem[]>;
  cartLoading$: Observable<boolean>;
  cartError$: Observable<string | null>;
  cartSummary$: Observable<any>;
  currentUser$: Observable<AuthUser | null>;
  
  isUpdating = false;
  updatingItems = new Set<string>();
  
  private destroy$ = new Subject<void>();

  constructor(
    private store: Store,
    private router: Router,
    private authService: AuthService,
    private cartService: CartService
  ) {
    this.cartItems$ = this.store.select(selectCartItems);
    this.cartLoading$ = this.store.select(selectCartLoading);
    this.cartError$ = this.store.select(selectCartError);
    this.cartSummary$ = this.store.select(selectCartSummary);
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    this.currentUser$.pipe(takeUntil(this.destroy$)).subscribe(user => {
      if (user) {
        this.store.dispatch(loadCart());
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  updateQuantity(item: CartItem, newQuantity: number): void {
    if (newQuantity < 1 || newQuantity > 99) return;
    
    this.updatingItems.add(item.id);
    this.store.dispatch(updateCartItem({ 
      productId: item.productId, 
      quantity: newQuantity 
    }));
    
    // Remove from updating set after a delay
    setTimeout(() => {
      this.updatingItems.delete(item.id);
    }, 1000);
  }

  removeItem(productId: string): void {
    if (confirm('Bu ürünü sepetten kaldırmak istediğinizden emin misiniz?')) {
      this.store.dispatch(removeFromCart({ productId }));
    }
  }

  clearCart(): void {
    if (confirm('Sepeti tamamen temizlemek istediğinizden emin misiniz?')) {
      this.store.dispatch(clearCart());
    }
  }

  continueShopping(): void {
    this.router.navigate(['/products']);
  }

  proceedToCheckout(): void {
    this.router.navigate(['/checkout']);
  }

  getItemTotal(item: CartItem): number {
    return item.unitPrice * item.quantity;
  }

  isItemUpdating(itemId: string): boolean {
    return this.updatingItems.has(itemId);
  }

  getStockStatus(item: CartItem): { status: string; class: string } {
    if (item.stockLevel === 0) {
      return { status: 'Stokta Yok', class: 'out-of-stock' };
    } else if (item.stockLevel <= 5) {
      return { status: 'Son ' + item.stockLevel + ' adet', class: 'low-stock' };
    } else {
      return { status: 'Stokta', class: 'in-stock' };
    }
  }

  trackByItemId(index: number, item: CartItem): string {
    return item.id;
  }
}
