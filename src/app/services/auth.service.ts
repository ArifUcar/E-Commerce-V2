import { Injectable } from '@angular/core';
import { Auth, User, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile, GoogleAuthProvider, signInWithPopup } from '@angular/fire/auth';
import { Firestore, doc, getDoc, setDoc } from '@angular/fire/firestore';
import { BehaviorSubject, Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import * as AuthActions from '../store/actions/auth.actions';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: 'user' | 'admin';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private store: Store
  ) {
    this.initializeAuthState();
  }

  private async initializeAuthState(): Promise<void> {
    onAuthStateChanged(this.auth, async (user) => {
      if (user) {
        try {
          // Kullanıcı role'ünü Firestore'dan al
          const userRole = await this.getUserRole(user.uid);
          const authUser: AuthUser = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: userRole
          };
          this.currentUserSubject.next(authUser);
          this.store.dispatch(AuthActions.authStateChanged({ user: authUser }));
        } catch (error) {
          console.error('Error getting user role:', error);
          // Hata durumunda varsayılan user role'ü ver
          const authUser: AuthUser = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: 'user'
          };
          this.currentUserSubject.next(authUser);
          this.store.dispatch(AuthActions.authStateChanged({ user: authUser }));
        }
      } else {
        this.currentUserSubject.next(null);
        this.store.dispatch(AuthActions.authStateChanged({ user: null }));
      }
    });
  }

  private async getUserRole(uid: string): Promise<'user' | 'admin'> {
    try {
      const userDoc = doc(this.firestore, 'users', uid);
      const userSnapshot = await getDoc(userDoc);
      
      if (userSnapshot.exists()) {
        const userData = userSnapshot.data();
        return userData['role'] || 'user';
      } else {
        // Kullanıcı dokümanı yoksa oluştur
        await this.createUserDocument(uid);
        return 'user';
      }
    } catch (error) {
      console.error('Error getting user role:', error);
      return 'user';
    }
  }

  private async createUserDocument(uid: string): Promise<void> {
    try {
      const userDoc = doc(this.firestore, 'users', uid);
      await setDoc(userDoc, {
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error creating user document:', error);
    }
  }

  async signUp(email: string, password: string, displayName?: string): Promise<void> {
    try {
      this.loadingSubject.next(true);
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      
      if (displayName && userCredential.user) {
        await updateProfile(userCredential.user, { displayName });
      }

      // Yeni kullanıcı için Firestore dokümanı oluştur
      if (userCredential.user) {
        await this.createUserDocument(userCredential.user.uid);
      }
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async signIn(email: string, password: string): Promise<void> {
    try {
      this.loadingSubject.next(true);
      await signInWithEmailAndPassword(this.auth, email, password);
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async signInWithGoogle(): Promise<void> {
    try {
      this.loadingSubject.next(true);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(this.auth, provider);
      
      // Google ile giriş yapan kullanıcı için Firestore dokümanı oluştur
      if (result.user) {
        await this.createUserDocument(result.user.uid);
      }
    } catch (error) {
      console.error('Google sign in error:', error);
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async signOut(): Promise<void> {
    try {
      this.loadingSubject.next(true);
      await signOut(this.auth);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async resetPassword(email: string): Promise<void> {
    try {
      this.loadingSubject.next(true);
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      console.error('Password reset error:', error);
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }

  // Admin kullanıcı oluşturma metodu (sadece geliştirme için)
  async createAdminUser(uid: string): Promise<void> {
    try {
      const userDoc = doc(this.firestore, 'users', uid);
      await setDoc(userDoc, {
        role: 'admin',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      // Mevcut kullanıcıyı güncelle
      const currentUser = this.currentUserSubject.value;
      if (currentUser && currentUser.uid === uid) {
        const updatedUser = { ...currentUser, role: 'admin' as const };
        this.currentUserSubject.next(updatedUser);
        this.store.dispatch(AuthActions.authStateChanged({ user: updatedUser }));
      }
    } catch (error) {
      console.error('Error creating admin user:', error);
      throw error;
    }
  }

  // Yeni admin kullanıcı hesabı oluşturma (sadece mevcut adminler için)
  async createAdminUserAccount(email: string, password: string, displayName?: string): Promise<void> {
    try {
      console.log('🔐 Creating admin user account for:', email);
      
      // Yeni kullanıcı hesabı oluştur
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      console.log('✅ Firebase Auth user created:', userCredential.user.uid);
      
      if (displayName && userCredential.user) {
        await updateProfile(userCredential.user, { displayName });
        console.log('✅ User profile updated with display name');
      }

      // Firestore'da admin role'ü ile kullanıcı dokümanı oluştur
      if (userCredential.user) {
        const userDoc = doc(this.firestore, 'users', userCredential.user.uid);
        const userData = {
          role: 'admin',
          email: email,
          displayName: displayName || email,
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: this.currentUserSubject.value?.uid || 'system'
        };
        
        await setDoc(userDoc, userData);
        console.log('✅ Firestore user document created with admin role');
        
        // Kullanıcıyı otomatik olarak giriş yap
        console.log('✅ Admin user account created successfully!');
      }
    } catch (error: any) {
      console.error('❌ Error creating admin user account:', error);
      
      // Daha detaylı hata mesajları
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('Bu e-posta adresi zaten kullanımda. Farklı bir e-posta adresi deneyin.');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Şifre çok zayıf. En az 6 karakter olmalıdır.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Geçersiz e-posta adresi formatı.');
      } else {
        throw new Error(`Admin kullanıcı oluşturulurken hata: ${error.message}`);
      }
    }
  }
}
