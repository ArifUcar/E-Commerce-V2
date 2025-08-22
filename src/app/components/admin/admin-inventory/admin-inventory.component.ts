import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-inventory',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inventory-management">
      <h2>Stok Yönetimi</h2>
      <p>Bu sayfa stok yönetimi için hazırlanıyor...</p>
    </div>
  `,
  styles: [`
    .inventory-management {
      text-align: center;
      padding: 50px;
    }
  `]
})
export class AdminInventoryComponent {}
