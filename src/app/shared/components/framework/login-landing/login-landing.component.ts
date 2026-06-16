import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { ICueSession } from '@clarus-frontend-shared/util';
import { StartUtil } from '../util/start.util';

@Component({
  selector: 'icue-login-landing',
  standalone: true,
  imports: [MatIconModule, TranslateModule],
  templateUrl: './login-landing.component.html',
  styleUrls: ['./login-landing.component.scss'],
})
export class LoginLandingComponent implements OnInit {
  busy = false;

  constructor(private icueSession: ICueSession, private router: Router, private startUtil: StartUtil) {}

  ngOnInit(): void {
    if (this.hasValidSession()) {
      this.router.navigateByUrl('/icue-client');
    }
  }

  async loginWithAzure(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.startUtil.onLoginClick('/icue-client');
    } catch {
      this.busy = false;
    }
  }

  loginWithOtp(): void {
    this.router.navigateByUrl('/user/login/otp');
  }

  private hasValidSession(): boolean {
    const token = this.icueSession.getIdToken();
    if (!token) return false;
    const expiry = this.icueSession.getExpiryDate();
    if (!expiry) return false;
    return new Date(expiry).getTime() > Date.now();
  }
}
