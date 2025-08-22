import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HeaderComponent } from './components/header/header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, HeaderComponent],
  template: `
    <div class="app-container">
      <!-- Header sadece admin sayfalarında değilse göster -->
      <app-header *ngIf="!isAdminPage()"></app-header>
      
      <main class="app-main" [class.admin-page]="isAdminPage()">
        <router-outlet></router-outlet>
      </main>
      
      <!-- Footer sadece admin sayfalarında değilse göster -->
      <footer class="app-footer" *ngIf="!isAdminPage()">
        <p>&copy; 2025 TFunny Hat Store. Tüm hakları saklıdır.</p>
      </footer>
    </div>
  `,
  styles: [`
    .app-container {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    
    .app-main {
      flex: 1;
      padding: 2rem 1rem;
    }

    .app-main.admin-page {
      padding: 0;
    }
    
    .app-footer {
      background-color: #f8f9fa;
      color: #666;
      text-align: center;
      padding: 1rem;
      margin-top: auto;
    }
  `]
})
export class AppComponent {
  constructor(private router: Router) {}

  isAdminPage(): boolean {
    return this.router.url.includes('/admin');
  }
}
