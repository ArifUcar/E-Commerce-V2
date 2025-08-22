import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="analytics">
      <h2>Analitik</h2>
      <p>Bu sayfa analitik için hazırlanıyor...</p>
    </div>
  `,
  styles: [`
    .analytics {
      text-align: center;
      padding: 50px;
    }
  `]
})
export class AdminAnalyticsComponent {}
