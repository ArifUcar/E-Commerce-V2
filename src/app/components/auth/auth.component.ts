import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import * as AuthActions from '../../store/actions/auth.actions';
import { selectAuthLoading, selectAuthError } from '../../store/selectors/auth.selectors';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-container">
      <div class="auth-background">
        <div class="auth-background-overlay"></div>
      </div>
      
      <div class="auth-card">
        <div class="auth-header">
          <div class="logo">
            <h1>TFunny</h1>
            <p>Hat Store</p>
          </div>
        </div>

        <div class="auth-tabs">
          <button 
            [class.active]="!isLoginMode" 
            (click)="setLoginMode(false)"
            class="tab-btn">
            <span class="tab-icon">👤</span>
            Kayıt Ol
          </button>
          <button 
            [class.active]="isLoginMode" 
            (click)="setLoginMode(true)"
            class="tab-btn">
            <span class="tab-icon">🔐</span>
            Giriş Yap
          </button>
        </div>

        <form [formGroup]="authForm" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="email" class="form-label">
              <span class="label-icon">📧</span>
              E-posta
            </label>
            <input 
              type="email" 
              id="email" 
              formControlName="email" 
              placeholder="ornek@email.com"
              class="form-input"
              [class.error]="isFieldInvalid('email')">
            <div *ngIf="isFieldInvalid('email')" class="error-message">
              <span class="error-icon">⚠️</span>
              {{ getFieldError('email') }}
            </div>
          </div>

          <div class="form-group" *ngIf="!isLoginMode">
            <label for="displayName" class="form-label">
              <span class="label-icon">👤</span>
              Ad Soyad
            </label>
            <input 
              type="text" 
              id="displayName" 
              formControlName="displayName" 
              placeholder="Adınız ve soyadınız"
              class="form-input"
              [class.error]="isFieldInvalid('displayName')">
            <div *ngIf="isFieldInvalid('displayName')" class="error-message">
              <span class="error-icon">⚠️</span>
              {{ getFieldError('displayName') }}
            </div>
          </div>

          <div class="form-group">
            <label for="password" class="form-label">
              <span class="label-icon">🔒</span>
              Şifre
            </label>
            <div class="password-input-container">
              <input 
                [type]="showPassword ? 'text' : 'password'"
                id="password" 
                formControlName="password" 
                placeholder="Şifrenizi girin"
                class="form-input password-input"
                [class.error]="isFieldInvalid('password')">
              <button 
                type="button"
                (click)="togglePassword()"
                class="password-toggle"
                [attr.aria-label]="showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'">
                {{ showPassword ? '👁️' : '🙈' }}
              </button>
            </div>
            <div *ngIf="isFieldInvalid('password')" class="error-message">
              <span class="error-icon">⚠️</span>
              {{ getFieldError('password') }}
            </div>
          </div>

          <div class="form-group" *ngIf="!isLoginMode">
            <label for="confirmPassword" class="form-label">
              <span class="label-icon">🔒</span>
              Şifre Tekrar
            </label>
            <div class="password-input-container">
              <input 
                [type]="showConfirmPassword ? 'text' : 'password'"
                id="confirmPassword" 
                formControlName="confirmPassword" 
                placeholder="Şifrenizi tekrar girin"
                class="form-input password-input"
                [class.error]="isFieldInvalid('confirmPassword')">
              <button 
                type="button"
                (click)="toggleConfirmPassword()"
                class="password-toggle"
                [attr.aria-label]="showConfirmPassword ? 'Şifreyi gizle' : 'Şifreyi göster'">
                {{ showConfirmPassword ? '👁️' : '🙈' }}
              </button>
            </div>
            <div *ngIf="isFieldInvalid('confirmPassword')" class="error-message">
              <span class="error-icon">⚠️</span>
              {{ getFieldError('confirmPassword') }}
            </div>
          </div>

          <div *ngIf="error$ | async" class="global-error">
            <span class="error-icon">❌</span>
            {{ error$ | async }}
          </div>

          <button 
            type="submit" 
            [disabled]="authForm.invalid || (loading$ | async)"
            class="submit-btn"
            [class.loading]="loading$ | async">
            <div class="btn-content">
              <span *ngIf="loading$ | async" class="loading-spinner"></span>
              <span *ngIf="!(loading$ | async)">
                {{ isLoginMode ? 'Giriş Yap' : 'Kayıt Ol' }}
              </span>
            </div>
          </button>

          <div class="divider">
            <span>veya</span>
          </div>

          <button 
            type="button" 
            (click)="signInWithGoogle()"
            [disabled]="loading$ | async"
            class="google-btn">
            <span class="google-icon">🔍</span>
            <span>Google ile {{ isLoginMode ? 'Giriş Yap' : 'Kayıt Ol' }}</span>
          </button>
        </form>

        <div class="auth-footer">
          <button routerLink="/home" class="link-btn">
            <span class="link-icon">🏠</span>
            Ana Sayfaya Dön
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 2rem;
      position: relative;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
    
    .auth-background {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse"><circle cx="50" cy="50" r="1" fill="white" opacity="0.1"/></pattern></defs><rect width="100" height="100" fill="url(%23grain)"/></svg>');
      opacity: 0.3;
    }
    
    .auth-background-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.1);
    }
    
    .auth-card {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(20px);
      border-radius: 20px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
      padding: 3rem;
      width: 100%;
      max-width: 450px;
      position: relative;
      z-index: 1;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }
    
    .auth-header {
      text-align: center;
      margin-bottom: 2rem;
    }
    
    .logo h1 {
      margin: 0;
      font-size: 2.5rem;
      font-weight: 800;
      background: linear-gradient(135deg, #667eea, #764ba2);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    
    .logo p {
      margin: 0.5rem 0 0 0;
      color: #666;
      font-size: 1.1rem;
      font-weight: 500;
    }
    
    .auth-tabs {
      display: flex;
      margin-bottom: 2rem;
      background: #f8f9fa;
      border-radius: 12px;
      padding: 0.5rem;
      gap: 0.5rem;
    }
    
    .tab-btn {
      flex: 1;
      padding: 1rem 1.5rem;
      border: none;
      background: none;
      cursor: pointer;
      font-size: 1rem;
      font-weight: 600;
      color: #666;
      transition: all 0.3s ease;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }
    
    .tab-btn:hover {
      background: rgba(102, 126, 234, 0.1);
      color: #667eea;
    }
    
    .tab-btn.active {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
    }
    
    .tab-icon {
      font-size: 1.2rem;
    }
    
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    
    .form-label {
      font-weight: 600;
      color: #333;
      font-size: 0.95rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    
    .label-icon {
      font-size: 1.1rem;
    }
    
    .form-input {
      padding: 1rem 1.2rem;
      border: 2px solid #e1e5e9;
      border-radius: 12px;
      font-size: 1rem;
      transition: all 0.3s ease;
      background: white;
      color: #333;
    }
    
    .form-input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
      transform: translateY(-1px);
    }
    
    .form-input.error {
      border-color: #e74c3c;
      box-shadow: 0 0 0 3px rgba(231, 76, 60, 0.1);
    }
    
    .password-input-container {
      position: relative;
      display: flex;
      align-items: center;
    }
    
    .password-input {
      padding-right: 3rem;
    }
    
    .password-toggle {
      position: absolute;
      right: 0.8rem;
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1.2rem;
      padding: 0.5rem;
      border-radius: 6px;
      transition: background 0.3s ease;
    }
    
    .password-toggle:hover {
      background: rgba(0, 0, 0, 0.1);
    }
    
    .error-message {
      color: #e74c3c;
      font-size: 0.875rem;
      margin-top: 0.25rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 500;
    }
    
    .error-icon {
      font-size: 1rem;
    }
    
    .global-error {
      background: #fdf2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
      padding: 1rem;
      border-radius: 8px;
      font-size: 0.875rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 500;
    }
    
    .submit-btn {
      padding: 1rem 2rem;
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      border: none;
      border-radius: 12px;
      font-size: 1.1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
      position: relative;
      overflow: hidden;
    }
    
    .submit-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(102, 126, 234, 0.5);
    }
    
    .submit-btn:disabled {
      background: #ccc;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
    
    .submit-btn.loading {
      background: linear-gradient(135deg, #667eea, #764ba2);
    }
    
    .btn-content {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }
    
    .loading-spinner {
      width: 20px;
      height: 20px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top: 2px solid white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    
    .divider {
      text-align: center;
      position: relative;
      margin: 2rem 0;
      color: #666;
      font-size: 0.875rem;
    }
    
    .divider::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      height: 1px;
      background: #e1e5e9;
    }
    
    .divider span {
      background: rgba(255, 255, 255, 0.95);
      padding: 0 1rem;
      position: relative;
      z-index: 1;
    }
    
    .google-btn {
      padding: 1rem 2rem;
      background: white;
      color: #333;
      border: 2px solid #e1e5e9;
      border-radius: 12px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.8rem;
    }
    
    .google-btn:hover:not(:disabled) {
      border-color: #667eea;
      background: #f8f9fa;
      transform: translateY(-1px);
    }
    
    .google-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .google-icon {
      font-size: 1.2rem;
    }
    
    .auth-footer {
      margin-top: 2rem;
      text-align: center;
    }
    
    .link-btn {
      background: none;
      border: none;
      color: #667eea;
      cursor: pointer;
      text-decoration: none;
      font-size: 0.875rem;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      margin: 0 auto;
      padding: 0.5rem 1rem;
      border-radius: 8px;
      transition: all 0.3s ease;
    }
    
    .link-btn:hover {
      background: rgba(102, 126, 234, 0.1);
      color: #5a67d8;
    }
    
    .link-icon {
      font-size: 1rem;
    }
    
    @media (max-width: 768px) {
      .auth-container {
        padding: 1rem;
      }
      
      .auth-card {
        padding: 2rem;
        border-radius: 16px;
      }
      
      .logo h1 {
        font-size: 2rem;
      }
      
      .tab-btn {
        padding: 0.8rem 1rem;
        font-size: 0.9rem;
      }
      
      .submit-btn, .google-btn {
        padding: 0.8rem 1.5rem;
        font-size: 1rem;
      }
    }
  `]
})
export class AuthComponent implements OnInit {
  isLoginMode = true;
  authForm!: FormGroup;
  showPassword = false;
  showConfirmPassword = false;
  
  loading$: Observable<boolean>;
  error$: Observable<string | null>;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private store: Store
  ) {
    this.loading$ = this.store.select(selectAuthLoading);
    this.error$ = this.store.select(selectAuthError);
  }

  ngOnInit() {
    this.initForm();
  }

  private initForm() {
    this.authForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      displayName: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['']
    });

    // Kayıt modunda displayName ve confirmPassword zorunlu
    if (!this.isLoginMode) {
      this.authForm.get('displayName')?.setValidators([Validators.required]);
      this.authForm.get('confirmPassword')?.setValidators([
        Validators.required,
        this.passwordMatchValidator.bind(this)
      ]);
    }
  }

  private passwordMatchValidator(control: AbstractControl): { [key: string]: boolean } | null {
    const password = this.authForm?.get('password')?.value;
    const confirmPassword = control.value;
    
    if (password !== confirmPassword) {
      return { 'passwordMismatch': true };
    }
    return null;
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.authForm.get(fieldName);
    return field ? field.invalid && (field.dirty || field.touched) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.authForm.get(fieldName);
    if (!field || !field.errors) return '';

    if (field.errors['required']) return 'Bu alan zorunludur';
    if (field.errors['email']) return 'Geçerli bir e-posta adresi girin';
    if (field.errors['minlength']) return `En az ${field.errors['minlength'].requiredLength} karakter olmalıdır`;
    if (field.errors['passwordMismatch']) return 'Şifreler eşleşmiyor';
    
    return 'Geçersiz değer';
  }

  setLoginMode(loginMode: boolean) {
    this.isLoginMode = loginMode;
    this.authForm.reset();
    this.store.dispatch(AuthActions.clearAuthError());
    
    if (loginMode) {
      this.authForm.get('displayName')?.clearValidators();
      this.authForm.get('confirmPassword')?.clearValidators();
    } else {
      this.authForm.get('displayName')?.setValidators([Validators.required]);
      this.authForm.get('confirmPassword')?.setValidators([
        Validators.required,
        this.passwordMatchValidator.bind(this)
      ]);
    }
    
    this.authForm.get('displayName')?.updateValueAndValidity();
    this.authForm.get('confirmPassword')?.updateValueAndValidity();
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit() {
    if (this.authForm.valid) {
      const { email, password, displayName } = this.authForm.value;
      
      if (this.isLoginMode) {
        this.store.dispatch(AuthActions.loginStart({ email, password }));
      } else {
        this.store.dispatch(AuthActions.registerStart({ email, password, displayName }));
      }
    } else {
      // Form geçersizse tüm alanları touched yap
      Object.keys(this.authForm.controls).forEach(key => {
        const control = this.authForm.get(key);
        if (control) {
          control.markAsTouched();
        }
      });
    }
  }

  signInWithGoogle() {
    this.store.dispatch(AuthActions.googleSignInStart());
  }
}
