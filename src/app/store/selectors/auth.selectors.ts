import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AuthState } from '../reducers/auth.reducer';

export const selectAuthState = createFeatureSelector<AuthState>('auth');

export const selectUser = createSelector(
  selectAuthState,
  (state: AuthState) => state.user
);

export const selectIsAuthenticated = createSelector(
  selectUser,
  (user) => user !== null
);

export const selectAuthLoading = createSelector(
  selectAuthState,
  (state: AuthState) => state.loading
);

export const selectAuthError = createSelector(
  selectAuthState,
  (state: AuthState) => state.error
);

export const selectUserUid = createSelector(
  selectUser,
  (user) => user?.uid
);

export const selectUserEmail = createSelector(
  selectUser,
  (user) => user?.email
);

export const selectUserDisplayName = createSelector(
  selectUser,
  (user) => user?.displayName
);
