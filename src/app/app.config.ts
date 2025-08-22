import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideStorage, getStorage } from '@angular/fire/storage';
import { provideFunctions, getFunctions } from '@angular/fire/functions';

import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { authReducer } from './store/reducers/auth.reducer';
import { productReducer } from './store/reducers/product.reducer';
import { cartReducer } from './store/reducers/cart.reducer';
import { orderReducer } from './store/reducers/order.reducer';
import { AuthEffects } from './store/effects/auth.effects';
import { ProductEffects } from './store/effects/product.effects';
import { CartEffects } from './store/effects/cart.effects';
import { OrderEffects } from './store/effects/order.effects';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    
            // NgRx Store Configuration
        provideStore({
          auth: authReducer,
          products: productReducer,
          cart: cartReducer,
          orders: orderReducer
        }),
        provideEffects([AuthEffects, ProductEffects, CartEffects, OrderEffects]),
    provideStoreDevtools({
      maxAge: 25,
      logOnly: environment.production
    }),
    
    // Firebase Configuration
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideFirestore(() => getFirestore()),
    provideAuth(() => getAuth()),
    provideStorage(() => getStorage()),
    provideFunctions(() => getFunctions())
  ]
};
