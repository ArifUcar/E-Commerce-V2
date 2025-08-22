import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil } from 'rxjs';
import { AppState } from '../../../store/app.state';
import { selectUser } from '../../../store/selectors/auth.selectors';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="users-management">
      <div class="page-header">
        <h2>Kullanıcı Yönetimi</h2>
        <div class="header-actions">
          <button class="btn-secondary" (click)="testCreateAdmin()" *ngIf="isCurrentUserAdmin">
            🧪 Test Admin Oluştur
          </button>
          <button class="btn-primary" (click)="openAddAdminModal()" *ngIf="isCurrentUserAdmin">
            <span>👑</span>
            Admin Kullanıcı Ekle
          </button>
        </div>
      </div>

      <!-- Admin User Creation Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Admin Kullanıcı Ekle</h3>
            <button class="close-btn" (click)="closeModal()">×</button>
          </div>

          <form [formGroup]="adminForm" (ngSubmit)="onSubmit()" class="admin-form">
            <div class="form-group">
              <label for="email">E-posta Adresi *</label>
              <input 
                type="email" 
                id="email" 
                formControlName="email" 
                placeholder="admin@example.com"
                class="form-input"
              >
              <div class="error-message" *ngIf="adminForm.get('email')?.invalid && adminForm.get('email')?.touched">
                Geçerli bir e-posta adresi girin
              </div>
            </div>

            <div class="form-group">
              <label for="password">Şifre *</label>
              <input 
                type="password" 
                id="password" 
                formControlName="password" 
                placeholder="En az 6 karakter"
                class="form-input"
              >
              <div class="error-message" *ngIf="adminForm.get('password')?.invalid && adminForm.get('password')?.touched">
                Şifre en az 6 karakter olmalıdır
              </div>
            </div>

            <div class="form-group">
              <label for="displayName">Görünen Ad</label>
              <input 
                type="text" 
                id="displayName" 
                formControlName="displayName" 
                placeholder="Admin Kullanıcı"
                class="form-input"
              >
            </div>

            <div class="form-actions">
              <button type="button" class="btn-secondary" (click)="closeModal()">İptal</button>
              <button type="submit" class="btn-primary" [disabled]="adminForm.invalid || submitting">
                <span *ngIf="submitting" class="loading-spinner"></span>
                Admin Kullanıcı Oluştur
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Users List -->
      <div class="users-section">
        <h3>Mevcut Kullanıcılar</h3>
        <p>Kullanıcı listesi burada görüntülenecek...</p>
        <div class="info-box">
          <h4>Admin Kullanıcı Ekleme</h4>
          <p>Yeni admin kullanıcı eklemek için yukarıdaki "Admin Kullanıcı Ekle" butonunu kullanın.</p>
          <ul>
            <li>Sadece mevcut admin kullanıcılar yeni admin ekleyebilir</li>
            <li>Admin kullanıcılar tüm admin paneline erişebilir</li>
            <li>Normal kullanıcılar sadece kendi hesaplarını yönetebilir</li>
          </ul>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .users-management {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    }

    .page-header h2 {
      color: #2c3e50;
      margin: 0;
      font-size: 28px;
    }

    .header-actions {
      display: flex;
      gap: 15px;
      align-items: center;
    }

    .btn-primary {
      background: #e74c3c;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      transition: background 0.3s ease;
    }

    .btn-primary:hover:not(:disabled) {
      background: #c0392b;
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .users-section {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .users-section h3 {
      margin-top: 0;
      color: #2c3e50;
    }

    .info-box {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #e74c3c;
      margin-top: 20px;
    }

    .info-box h4 {
      margin-top: 0;
      color: #2c3e50;
    }

    .info-box ul {
      margin: 10px 0;
      padding-left: 20px;
    }

    .info-box li {
      margin-bottom: 8px;
      line-height: 1.5;
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .modal-content {
      background: white;
      border-radius: 8px;
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #e9ecef;
    }

    .modal-header h3 {
      margin: 0;
      color: #2c3e50;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #7f8c8d;
    }

    .admin-form {
      padding: 20px;
    }

    .form-group {
      margin-bottom: 20px;
    }

    .form-group label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      color: #2c3e50;
    }

    .form-input {
      width: 100%;
      padding: 10px 15px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 14px;
      transition: border-color 0.3s ease;
    }

    .form-input:focus {
      outline: none;
      border-color: #e74c3c;
    }

    .error-message {
      color: #e74c3c;
      font-size: 12px;
      margin-top: 5px;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 15px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e9ecef;
    }

    .btn-secondary {
      background: #95a5a6;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 16px;
    }

    .btn-secondary:hover {
      background: #7f8c8d;
    }

    .loading-spinner {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 2px solid #ffffff;
      border-top: 2px solid transparent;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-right: 8px;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class AdminUsersComponent implements OnInit, OnDestroy {
  showModal = false;
  submitting = false;
  isCurrentUserAdmin = false;
  
  adminForm: FormGroup;
  
  private destroy$ = new Subject<void>();

  constructor(
    private store: Store<AppState>,
    private authService: AuthService,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.adminForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      displayName: ['']
    });
  }

  ngOnInit(): void {
    // Mevcut kullanıcının admin olup olmadığını kontrol et
    this.store.select(selectUser).pipe(
      takeUntil(this.destroy$)
    ).subscribe(user => {
      this.isCurrentUserAdmin = user?.role === 'admin';
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openAddAdminModal(): void {
    if (!this.isCurrentUserAdmin) {
      alert('Sadece admin kullanıcılar yeni admin ekleyebilir!');
      return;
    }
    this.showModal = true;
    this.adminForm.reset();
  }

  closeModal(): void {
    this.showModal = false;
    this.adminForm.reset();
  }

  async onSubmit(): Promise<void> {
    if (this.adminForm.valid && this.isCurrentUserAdmin) {
      this.submitting = true;
      
      try {
        const { email, password, displayName } = this.adminForm.value;
        console.log('🔄 Creating admin user:', { email, displayName });
        
        // Yeni admin kullanıcı oluştur
        await this.authService.createAdminUserAccount(email, password, displayName);
        
        alert('✅ Admin kullanıcı başarıyla oluşturuldu!\n\nE-posta: ' + email + '\nŞifre: ' + password + '\n\nBu bilgileri güvenli bir yerde saklayın!');
        this.closeModal();
        
        // Form'u temizle
        this.adminForm.reset();
        
      } catch (error: any) {
        console.error('❌ Error creating admin user:', error);
        
        // Daha detaylı hata mesajı
        let errorMessage = 'Admin kullanıcı oluşturulurken hata oluştu.';
        
        if (error.message) {
          errorMessage = error.message;
        } else if (error.code) {
          switch (error.code) {
            case 'auth/email-already-in-use':
              errorMessage = 'Bu e-posta adresi zaten kullanımda. Farklı bir e-posta adresi deneyin.';
              break;
            case 'auth/weak-password':
              errorMessage = 'Şifre çok zayıf. En az 6 karakter olmalıdır.';
              break;
            case 'auth/invalid-email':
              errorMessage = 'Geçersiz e-posta adresi formatı.';
              break;
            default:
              errorMessage = `Firebase hatası: ${error.code}`;
          }
        }
        
        alert('❌ Hata: ' + errorMessage);
      } finally {
        this.submitting = false;
      }
    } else {
      alert('❌ Form geçersiz veya admin yetkiniz yok!');
    }
  }

  goHome(): void {
    this.router.navigate(['/home']);
  }

  // Test amaçlı admin kullanıcı oluşturma
  async testCreateAdmin(): Promise<void> {
    try {
      const testEmail = 'admin@test.com';
      const testPassword = '123456';
      const testDisplayName = 'Test Admin';
      
      console.log('🧪 Test admin user creation:', { testEmail, testDisplayName });
      
      await this.authService.createAdminUserAccount(testEmail, testPassword, testDisplayName);
      
      alert('✅ Test admin kullanıcı başarıyla oluşturuldu!\n\nE-posta: ' + testEmail + '\nŞifre: ' + testPassword);
      
    } catch (error: any) {
      console.error('❌ Test admin creation failed:', error);
      alert('❌ Test admin oluşturma başarısız: ' + (error.message || error));
    }
  }
}
