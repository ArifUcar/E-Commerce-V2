import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, map, take, tap, catchError, of } from 'rxjs';
import { AppState } from '../store/app.state';
import { selectUser } from '../store/selectors/auth.selectors';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  private store = inject(Store<AppState>);
  private router = inject(Router);

  canActivate(): Observable<boolean | UrlTree> {
    return this.store.select(selectUser).pipe(
      take(1),
      tap(user => {
        console.log('🔒 Admin Guard - Checking access...');
        console.log('🔒 Admin Guard - Current user:', user);
        if (user) {
          console.log('🔒 Admin Guard - User role:', user.role);
          console.log('🔒 Admin Guard - User UID:', user.uid);
        }
      }),
      map(user => {
        // Kullanıcı yoksa auth sayfasına yönlendir
        if (!user) {
          console.log('❌ Admin Guard - No user found, redirecting to auth');
          return this.router.createUrlTree(['/auth']);
        }
        
        // Role kontrolü
        if (!user.role || user.role !== 'admin') {
          console.log('❌ Admin Guard - User is not admin, redirecting to home');
          console.log('❌ Admin Guard - User role:', user.role);
          return this.router.createUrlTree(['/home']);
        }
        
        // Admin kullanıcı - erişim izni ver
        console.log('✅ Admin Guard - Access granted for admin user');
        return true;
      }),
      catchError(error => {
        console.error('❌ Admin Guard - Error occurred:', error);
        // Hata durumunda güvenlik için ana sayfaya yönlendir
        return of(this.router.createUrlTree(['/home']));
      })
    );
  }
}
