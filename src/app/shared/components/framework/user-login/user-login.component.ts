import { Component } from '@angular/core';

import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { TranslateModule } from '@ngx-translate/core';
import { ICueSession } from '@clarus-frontend-shared/util';
import { Router } from '@angular/router';
import { IcueService } from '../services/icue.service';

@Component({
  selector: 'icue-user-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatInputModule, MatFormFieldModule, MatCardModule, MatButtonModule, TranslateModule],
  templateUrl: './user-login.component.html',
  styleUrls: ['./user-login.component.scss'],
})
export class UserLoginComponent {
  loginForm: FormGroup;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private icueService: IcueService,
    private icueSession: ICueSession,
    private router: Router,
  ) {
    this.loginForm = this.fb.group({
      email_id: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  async onSubmit() {
    if (this.loginForm.invalid) return;

    this.isSubmitting = true;

    const response = await this.icueService.userLogin(this.loginForm.value);
    if (response) {
      this.isSubmitting = false;
      this.setLoginDetails(response);
    }
  }

  setLoginDetails(response) {
    if (response?.token) {
      this.icueSession.setIdToken(response.token);
      this.icueSession.setEmailId(response.emailId);
      this.icueSession.setFirstName(response.firstName);
      this.icueSession.setLastName(response.lastName);

      this.icueSession.setTimeZone(response.time_zone);
      this.icueSession.setLocale(response.locale);

      this.icueSession.setExpiryDate(new Date(response.expiresAt));
      this.router.navigateByUrl('/icue-client');
    }
  }
}
