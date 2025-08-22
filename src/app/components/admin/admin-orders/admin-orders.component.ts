import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="orders-management">
      <h2>Sipariş Yönetimi</h2>
      <p>Bu sayfa sipariş yönetimi için hazırlanıyor...</p>
    </div>
  `,
  styles: [`
    .orders-management {
      text-align: center;
      padding: 50px;
    }
  `]
})
export class AdminOrdersComponent {}
