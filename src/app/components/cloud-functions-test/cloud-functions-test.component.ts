import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cloud-functions-test',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  template: `
    <div class="test-container">
      <h2>Cloud Functions Test Sayfası</h2>
      
      <!-- Admin User Creation Section -->
      <div class="admin-section">
        <h3>Admin Kullanıcı Oluştur</h3>
        <p>Mevcut kullanıcıyı admin yapmak için butona tıklayın:</p>
        <button 
          class="btn-admin" 
          (click)="createAdminUser()"
          [disabled]="!currentUser"
        >
          {{ currentUser ? 'Mevcut Kullanıcıyı Admin Yap' : 'Önce giriş yapın' }}
        </button>
        
        <div *ngIf="currentUser" class="user-info">
          <p><strong>Mevcut Kullanıcı:</strong> {{ currentUser.email }}</p>
          <p><strong>Role:</strong> <span [class]="'role-' + currentUser.role">{{ currentUser.role }}</span></p>
        </div>
      </div>

      <div class="test-buttons">
        <button class="test-btn" (click)="testFunction()">Test Function</button>
        <button class="test-btn" (click)="healthCheck()">Health Check</button>
        <button class="test-btn" (click)="checkInventoryLevels()">Check Inventory</button>
      </div>

      <div class="results">
        <h3>Test Sonuçları:</h3>
        <pre>{{ testResults | json }}</pre>
      </div>
    </div>
  `,
  styles: [`
    .test-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }

    .admin-section {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
      border: 1px solid #e9ecef;
    }

    .admin-section h3 {
      margin-top: 0;
      color: #2c3e50;
    }

    .btn-admin {
      background: #e74c3c;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 16px;
      margin-bottom: 15px;
    }

    .btn-admin:hover:not(:disabled) {
      background: #c0392b;
    }

    .btn-admin:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .user-info {
      background: white;
      padding: 15px;
      border-radius: 6px;
      border: 1px solid #dee2e6;
    }

    .user-info p {
      margin: 5px 0;
    }

    .role-user {
      color: #28a745;
      font-weight: bold;
    }

    .role-admin {
      color: #dc3545;
      font-weight: bold;
    }

    .test-buttons {
      display: flex;
      gap: 15px;
      margin-bottom: 30px;
      flex-wrap: wrap;
    }

    .test-btn {
      background: #3498db;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 16px;
    }

    .test-btn:hover {
      background: #2980b9;
    }

    .results {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      border: 1px solid #e9ecef;
    }

    .results h3 {
      margin-top: 0;
      color: #2c3e50;
    }

    pre {
      background: white;
      padding: 15px;
      border-radius: 6px;
      border: 1px solid #dee2e6;
      overflow-x: auto;
      white-space: pre-wrap;
      word-wrap: break-word;
    }
  `]
})
export class CloudFunctionsTestComponent implements OnInit {
  testResults: any = {};
  currentUser: any = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Mevcut kullanıcıyı dinle
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      console.log('Current user updated:', user);
    });
  }

  async createAdminUser(): Promise<void> {
    if (!this.currentUser) {
      alert('Önce giriş yapın!');
      return;
    }

    try {
      await this.authService.createAdminUser(this.currentUser.uid);
      alert('Kullanıcı admin yapıldı! Sayfayı yenileyin.');
    } catch (error) {
      console.error('Error creating admin user:', error);
      alert('Admin kullanıcı oluşturulurken hata: ' + error);
    }
  }

  async testFunction(): Promise<void> {
    try {
      const response = await this.http.get('http://localhost:5001/tfunny-6a890/europe-west1/testFunction').toPromise();
      this.testResults.testFunction = response;
    } catch (error) {
      this.testResults.testFunction = { error: error };
    }
  }

  async healthCheck(): Promise<void> {
    try {
      const response = await this.http.get('http://localhost:5001/tfunny-6a890/europe-west1/healthCheck').toPromise();
      this.testResults.healthCheck = response;
    } catch (error) {
      this.testResults.healthCheck = { error: error };
    }
  }

  async checkInventoryLevels(): Promise<void> {
    try {
      const response = await this.http.get('http://localhost:5001/tfunny-6a890/europe-west1/checkInventoryLevels').toPromise();
      this.testResults.checkInventoryLevels = response;
    } catch (error) {
      this.testResults.checkInventoryLevels = { error: error };
    }
  }
}
