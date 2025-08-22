import { createAction, props } from '@ngrx/store';
import { AuthUser } from '../../services/auth.service';

// Login Actions
export const loginStart = createAction(
  '[Auth] Login Start',
  props<{ email: string; password: string }>()
);

export const loginSuccess = createAction(
  '[Auth] Login Success',
  props<{ user: AuthUser }>()
);

export const loginFailure = createAction(
  '[Auth] Login Failure',
  props<{ error: string }>()
);

// Register Actions
export const registerStart = createAction(
  '[Auth] Register Start',
  props<{ email: string; password: string; displayName?: string }>()
);

export const registerSuccess = createAction(
  '[Auth] Register Success',
  props<{ user: AuthUser }>()
);

export const registerFailure = createAction(
  '[Auth] Register Failure',
  props<{ error: string }>()
);

// Google Sign In Actions
export const googleSignInStart = createAction('[Auth] Google Sign In Start');

export const googleSignInSuccess = createAction(
  '[Auth] Google Sign In Success',
  props<{ user: AuthUser }>()
);

export const googleSignInFailure = createAction(
  '[Auth] Google Sign In Failure',
  props<{ error: string }>()
);

// Logout Actions
export const logoutStart = createAction('[Auth] Logout Start');

export const logoutSuccess = createAction('[Auth] Logout Success');

export const logoutFailure = createAction(
  '[Auth] Logout Failure',
  props<{ error: string }>()
);

// Auth State Actions
export const authStateChanged = createAction(
  '[Auth] Auth State Changed',
  props<{ user: AuthUser | null }>()
);

export const clearAuthError = createAction('[Auth] Clear Auth Error');
