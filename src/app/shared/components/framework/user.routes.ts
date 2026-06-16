import { Route } from '@angular/router';
import { LoginLandingComponent } from './login-landing/login-landing.component';
import { OtpLoginComponent } from './otp-login/otp-login.component';

export const USER_ROUTES: Route[] = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    data: { app: 'client_product_user' },
    component: LoginLandingComponent,
  },
  {
    path: 'login/otp',
    data: { app: 'client_product_user' },
    component: OtpLoginComponent,
  },
];
