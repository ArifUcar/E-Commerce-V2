import { Routes } from '@angular/router';
import { environment } from '../environments/environment';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  {
    path: 'home',
    loadComponent: () => import('./components/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'products',
    loadComponent: () => import('./components/products/products.component').then(m => m.ProductsComponent)
  },
  {
    path: 'auth',
    loadComponent: () => import('./components/auth/auth.component').then(m => m.AuthComponent)
  },
  {
    path: 'login',
    redirectTo: '/auth'
  },
  {
    path: 'register',
    redirectTo: '/auth'
  },
  {
    path: 'cart',
    loadComponent: () => import('./components/cart/cart.component').then(m => m.CartComponent)
  },
  {
    path: 'orders',
    loadComponent: () => import('./components/order-history/order-history.component').then(m => m.OrderHistoryComponent)
  },
  {
    path: 'orders/:id',
    loadComponent: () => import('./components/order-detail/order-detail.component').then(m => m.OrderDetailComponent)
  },
  // Cloud Functions Test sadece development'ta erişilebilir
  ...(environment.production ? [] : [{
    path: 'cloud-functions-test',
    loadComponent: () => import('./components/cloud-functions-test/cloud-functions-test.component').then(m => m.CloudFunctionsTestComponent)
  }]),
  {
    path: 'admin',
    loadComponent: () => import('./components/admin/admin-layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    canActivate: [() => import('./guards/admin.guard').then(m => m.AdminGuard)],
    canActivateChild: [() => import('./guards/admin.guard').then(m => m.AdminGuard)],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./components/admin/admin-dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'products',
        loadComponent: () => import('./components/admin/admin-products/admin-products.component').then(m => m.AdminProductsComponent)
      },
      {
        path: 'orders',
        loadComponent: () => import('./components/admin/admin-orders/admin-orders.component').then(m => m.AdminOrdersComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./components/admin/admin-users/admin-users.component').then(m => m.AdminUsersComponent)
      },
      {
        path: 'inventory',
        loadComponent: () => import('./components/admin/admin-inventory/admin-inventory.component').then(m => m.AdminInventoryComponent)
      },
      {
        path: 'analytics',
        loadComponent: () => import('./components/admin/admin-analytics/admin-analytics.component').then(m => m.AdminAnalyticsComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: '/home'
  }
];
