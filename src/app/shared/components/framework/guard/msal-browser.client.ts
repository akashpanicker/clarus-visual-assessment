import { Injectable } from '@angular/core';
import {
  AccountInfo,
  AuthenticationResult,
  Configuration,
  EventType,
  InteractionRequiredAuthError,
  PublicClientApplication,
  RedirectRequest,
  SilentRequest,
} from '@azure/msal-browser';
import { ICueSession } from '@clarus-frontend-shared/util';

const MSAL_CONSTANTS: any = {
  CLIENT_ID: null,
  AUTHORITY: null,
  BASE_PATH: null,
  REDIRECT_URI: null,
  SCOPES: ['user.read', 'openid', 'profile', 'offline_access'],
};

@Injectable({ providedIn: 'root' })
export class AzureMsalBrowserClient {
  private msalInstance: PublicClientApplication;
  private tokenRefreshInterval: any;
  private isInitialized = false;
  private isRefreshing = false;

  constructor(private icueSession: ICueSession) {}

  private async getConfig(): Promise<PublicClientApplication> {
    if (this.msalInstance && this.isInitialized) {
      return this.msalInstance;
    }

    MSAL_CONSTANTS.REDIRECT_URI = window.location.origin + MSAL_CONSTANTS.BASE_PATH;

    const isIE = window.navigator.userAgent.indexOf('MSIE ') > -1 || window.navigator.userAgent.indexOf('Trident/') > -1;

    const config: Configuration = {
      auth: {
        clientId: MSAL_CONSTANTS.CLIENT_ID,
        redirectUri: MSAL_CONSTANTS.REDIRECT_URI,
        authority: MSAL_CONSTANTS.AUTHORITY,
        navigateToLoginRequestUrl: false,
        postLogoutRedirectUri: MSAL_CONSTANTS.REDIRECT_URI,
      },
      cache: {
        cacheLocation: 'localStorage',
        storeAuthStateInCookie: isIE,
      },
      system: {
        loggerOptions: {
          loggerCallback: (level: any, message: any, containsPii: any) => {
            if (containsPii) return;
            // Only log errors in production
            if (level === 3 || level === 4) {
              console.log(message);
            }
          },
        },
      },
    };

    if (!this.msalInstance) {
      this.msalInstance = new PublicClientApplication(config);

      this.msalInstance.addEventCallback((message: any) => {
        if (message.eventType === EventType.LOGIN_SUCCESS) {
          const payload = message.payload as AuthenticationResult;
          this.msalInstance.setActiveAccount(payload.account);
          this.setAccountInfo(payload.account);
        }

        if (message.eventType === EventType.ACQUIRE_TOKEN_SUCCESS) {
          const payload = message.payload as AuthenticationResult;
          this.setAccountInfo(payload.account);
        }

        if (message.eventType === EventType.LOGIN_FAILURE) {
          console.error('Login failed:', message.error);
        }

        if (message.eventType === EventType.ACQUIRE_TOKEN_FAILURE) {
          console.error('Token acquisition failed:', message.error);
        }
      });
    }

    return this.msalInstance;
  }

  private setAccountInfo(account: AccountInfo | null) {
    if (!account) {
      this.icueSession.setIdToken(null);
      return;
    }

    this.icueSession.setIdToken(account.idToken || '');
    this.icueSession.setEmailId(account.username);

    if (account.idTokenClaims) {
      const claims: any = account.idTokenClaims;

      // Extract user info from claims
      const firstName = claims.given_name || claims.name?.split(' ')[0] || '';
      const lastName = claims.family_name || claims.name?.split(' ').slice(1).join(' ') || '';

      this.icueSession.setFirstName(firstName);
      this.icueSession.setLastName(lastName);

      const expireDate = new Date(0);
      expireDate.setUTCSeconds(Number(claims.exp));
      this.icueSession.setExpiryDate(expireDate);
    } else {
      console.warn('No idTokenClaims available');
    }
  }

  async init(clientId: string, authority: string, basePath: string): Promise<boolean> {
    if (!clientId || !authority) {
      console.error('Missing clientId or authority');
      return false;
    }

    MSAL_CONSTANTS.CLIENT_ID = clientId;
    MSAL_CONSTANTS.AUTHORITY = authority;
    MSAL_CONSTANTS.BASE_PATH = basePath;

    const msalInstance = await this.getConfig();

    if (!this.isInitialized) {
      await msalInstance.initialize();
      this.isInitialized = true;
    }

    try {
      // Handle redirect response first
      const redirectResponse = await msalInstance.handleRedirectPromise();

      if (redirectResponse) {
        // User just completed login redirect
        console.log('Login redirect successful');
        msalInstance.setActiveAccount(redirectResponse.account);
        this.setAccountInfo(redirectResponse.account);
        this.startAutomaticTokenRefresh();
        return true;
      }

      // Check for existing session
      const accounts = msalInstance.getAllAccounts();

      if (accounts && accounts.length > 0) {
        console.log('Existing session found');
        msalInstance.setActiveAccount(accounts[0]);
        this.setAccountInfo(accounts[0]);

        // Check if token is expired or expiring soon
        const expireDate = this.icueSession.getExpiryDate();
        if (expireDate) {
          const now = new Date();
          const minutesRemaining = (expireDate.getTime() - now.getTime()) / (1000 * 60);

          if (minutesRemaining < 5) {
            const refreshed = await this.refreshTokenSilently();
            if (!refreshed) {
              // Silent refresh failed, need to login again
              console.warn('Token refresh failed, need to re-login');
              return false;
            }
          }
        }

        this.startAutomaticTokenRefresh();
        return true;
      }

      // No session found - need to login
      console.log('No active session, login required');
      return false;
    } catch (error) {
      console.error('Init error:', error);
      return false;
    }
  }

