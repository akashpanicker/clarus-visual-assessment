import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslateModule } from '@ngx-translate/core';
import { ICueSession } from '@clarus-frontend-shared/util';
import { IcueService } from '../services/icue.service';

const RESEND_COOLDOWN_SECONDS = 30;

@Component({
  selector: 'icue-otp-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    TranslateModule,
  ],
  templateUrl: './otp-login.component.html',
  styleUrls: ['./otp-login.component.scss'],
})
export class OtpLoginComponent implements OnDestroy {
  step: 'email' | 'code' = 'email';
  emailForm: FormGroup;
  otpForm: FormGroup;
  submittedEmail = '';
  isSubmitting = false;
  errorMessage = '';
  infoMessage = '';
  resendCountdown = 0;
  private resendTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private fb: FormBuilder,
    private icueService: IcueService,
    private icueSession: ICueSession,
    private router: Router,
  ) {
    this.emailForm = this.fb.group({
      email_id: ['', [Validators.required, Validators.email]],
    });
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });
  }

  ngOnDestroy(): void {
    this.clearResendTimer();
  }

  async submitEmail(): Promise<void> {
    if (this.emailForm.invalid || this.isSubmitting) return;
    this.errorMessage = '';
    this.isSubmitting = true;

    const email = this.emailForm.value.email_id.trim().toLowerCase();
    try {
      const resp: any = await this.icueService.requestOtp(email);
      if (resp?.Error) {
        this.errorMessage = resp.Error;
        return;
      }
      this.submittedEmail = email;
      this.step = 'code';
      this.infoMessage = `If an account exists for ${email}, a 6-digit code has been sent. It expires in 10 minutes.`;
      this.startResendCountdown();
    } catch {
      this.errorMessage = 'Something went wrong. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  async submitOtp(): Promise<void> {
    if (this.otpForm.invalid || this.isSubmitting) return;
    this.errorMessage = '';
    this.isSubmitting = true;

    const otp = this.otpForm.value.otp;
    try {
      const resp: any = await this.icueService.verifyOtp(this.submittedEmail, otp);
      if (resp?.Error) {
        this.errorMessage = resp.Error;
        return;
      }
      if (!resp?.token) {
        this.errorMessage = 'Unexpected response from server.';
        return;
      }
      this.applySession(resp);
      this.router.navigateByUrl('/icue-client');
    } catch {
      this.errorMessage = 'Verification failed. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  async resend(): Promise<void> {
    if (this.resendCountdown > 0 || !this.submittedEmail) return;
    this.errorMessage = '';
    try {
      const resp: any = await this.icueService.resendOtp(this.submittedEmail);
      if (resp?.Error) {
        this.errorMessage = resp.Error;
        return;
      }
      this.infoMessage = `A new code was sent to ${this.submittedEmail}.`;
      this.startResendCountdown();
    } catch {
      this.errorMessage = 'Could not resend code. Please try again.';
    }
  }

  backToEmail(): void {
    this.step = 'email';
    this.errorMessage = '';
    this.infoMessage = '';
    this.otpForm.reset();
    this.clearResendTimer();
  }

  private applySession(resp: any): void {
    this.icueSession.setIdToken(resp.token);
    this.icueSession.setEmailId(resp.emailId);
    this.icueSession.setFirstName(resp.firstName);
    this.icueSession.setLastName(resp.lastName);
    if (resp.time_zone) this.icueSession.setTimeZone(resp.time_zone);
    if (resp.locale) this.icueSession.setLocale(resp.locale);
    this.icueSession.setExpiryDate(new Date(resp.expiresAt));
  }

  private startResendCountdown(): void {
    this.clearResendTimer();
    this.resendCountdown = RESEND_COOLDOWN_SECONDS;
    this.resendTimer = setInterval(() => {
      this.resendCountdown--;
      if (this.resendCountdown <= 0) {
        this.clearResendTimer();
      }
    }, 1000);
  }

  private clearResendTimer(): void {
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
      this.resendTimer = null;
    }
    this.resendCountdown = 0;
  }
}
