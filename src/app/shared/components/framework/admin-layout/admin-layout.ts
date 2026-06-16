import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, effect, Input, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ICueSession, IcueSignalService } from '@clarus-frontend-shared/util';
import { StartUtil } from '../util/start.util';
import { MatMenuModule } from '@angular/material/menu';
import { AdminLeftPanelComponent } from '../left-panel-admin/left-panel-admin';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'icue-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, MatButtonModule, MatIconModule, AdminLeftPanelComponent, MatMenuModule, MatTooltipModule],
  templateUrl: './admin-layout.html',
  styleUrls: ['./admin-layout.scss'],
})
export class IcueAdminLayoutComponent implements OnInit {
  @Input() appName: string;
  loginDisplay = false;
  clientLogoUrl = './logo/bizmetric-logo.png';
  userProfileDropdown = false;
  currentLang: string = 'en';
  successMessage: string;
  errorMessage: string;
  isLeftPanel: boolean = true;

  constructor(
    private router: Router,
    public icueSession: ICueSession,
    private icueSignalService: IcueSignalService,
    private translate: TranslateService,
    private startUtil: StartUtil,
    private cdRef: ChangeDetectorRef,
  ) {
    translate.addLangs(['en', 'pt']);
    translate.setDefaultLang(this.currentLang);
    translate.use(this.currentLang);

    effect(() => {
      this.successMessage = this.icueSignalService.getSuccessMessage();
      this.errorMessage = this.icueSignalService.getErrorMessage();
      this.cdRef.detectChanges();
    });
  }

  async ngOnInit() {}

  async onLoginClick() {
    await this.startUtil.onLoginClick('/icue-admin');
  }

  public changeI18n(language: string) {
    this.translate.use(language);
    this.currentLang = language;
  }

  get userInitials(): string {
    const first = this.icueSession?.getFirstName()?.charAt(0) || '';
    const last = this.icueSession?.getLastName()?.charAt(0) || '';
    return (first + last).toUpperCase();
  }

  onSettings() {}

  public onLogout() {
    this.startUtil.onLogout();
  }
}