  async loginRedirect(): Promise<void> {
    const msalInstance = await this.getConfig();

    const redirectRequest: RedirectRequest = {
      scopes: MSAL_CONSTANTS.SCOPES,
      redirectUri: MSAL_CONSTANTS.REDIRECT_URI,
    };

    try {
      console.log('Starting login redirect...');
      await msalInstance.loginRedirect(redirectRequest);
    } catch (error) {
      console.error('Login redirect failed:', error);
      throw error;
    }
  }

  private startAutomaticTokenRefresh() {
    if (this.tokenRefreshInterval) {
      clearInterval(this.tokenRefreshInterval);
    }

    // Refresh every 50 minutes (before 1-hour expiry)
    this.tokenRefreshInterval = setInterval(
      async () => {
        await this.refreshTokenSilently();
      },
      50 * 60 * 1000,
    );

    // Refresh when user returns after sleep/idle
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        // Page became visible - check token validity
        const expireDate = this.icueSession.getExpiryDate();
        if (expireDate) {
          const now = new Date();
          const minutesRemaining = (expireDate.getTime() - now.getTime()) / (1000 * 60);

          // If token expired or expiring soon, refresh immediately
          if (minutesRemaining < 10) {
            await this.refreshTokenSilently();
          }
        }
      }
    };

    // Also refresh on app focus (when user returns to tab)
    const handleFocus = async () => {
      const expireDate = this.icueSession.getExpiryDate();
      if (expireDate) {
        const now = new Date();
        const minutesRemaining = (expireDate.getTime() - now.getTime()) / (1000 * 60);

        if (minutesRemaining < 10) {
          await this.refreshTokenSilently();
        }
      }
    };

    // Listen for visibility changes (laptop sleep/wake)
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    // Store listeners for cleanup
    (this as any)._visibilityListener = handleVisibilityChange;
    (this as any)._focusListener = handleFocus;
  }

  public async refreshTokenSilently(): Promise<boolean> {
    // Prevent concurrent refresh attempts
    if (this.isRefreshing) {
      console.log('Token refresh already in progress, skipping...');
      return true;
    }

    this.isRefreshing = true;

    try {
      const msalInstance = await this.getConfig();
      const account = msalInstance.getActiveAccount();

      if (!account) {
        console.warn('No active account for token refresh');
        this.isRefreshing = false;
        return false;
      }

      const silentRequest: SilentRequest = {
        scopes: MSAL_CONSTANTS.SCOPES,
        account: account,
        forceRefresh: true,
      };

      const response = await msalInstance.acquireTokenSilent(silentRequest);

      if (response) {
        msalInstance.setActiveAccount(response.account);
        this.setAccountInfo(response.account);
        console.log('Token refreshed successfully');
        this.isRefreshing = false;
        return true;
      }

      this.isRefreshing = false;
      return false;
    } catch (error) {
      this.isRefreshing = false;

      if (error instanceof InteractionRequiredAuthError) {
        console.error('Token expired, interaction required - redirecting to login');
        // Clear expired session

        this.clearSession();

        // Redirect to login
        await this.loginRedirect();
        return false;
      }

      console.error('Token refresh error:', error);
      return false;
    }
  }

  public async logout() {
    // Cleanup listeners
    if ((this as any)._visibilityListener) {
      document.removeEventListener('visibilitychange', (this as any)._visibilityListener);
    }
    if ((this as any)._focusListener) {
      window.removeEventListener('focus', (this as any)._focusListener);
    }

    if (this.tokenRefreshInterval) {
      clearInterval(this.tokenRefreshInterval);
    }

    this.clearSession();

    const msalInstance = await this.getConfig();

    await msalInstance.logoutRedirect({
      postLogoutRedirectUri: MSAL_CONSTANTS.REDIRECT_URI,
    });
  }

  clearSession() {
    this.icueSession.setIdToken(null);
    this.icueSession.setEmailId(null);
    this.icueSession.setFirstName(null);
    this.icueSession.setLastName(null);
    this.icueSession.setExpiryDate(null);
    this.icueSession.setTimeZone(null);
    this.icueSession.setLocale(null);
  }

  /** Clear MSAL localStorage cache + in-memory session without triggering Azure AD redirect */
  clearMsalCache() {
    // Stop token refresh timers
    if (this.tokenRefreshInterval) {
      clearInterval(this.tokenRefreshInterval);
    }
    if ((this as any)._visibilityListener) {
      document.removeEventListener('visibilitychange', (this as any)._visibilityListener);
    }
    if ((this as any)._focusListener) {
      window.removeEventListener('focus', (this as any)._focusListener);
    }

    this.clearSession();

    // Remove all MSAL-related keys from localStorage
    const msalKeys = Object.keys(localStorage).filter(
      (key) => key.startsWith('msal.') || key.includes('login.windows.net') || key.includes('login.microsoftonline')
    );
    msalKeys.forEach((key) => localStorage.removeItem(key));

    this.isInitialized = false;
    this.msalInstance = null;
  }
}
