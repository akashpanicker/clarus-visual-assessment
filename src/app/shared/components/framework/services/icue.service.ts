import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class IcueService {
  USER_API = {
    USER_LOGIN: '/user/login-with-database',
    OTP_REQUEST: '/user/otp-request',
    OTP_VERIFY: '/user/otp-verify',
    OTP_RESEND: '/user/otp-resend',
  };

  MODULE_API = {
    modules_setup: '/icue-module/modules-setup',
  };

  COMPONENT_API = {
    component_search: '/icue-component/component-search',
  };

  BOOK_MARK_API = {
    bookmarks: '/icue-client/bookmarks',
    remove_bookmark: '/icue-client/remove-bookmark-:id',
  };

  TRANSLATE_API = {
    translate_list: '/icue-hierarchy/translate-list',
  };

  CONFIG_API = {
    GET_CONFIG_BY_NAME: '/icue-config/config-name',
    SAVE_CONFIG: '/icue-config/save-config-name',
  };

  constructor(private httpClient: HttpClient) {}

  getModules() {
    return this.httpClient.get(this.MODULE_API.modules_setup);
  }

  public async signIn() {
    const siginApi = this.httpClient.post('/user/signin', {});
    const apiResp: any = await firstValueFrom(siginApi);
    return apiResp;
  }

  public async userLogin(formData: FormData) {
    const userSub = this.httpClient.post(this.USER_API.USER_LOGIN, formData);
    const userResp: any = await firstValueFrom(userSub);
    return userResp;
  }

  public async requestOtp(email_id: string) {
    return firstValueFrom(this.httpClient.post<any>(this.USER_API.OTP_REQUEST, { email_id }));
  }

  public async verifyOtp(email_id: string, otp: string) {
    return firstValueFrom(this.httpClient.post<any>(this.USER_API.OTP_VERIFY, { email_id, otp }));
  }

  public async resendOtp(email_id: string) {
    return firstValueFrom(this.httpClient.post<any>(this.USER_API.OTP_RESEND, { email_id }));
  }

  public searchComponent(query: string) {
    const url = this.COMPONENT_API.component_search;
    return this.httpClient.post<any[]>(url, { searchText: query });
  }

  public saveBookmark(bookmark: any) {
    return this.httpClient.post(this.BOOK_MARK_API.bookmarks, bookmark);
  }

  public async getBookmarks() {
    return await firstValueFrom(this.httpClient.get<any>(this.BOOK_MARK_API.bookmarks));
  }

  removeBookmark(bmId: number) {
    return this.httpClient.delete<any>(this.BOOK_MARK_API.remove_bookmark.replace(':id', String(bmId)));
  }

  public async translateList(translatePayload: any) {
    const translateSub = this.httpClient.post(this.TRANSLATE_API.translate_list, translatePayload);
    const translateResp: any = await firstValueFrom(translateSub);
    return translateResp;
  }

  public async getClientLogoFileName(): Promise<string | null> {
    try {
      const params = new HttpParams().set('name', 'App');
      const config: any = await firstValueFrom(this.httpClient.get(this.CONFIG_API.GET_CONFIG_BY_NAME, { params }));
      return config?.value?.header_image || null;
    } catch {
      return null;
    }
  }

  public async saveClientLogoFileName(fileName: string): Promise<boolean> {
    try {
      const params = new HttpParams().set('name', 'App');
      const config: any = await firstValueFrom(this.httpClient.get(this.CONFIG_API.GET_CONFIG_BY_NAME, { params }));

      const updatedValue = {
        ...(config?.value || {}),
        header_image: fileName,
      };

      const savePayload = {
        name: 'App',
        id: config?.id,
        value: updatedValue,
      };

      await firstValueFrom(this.httpClient.post(this.CONFIG_API.SAVE_CONFIG, savePayload));
      return true;
    } catch (error) {
      return false;
    }
  }
}
