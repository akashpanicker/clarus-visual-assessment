import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ICueSession } from '@clarus-frontend-shared/util';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'icue-user-settings-popup',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatSelectModule, MatTooltipModule],
  templateUrl: './user-settings-popup.component.html',
})
export class UserSettingsPopupComponent implements OnInit {
  languages: any[] = [];
  timezones: any[] = [];
  locales: any[] = [];

  selectedLanguage: string;
  selectedTimezone: string;
  selectedLocale: string;

  constructor(
    private httpClient: HttpClient,
    private icueSession: ICueSession,
    private translate: TranslateService,
    private dialogRef: MatDialogRef<UserSettingsPopupComponent>,
  ) {
    this.selectedLanguage = this.icueSession.getDefaultLang() || 'en';
    this.selectedTimezone = this.icueSession.getTimeZone() || '';
    this.selectedLocale = this.icueSession.getLocale() || '';
  }

  async ngOnInit() {
    const resp: any = await firstValueFrom(this.httpClient.get('/user/settings-options'));
    if (resp && resp.List) {
      this.languages = resp.List.filter((o: any) => o.setting_type === 'language');
      this.timezones = resp.List.filter((o: any) => o.setting_type === 'timezone');
      this.locales = resp.List.filter((o: any) => o.setting_type === 'locale');
    }
  }

  async save() {
    const data = {
      default_language: this.selectedLanguage,
      time_zone: this.selectedTimezone,
      locale: this.selectedLocale,
    };
    await firstValueFrom(this.httpClient.post('/user/update-settings', { Data: data }));

    // Apply changes to session
    this.icueSession.setDefaultLang(this.selectedLanguage);
    this.icueSession.setTimeZone(this.selectedTimezone);
    this.icueSession.setLocale(this.selectedLocale);
    this.translate.use(this.selectedLanguage);

    this.dialogRef.close({ saved: true });
  }

  close() {
    this.dialogRef.close();
  }
}
