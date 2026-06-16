import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ICueSession, IcueSignalService } from '@clarus-frontend-shared/util';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { AzureMsalBrowserClient } from './guard/msal-browser.client';

@Injectable({ providedIn: 'root' })
export class AdminHttpInterceptor implements HttpInterceptor {
  private securityBaseUrl: string = '/icue-security-api-local';
  private adminBaseUrl: string = '/icue-admin-api-local';
  private documentBaseUrl: string = '/icue-document-api-local';
  private genaiBaseUrl: string = '/icue-genai-api-local';
  private digitalTwinBaseUrl: string = '/icue-digital-twin-api-local';

  constructor(
    private icueSession: ICueSession,
    private icueSignal: IcueSignalService,
    private msalClient: AzureMsalBrowserClient,
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const loginCode = this.icueSession.getLoginCode();
    if (!loginCode) {
      return throwError(() => new Error('Login Code is Missing'));
    }

    if (!request.url.includes('?silent')) {
      this.icueSignal.setSuccessMessage('Please Wait...');
      this.icueSignal.setErrorMessage('');
    } else {
      this.icueSignal.setSavingButtonDisable();
    }

    let updatedUrl = request.url;

    updatedUrl = request.url.replace('?silent', '');

    // Only prepend baseUrl if the request is relative.
    const pathOnly = request.url.split('?', 1)[0];
    const isAbsoluteUrl = /^https?:\/\//i.test(request.url) || pathOnly.includes('.');

    if (window.location.href.includes('sit')) {
      this.adminBaseUrl = '/icue-admin-api-sit';
      this.documentBaseUrl = '/icue-document-api-sit';
      this.securityBaseUrl = '/icue-security-api-sit';
      this.genaiBaseUrl = '/icue-genai-api-sit';
      this.digitalTwinBaseUrl = '/icue-digital-twin-api-sit';
    } else if (window.location.href.includes('uat') && (window.location.href.includes('azure') || window.location.href.includes('clarus'))) {
      this.adminBaseUrl = '/icue-admin-api-uat';
      this.documentBaseUrl = '/icue-document-api-uat';
      this.securityBaseUrl = '/icue-security-api-uat';
      this.genaiBaseUrl = '/icue-genai-api-uat';
      this.digitalTwinBaseUrl = '/icue-digital-twin-api-uat';
    } else if (this.icueSession.getIsProduction()) {
      this.adminBaseUrl = '/icue-admin-api';
      this.documentBaseUrl = '/icue-document-api';
      this.securityBaseUrl = '/icue-security-api';
      this.genaiBaseUrl = '/icue-genai-api';
      this.digitalTwinBaseUrl = '/icue-digital-twin-api';
    }

    if (!isAbsoluteUrl) {
      if (
        updatedUrl.startsWith('/user') ||
        updatedUrl.startsWith('/azure') ||
        updatedUrl.startsWith('/icue-component-master') ||
        updatedUrl.startsWith('/icue-customer') ||
        updatedUrl.startsWith('/icue-config')
      ) {
        updatedUrl = `${this.securityBaseUrl}${request.url}`;
      } else if (updatedUrl.startsWith('/documents') || updatedUrl.startsWith('/file-upload')) {
        updatedUrl = `${this.documentBaseUrl}${request.url}`;
      } else if (updatedUrl.startsWith('/icue-digital-twin')) {
   
        updatedUrl = `${this.digitalTwinBaseUrl}${request.url}`;
      } else if (updatedUrl.startsWith('/icue-genai')) {
        updatedUrl = `${this.genaiBaseUrl}${request.url}`;
      } else {
        updatedUrl = `${this.adminBaseUrl}${request.url}`;
      }
    }

    let token = 'Yml6bWV0cmljaW5kaWFwdnRsdGQ=';

    if (this.icueSession.getIdToken()) {
      token = this.icueSession.getIdToken();
    }

    const updatedRequest = request.clone({
      url: updatedUrl,
      setHeaders: {
        Authorization: `Bearer ${token}`,
        company: loginCode || '',
      },
    });

    return next.handle(updatedRequest).pipe(
      tap({
        next: (event) => {
          if (event instanceof HttpResponse && event.body) {
            this.icueSignal.setSuccessMessage('');
            this.handleSuccess(event);
            this.handleAppError(event);
            this.handleErrors(event);
            this.handleApiMessages(event);
            this.icueSignal.setSavingButtonEnable();

            if (updatedRequest && updatedRequest.responseType === 'blob') {
              const fileName = updatedRequest.body?.file_name || updatedRequest.params?.get?.('file_name');
              if (fileName) {
                this.handleFileDownload(event, fileName);
              }
            }
          }
        },
        error: (error: HttpErrorResponse) => {
          this.icueSignal.setSuccessMessage('');
          this.handleHttpError(error);
        },
      }),
      catchError((error: HttpErrorResponse) => {
        // Handle 401 Unauthorized - token might be expired
        if (error.status === 401) {
          console.warn('401 Unauthorized - attempting token refresh');
          return this.handle401Error(updatedRequest, next);
        }

        return throwError(() => error);
      }),
    );
  }

  private handle401Error(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    console.log('Handling 401 error - refreshing token...');

    // Attempt token refresh
    return new Observable((observer) => {
      this.msalClient
        .refreshTokenSilently()
        .then((success) => {
          if (success) {
            // Token refreshed successfully, retry the request
            const newToken = this.icueSession.getIdToken();
            const retryRequest = request.clone({
              setHeaders: {
                Authorization: `Bearer ${newToken}`,
              },
            });

            console.log('Token refreshed, retrying request');
            next.handle(retryRequest).subscribe({
              next: (event) => observer.next(event),
              error: (err) => observer.error(err),
              complete: () => observer.complete(),
            });
          } else {
            // Token refresh failed, redirect to login
            console.error('Token refresh failed, redirecting to login');
            this.msalClient.loginRedirect();
            observer.error(new Error('Token refresh failed'));
          }
        })
        .catch((err) => {
          console.error('Error during token refresh:', err);
          this.msalClient.loginRedirect();
          observer.error(err);
        });
    });
  }

  private handleFileDownload(event: HttpResponse<Blob>, fileName: string) {
    if (event.body && event.body.type === 'application/json') {
      event.body.text().then((text) => {
        const errorResp = JSON.parse(text);
        // handle JSON response from blob
      });
    } else if (event.body) {
      const url = window.URL.createObjectURL(event.body);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
    }
  }

  private handleSuccess(event: any) {
    if (event.body?.Success) {
      this.icueSignal.setSuccessMessage(event.body?.Success);
      // success logic
    }
  }

  private handleErrors(event: any) {
    const errors = event.body?.Errors;
    if (errors?.length) {
      errors.forEach((error: any) => {
        // handle each error
      });
    }
  }

  private handleApiMessages(event: any) {
    const messages = event.body?.ApiMessages;
    if (messages?.length) {
      messages.forEach((msg: any) => {
        // show API message
      });
    }
  }

  private handleAppError(event: any) {
    if (event.body?.Error) {
      this.icueSignal.setErrorMessage(event.body?.Error);
      // handle custom error
    }

    if (event.body?.severity === 'ERROR') {
      // handle PostgreSQL error
    }
  }

  private handleHttpError(error: HttpErrorResponse) {
    console.error('API call error:', error);
    // global error logging or alert
  }
}
