import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="dashboard-header">
        <h2>Hoş Geldiniz! 👋</h2>
        <p>Bugünkü genel durum ve istatistikler</p>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>Toplam Sipariş</h3>
            <div class="stat-number">1,247</div>
            <div class="stat-change positive">+12% bu ay</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-content">
            <h3>Toplam Gelir</h3>
            <div class="stat-number">₺45,230</div>
            <div class="stat-change positive">+8% bu ay</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>Aktif Kullanıcı</h3>
            <div class="stat-number">892</div>
            <div class="stat-change positive">+5% bu ay</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🛍️</div>
          <div class="stat-content">
            <h3>Toplam Ürün</h3>
            <div class="stat-number">156</div>
            <div class="stat-change neutral">0% bu ay</div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions">
        <h3>Hızlı İşlemler</h3>
        <div class="actions-grid">
          <a routerLink="/admin/products/new" class="action-card">
            <div class="action-icon">➕</div>
            <h4>Yeni Ürün Ekle</h4>
            <p>Yeni ürün ekleyin</p>
          </a>

          <a routerLink="/admin/orders" class="action-card">
            <div class="action-icon">📋</div>
            <h4>Siparişleri Görüntüle</h4>
            <p>Tüm siparişleri yönetin</p>
          </a>

          <a routerLink="/admin/users" class="action-card">
            <div class="action-icon">👤</div>
            <h4>Kullanıcı Yönetimi</h4>
            <p>Kullanıcı hesaplarını yönetin</p>
          </a>

          <a routerLink="/admin/inventory" class="action-card">
            <div class="action-icon">📊</div>
            <h4>Stok Kontrolü</h4>
            <p>Stok seviyelerini kontrol edin</p>
          </a>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="recent-activity">
        <h3>Son Aktiviteler</h3>
        <div class="activity-list">
          <div class="activity-item">
            <div class="activity-icon">🆕</div>
            <div class="activity-content">
              <h4>Yeni sipariş alındı</h4>
              <p>Sipariş #1234 - ₺150</p>
              <span class="activity-time">2 dakika önce</span>
            </div>
          </div>

          <div class="activity-item">
            <div class="activity-icon">📦</div>
            <div class="activity-content">
              <h4>Sipariş kargoya verildi</h4>
              <p>Sipariş #1230 - Kargo takip: TR123456789</p>
              <span class="activity-time">15 dakika önce</span>
            </div>
          </div>

          <div class="activity-item">
            <div class="activity-icon">👤</div>
            <div class="activity-content">
              <h4>Yeni kullanıcı kaydı</h4>
              <p>ahmet@email.com</p>
              <span class="activity-time">1 saat önce</span>
            </div>
          </div>

          <div class="activity-item">
            <div class="activity-icon">⚠️</div>
            <div class="activity-content">
              <h4>Düşük stok uyarısı</h4>
              <p>Şapka Modeli A - Sadece 5 adet kaldı</p>
              <span class="activity-time">2 saat önce</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard {
      max-width: 1200px;
      margin: 0 auto;
    }

    .dashboard-header {
      text-align: center;
      margin-bottom: 40px;
    }

    .dashboard-header h2 {
      color: #2c3e50;
      margin-bottom: 10px;
      font-size: 32px;
    }

    .dashboard-header p {
      color: #7f8c8d;
      font-size: 18px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }

    .stat-card {
      background: white;
      padding: 25px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      display: flex;
      align-items: center;
      transition: transform 0.3s ease;
    }

    .stat-card:hover {
      transform: translateY(-5px);
    }

    .stat-icon {
      font-size: 48px;
      margin-right: 20px;
    }

    .stat-content h3 {
      margin: 0 0 10px 0;
      color: #7f8c8d;
      font-size: 14px;
      font-weight: 500;
    }

    .stat-number {
      font-size: 28px;
      font-weight: bold;
      color: #2c3e50;
      margin-bottom: 5px;
    }

    .stat-change {
      font-size: 12px;
      font-weight: 500;
    }

    .stat-change.positive {
      color: #27ae60;
    }

    .stat-change.negative {
      color: #e74c3c;
    }

    .stat-change.neutral {
      color: #7f8c8d;
    }

    .quick-actions {
      margin-bottom: 40px;
    }

    .quick-actions h3 {
      color: #2c3e50;
      margin-bottom: 20px;
      font-size: 24px;
    }

    .actions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
    }

    .action-card {
      background: white;
      padding: 25px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      text-decoration: none;
      color: inherit;
      text-align: center;
      transition: all 0.3s ease;
    }

    .action-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 8px 15px rgba(0,0,0,0.15);
    }

    .action-icon {
      font-size: 48px;
      margin-bottom: 15px;
    }

    .action-card h4 {
      margin: 0 0 10px 0;
      color: #2c3e50;
      font-size: 18px;
    }

    .action-card p {
      margin: 0;
      color: #7f8c8d;
      font-size: 14px;
    }

    .recent-activity {
      background: white;
      padding: 30px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }

    .recent-activity h3 {
      color: #2c3e50;
      margin-bottom: 25px;
      font-size: 24px;
    }

    .activity-list {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .activity-item {
      display: flex;
      align-items: flex-start;
      padding: 20px;
      border: 1px solid #ecf0f1;
      border-radius: 8px;
      transition: background 0.3s ease;
    }

    .activity-item:hover {
      background: #f8f9fa;
    }

    .activity-icon {
      font-size: 24px;
      margin-right: 15px;
      margin-top: 5px;
    }

    .activity-content h4 {
      margin: 0 0 5px 0;
      color: #2c3e50;
      font-size: 16px;
    }

    .activity-content p {
      margin: 0 0 5px 0;
      color: #7f8c8d;
      font-size: 14px;
    }

    .activity-time {
      color: #95a5a6;
      font-size: 12px;
    }

    @media (max-width: 768px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }

      .actions-grid {
        grid-template-columns: 1fr;
      }

      .dashboard-header h2 {
        font-size: 24px;
      }

      .stat-card {
        padding: 20px;
      }

      .stat-icon {
        font-size: 36px;
      }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  constructor() {}

  ngOnInit(): void {}
}
