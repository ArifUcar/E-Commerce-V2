import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, tap } from 'rxjs';
import { AppState } from '../../../store/app.state';
import { selectUser } from '../../../store/selectors/auth.selectors';
import { logoutStart } from '../../../store/actions/auth.actions';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-layout" *ngIf="isUserAdmin">
      <!-- Sidebar -->
      <aside class="admin-sidebar">
        <div class="sidebar-header">
          <h2>Admin Panel</h2>
          <p>{{ (currentUser$ | async)?.displayName }}</p>
        </div>
        
        <nav class="sidebar-nav">
          <a routerLink="/admin/dashboard" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">📊</span>
            Dashboard
          </a>
          
          <a routerLink="/admin/products" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">🛍️</span>
            Ürün Yönetimi
          </a>
          
          <a routerLink="/admin/orders" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">📦</span>
            Sipariş Yönetimi
          </a>
          
          <a routerLink="/admin/users" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">👥</span>
            Kullanıcı Yönetimi
          </a>
          
          <a routerLink="/admin/inventory" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">📋</span>
            Stok Yönetimi
          </a>
          
          <a routerLink="/admin/analytics" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">📈</span>
            Analitik
          </a>
        </nav>
        
        <div class="sidebar-footer">
          <button (click)="logout()" class="logout-btn">
            <span class="nav-icon">🚪</span>
            Çıkış Yap
          </button>
          <a routerLink="/home" class="home-link">
            <span class="nav-icon">🏠</span>
            Ana Sayfa
          </a>
        </div>
      </aside>
      
      <!-- Main Content -->
      <main class="admin-main">
        <header class="admin-header">
          <div class="header-content">
            <h1>{{ getPageTitle() }}</h1>
            <div class="user-info">
              <span>{{ (currentUser$ | async)?.email }}</span>
            </div>
          </div>
        </header>
        
        <div class="admin-content">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>

    <!-- Access Denied Message -->
    <div class="access-denied" *ngIf="!isUserAdmin && (currentUser$ | async)">
      <div class="denied-content">
        <h1>🚫 Erişim Reddedildi</h1>
        <p>Bu sayfaya erişim yetkiniz bulunmamaktadır.</p>
        <p>Sadece admin kullanıcılar admin paneline erişebilir.</p>
        <button (click)="goHome()" class="home-btn">Ana Sayfaya Dön</button>
      </div>
    </div>

    <!-- Loading State -->
    <div class="loading-state" *ngIf="!(currentUser$ | async)">
      <div class="loading-content">
        <div class="spinner"></div>
        <p>Kullanıcı bilgileri yükleniyor...</p>
      </div>
    </div>
  `,
  styles: [`
    .admin-layout {
      display: flex;
      min-height: 100vh;
      background: #f8f9fa;
    }

    .admin-sidebar {
      width: 280px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      display: flex;
      flex-direction: column;
      box-shadow: 4px 0 15px rgba(0,0,0,0.1);
      position: fixed;
      height: 100vh;
      z-index: 1000;
    }

    .sidebar-header {
      padding: 30px 20px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      text-align: center;
      background: rgba(255,255,255,0.05);
    }

    .sidebar-header h2 {
      margin: 0 0 10px 0;
      font-size: 26px;
      color: #ffffff;
      font-weight: 600;
      text-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .sidebar-header p {
      margin: 0;
      color: rgba(255,255,255,0.8);
      font-size: 14px;
      font-weight: 500;
    }

    .sidebar-nav {
      flex: 1;
      padding: 20px 0;
    }

    .nav-item {
      display: flex;
      align-items: center;
      padding: 16px 20px;
      color: rgba(255,255,255,0.9);
      text-decoration: none;
      transition: all 0.3s ease;
      border-left: 4px solid transparent;
      margin: 4px 15px;
      border-radius: 8px;
      font-weight: 500;
    }

    .nav-item:hover {
      background: rgba(255,255,255,0.1);
      border-left-color: #ffffff;
      color: #ffffff;
      transform: translateX(5px);
    }

    .nav-item.active {
      background: rgba(255,255,255,0.15);
      border-left-color: #ffffff;
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }

    .nav-icon {
      margin-right: 15px;
      font-size: 20px;
      width: 24px;
      text-align: center;
    }

    .sidebar-footer {
      padding: 20px;
      border-top: 1px solid rgba(255,255,255,0.1);
      background: rgba(255,255,255,0.05);
    }

    .logout-btn {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 12px;
      transition: all 0.3s ease;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(238, 90, 36, 0.3);
    }

    .logout-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(238, 90, 36, 0.4);
    }

    .home-link {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
      background: linear-gradient(135deg, #74b9ff 0%, #0984e3 100%);
      color: white;
      text-decoration: none;
      border-radius: 8px;
      transition: all 0.3s ease;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(9, 132, 227, 0.3);
    }

    .home-link:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(9, 132, 227, 0.4);
    }

    .admin-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      margin-left: 280px;
    }

    .admin-header {
      background: white;
      padding: 25px 40px;
      border-bottom: 1px solid #e9ecef;
      box-shadow: 0 2px 10px rgba(0,0,0,0.08);
      position: sticky;
      top: 0;
      z-index: 100;
    }

    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header-content h1 {
      margin: 0;
      color: #2c3e50;
      font-size: 32px;
      font-weight: 700;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .user-info {
      color: #7f8c8d;
      font-size: 16px;
      font-weight: 500;
      padding: 10px 20px;
      background: #f8f9fa;
      border-radius: 20px;
      border: 1px solid #e9ecef;
    }

    .admin-content {
      flex: 1;
      padding: 40px;
      overflow-y: auto;
      background: #ffffff;
      margin: 20px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
    }

    .access-denied {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .denied-content {
      background: white;
      padding: 40px;
      border-radius: 15px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    }

    .denied-content h1 {
      color: #e74c3c;
      font-size: 60px;
      margin-bottom: 20px;
    }

    .denied-content p {
      color: #34495e;
      font-size: 18px;
      margin-bottom: 25px;
      line-height: 1.6;
    }

    .home-btn {
      padding: 15px 30px;
      background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
      color: white;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      font-size: 18px;
      font-weight: 600;
      transition: all 0.3s ease;
      box-shadow: 0 5px 15px rgba(52, 152, 219, 0.3);
    }

    .home-btn:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 25px rgba(52, 152, 219, 0.4);
    }

    .loading-state {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(255, 255, 255, 0.9);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .loading-content {
      text-align: center;
    }

    .spinner {
      border: 8px solid #f3f3f3;
      border-top: 8px solid #3498db;
      border-radius: 50%;
      width: 80px;
      height: 80px;
      animation: spin 1s linear infinite;
      margin: 0 auto 20px;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    @media (max-width: 768px) {
      .admin-sidebar {
        width: 100%;
        position: fixed;
        z-index: 1000;
        transform: translateX(-100%);
        transition: transform 0.3s ease;
      }

      .admin-sidebar.open {
        transform: translateX(0);
      }

      .admin-main {
        margin-left: 0;
      }

      .admin-content {
        margin: 10px;
        padding: 20px;
      }

      .admin-header {
        padding: 20px;
      }

      .header-content h1 {
        font-size: 24px;
      }
    }
  `]
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  currentUser$: Observable<any>;
  isUserAdmin = false;
  private destroy$ = new Subject<void>();

  constructor(
    private store: Store<AppState>,
    private router: Router
  ) {
    this.currentUser$ = this.store.select(selectUser);
  }

  ngOnInit(): void {
    this.currentUser$
      .pipe(
        takeUntil(this.destroy$),
        tap(user => {
          if (!user) {
            this.router.navigate(['/home']);
            return;
          }
          
          // Role kontrolü
          if (user.role !== 'admin') {
            console.log('❌ User is not admin, redirecting to home');
            this.router.navigate(['/home']);
            return;
          }
          
          this.isUserAdmin = true;
        })
      )
      .subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  logout(): void {
    this.store.dispatch(logoutStart());
  }

  getPageTitle(): string {
    const url = this.router.url;
    if (url.includes('/dashboard')) return 'Dashboard';
    if (url.includes('/products')) return 'Ürün Yönetimi';
    if (url.includes('/orders')) return 'Sipariş Yönetimi';
    if (url.includes('/users')) return 'Kullanıcı Yönetimi';
    if (url.includes('/inventory')) return 'Stok Yönetimi';
    if (url.includes('/analytics')) return 'Analitik';
    return 'Admin Panel';
  }

  goHome(): void {
    this.router.navigate(['/home']);
  }
}
