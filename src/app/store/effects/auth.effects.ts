import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { of, from } from 'rxjs';
import { Router } from '@angular/router';

import * as AuthActions from '../actions/auth.actions';
import { AuthService, AuthUser } from '../../services/auth.service';

@Injectable()
export class AuthEffects {
  private actions$ = inject(Actions);
  private authService = inject(AuthService);
  private store = inject(Store);
  private router = inject(Router);
  
  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loginStart),
      switchMap(({ email, password }) =>
        from(this.authService.signIn(email, password)).pipe(
          map(() => {
            const user = this.authService.getCurrentUser();
            if (user) {
              return AuthActions.loginSuccess({ user });
            } else {
              throw new Error('Login failed');
            }
          }),
          catchError(error => 
            of(AuthActions.loginFailure({ error: error.message }))
          )
        )
      )
    )
  );

  register$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.registerStart),
      switchMap(({ email, password, displayName }) =>
        from(this.authService.signUp(email, password, displayName)).pipe(
          map(() => {
            const user = this.authService.getCurrentUser();
            if (user) {
              return AuthActions.registerSuccess({ user });
            } else {
              throw new Error('Registration failed');
            }
          }),
          catchError(error => 
            of(AuthActions.registerFailure({ error: error.message }))
          )
        )
      )
    )
  );

  googleSignIn$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.googleSignInStart),
      switchMap(() =>
        from(this.authService.signInWithGoogle()).pipe(
          map(() => {
            const user = this.authService.getCurrentUser();
            if (user) {
              return AuthActions.googleSignInSuccess({ user });
            } else {
              throw new Error('Google sign in failed');
            }
          }),
          catchError(error => 
            of(AuthActions.googleSignInFailure({ error: error.message }))
          )
        )
      )
    )
  );

  logout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.logoutStart),
      switchMap(() =>
        from(this.authService.signOut()).pipe(
          map(() => AuthActions.logoutSuccess()),
          catchError(error => 
            of(AuthActions.logoutFailure({ error: error.message }))
          )
        )
      )
    )
  );

  authSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        AuthActions.loginSuccess,
        AuthActions.registerSuccess,
        AuthActions.googleSignInSuccess
      ),
      tap(() => {
        this.router.navigate(['/home']);
      })
    ),
    { dispatch: false }
  );

  logoutSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.logoutSuccess),
      tap(() => {
        this.router.navigate(['/auth']);
      })
    ),
    { dispatch: false }
  );
}
