import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ICueSession, MODULE_TO_CLIENT_SCREEN } from '@clarus-frontend-shared/util';
import { firstValueFrom } from 'rxjs';
import { AzureMsalBrowserClient } from '../guard/msal-browser.client';
import { IcueService } from '../services/icue.service';
import { FileUtil } from '@clarus-frontend-package/file-upload';
import { FILE_PATH_CONSTANTS, ModuleModel } from '@clarus-shared/icue-model';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class StartUtil {
  pathName: string;
  private msalClient: AzureMsalBrowserClient;

  constructor(
    private httpClient: HttpClient,
    private icueSession: ICueSession,
    private icueService: IcueService,
    private router: Router,
    private fileUtil: FileUtil,
    private translate: TranslateService,
  ) {
    this.msalClient = new AzureMsalBrowserClient(this.icueSession);
  }

  setTimezone() {
    let timezone = '';
    const d = new Date();
    const _timezone = d.toString().substring(35, d.toString().length - 1);

    if (_timezone) {
      const tzList = _timezone.split(' ');
      if (tzList && tzList.length > 0) {
        tzList.map((tz) => {
          if (tz && tz.length > 0) {
            timezone += tz[0];
          }
        });
      }
    }
    return timezone;
  }

  /**
   * Determines the login code based on URL structure
   * MUST be called before MSAL initialization
   */
  private determineLoginCode(startUrl: string): string {
    const hostName = window.location.hostname.toLowerCase();
    const pathName = window.location.pathname.toLowerCase();

    // --- 1. Local Development ---
    if (window.location.href.includes('localhost') && !window.location.href.includes('azure')) {
      const baseApp = startUrl.includes('client') ? 'client' : startUrl.includes('admin') ? 'admin' : 'app-portal';
      let cin = 'product';

      if (window.location.search.includes('login=bm') || window.location.origin.includes('7700')) {
        cin = 'bizmetric';
      }

      return `${baseApp}-dev-${cin}`;
    }

    // --- 2. Path-based environment (SIT style) ---
    // Example: https://fcm-uat.bizmetric.com/admin-sit-clarus
    const pathSegment = pathName.split('/').filter(Boolean)[0];
    if (pathSegment && /(sit|uat|prod)/.test(pathSegment) && pathSegment.includes('-')) {
      console.log('Login code from path (path-based):', pathSegment);
      return pathSegment;
    }

    // --- 3. Subdomain-based environment (UAT / PROD Style) ---
    // Example: https://2h-admin-uat.clarusintegrity.com -> 2h-admin-uat
    // Example: https://2h-uat.clarusintegrity.com/admin -> 2h-admin-uat
    // Example: https://2h-uat.clarusintegrity.com/ -> 2h-client-uat
    const domainParts = hostName.split('.'); // 3 parts: [2h-uat, clarusintegrity, com]

    if (domainParts.length >= 3) {
      const subdomain = domainParts[0];
      // Check if subdomain contains environment indicator & retainning legacy
      if ((/(sit|uat|prod)/.test(subdomain) && subdomain.includes('-client-')) || subdomain.includes('-admin-')) {
        console.log('Login code from subdomain (subdomain-based):', subdomain);
        return subdomain;
      } else {
        const isAdmin = pathName.startsWith('/admin');
        const isUAT = subdomain.endsWith('-uat');

        const tenant = isUAT ? subdomain.replace('-uat', '') : subdomain;

        if (isUAT) {
          console.log('Login code from subdomain (subdomain-based):', `${isAdmin ? 'admin' : 'client'}-uat-${tenant}`);
          return `${isAdmin ? 'admin' : 'client'}-uat-${tenant}`;
        }

        // PROD Environment
        console.log('Login code from subdomain (subdomain-based):', `${isAdmin ? 'admin' : 'client'}-${tenant}`);
        this.icueSession.setIsProduction(true);
        return `${isAdmin ? 'admin' : 'client'}-${tenant}`;
      }
    }

    // --- 4. Azure container-style hostnames ---
    // Example: icue-portal-web-app-uat.greenhill-3e465013.eastus.azurecontainerapps.io
    if (hostName.includes('azurecontainerapps.io')) {
      const parts = hostName.split('.');
      if (parts.length > 0) {
        const sub = parts[0];
        console.log('Login code from azure container subdomain:', sub);
        return sub;
      }
    }

    console.warn('Could not determine login code, using default');
    return 'default';
  }

  /**
   * Determines if this is a path-based deployment
   * Path-based: URL path contains the environment (e.g., /admin-sit-clarus)
   * Subdomain-based: Environment is in subdomain, app runs at root
   */
  private isPathBasedDeployment(loginCode: string): boolean {
    const pathName = window.location.pathname.toLowerCase();
    const hostName = window.location.hostname.toLowerCase();

    // If we're on localhost, check if localhost uses path-based routing
    if (hostName.includes('localhost')) {
      return false; // Localhost typically doesn't use path-based
    }

    // If the loginCode appears in the pathname AND hostname doesn't contain it
    // then it's path-based (e.g., fcm-uat.bizmetric.com/admin-sit-clarus)
    const pathContainsCode = pathName.includes(loginCode.toLowerCase());
    const hostnameContainsCode = hostName.includes(loginCode.toLowerCase());

    return pathContainsCode && !hostnameContainsCode;
  }

  /**
   * Constructs the correct base path for MSAL redirect URI
   * For subdomain-based: redirect URI = /{loginCode} but app runs at root
   * For path-based: redirect URI = /{loginCode} and app also runs there
   */
  private getBasePath(startUrl: string, loginCode: string): string {
    const hostName = window.location.hostname.toLowerCase();

    // --- 1. Local Development ---
    if (window.location.href.includes('localhost')) {
      return startUrl.startsWith('/') ? startUrl : '/' + startUrl;
    }

    // --- 2. Path-based environments (e.g., fcm-uat.bizmetric.com/admin-sit-clarus) ---
    // Redirect URI includes the path, app also runs there
    if (this.isPathBasedDeployment(loginCode)) {
      console.log('Base path (path-based):', '/' + loginCode);
      return '/' + loginCode;
    }

    // --- 3. Subdomain-based environments (e.g., 2h-admin-uat.clarusintegrity.com) ---
    // Redirect URI uses the subdomain name as path
    // Even though app is accessed at root, Azure redirect needs the path
    if (hostName.split('.').length >= 3 || hostName.includes('azurecontainerapps.io')) {
      console.log('Base path (subdomain-based with path redirect):', '/' + loginCode);
      return '/' + loginCode;
    }

    // --- 4. Default fallback ---
    console.warn('Unknown environment, fallback to startUrl');
    return startUrl.startsWith('/') ? startUrl : '/' + startUrl;
  }

  /**
   * Gets the app route after login (where to navigate internally)
   * This is different from redirect URI base path for subdomain deployments
   */
  private getAppRoute(startUrl: string, loginCode: string): string {
    // For path-based: navigate to the base path (same as redirect)
    if (this.isPathBasedDeployment(loginCode)) {
      return '/' + loginCode;
    }

    // For subdomain-based: navigate to the app-specific route (e.g., /icue-client)
    // NOT to the redirect path (which was /2h-admin-uat)
    return startUrl.startsWith('/') ? startUrl : '/' + startUrl;
  }

  async init(startUrl: string) {
    // LOCAL AUTH BYPASS
    if (this.isLocalBypassAuth()) {
      console.warn('LOCAL AUTH BYPASS ENABLED');

      // Fake login code
      this.icueSession.setLoginCode('client-dev-product');

      // Mock user session
      this.icueSession.setIdToken('LOCAL_DEV_TOKEN');
      this.icueSession.setEmailId('support@bizmetric.com');
      this.icueSession.setFirstName('Support');
      this.icueSession.setLastName('Support');

      // Navigate directly
      this.router.navigateByUrl(startUrl);
      return;
    }

    // Prevent double initialization
    if (this.icueSession.getIdToken()) {
      console.log('Already authenticated, skipping init');
      return;
    }

    console.log('=== App Initialization Started ===');
    console.log('Start URL:', startUrl);

    // With HashLocationStrategy, the route is in window.location.hash (e.g., #/icue-admin/modules)
    // Store the hash route so we can restore it after authentication
    const hashRoute = window.location.hash ? window.location.hash.substring(1) : ''; // Remove leading #

    // Persist a real route across the MSAL redirect (Azure AD overwrites the fragment with #id_token=...)
    if (hashRoute.startsWith('/') && !this.looksLikeMsalFragment(hashRoute)) {
      sessionStorage.setItem('icue.postLoginRoute', hashRoute);
    }

    this.pathName = hashRoute || window.location.pathname + window.location.search;

    // CRITICAL: Determine login code BEFORE any MSAL operations
    const loginCode = this.determineLoginCode(startUrl);
    this.icueSession.setLoginCode(loginCode);
    console.log('Login code set to:', loginCode);

    // Initialize Azure authentication
    await this.initializeAuth(startUrl, loginCode);
  }

  private async initializeAuth(startUrl: string, loginCode: string): Promise<void> {
    try {
      console.log('=== Fetching Azure Config ===');

      // Get Azure config from backend
      const httpSub = this.httpClient.get('/azure/azure-info');
      const apiResp: any = await firstValueFrom(httpSub);

      const isDatabaseAuth = apiResp?.is_database_auth;
      // if (isDatabaseAuth) {
      //   this.router.navigateByUrl('/user/login');
      //   return;
      // }

      const configStr = apiResp?.client_config;
      if (!configStr) {
        console.error('Missing client_config in response');
        return;
      }

      const authInfo = JSON.parse(atob(configStr));
      const clientId = authInfo.clientId;

      if (!clientId) {
        console.error('Invalid Azure auth config');
        return;
      }

      // Construct the correct base path for redirect URI
      const basePath = this.getBasePath(startUrl, loginCode);
      console.log('Full redirect URI:', window.location.origin + basePath);

      // Initialize MSAL with correct base path
      const hasSession = await this.msalClient.init(clientId, authInfo.authority, basePath);

      if (hasSession && this.icueSession.getIdToken()) {
        // User is logged in - proceed to backend sign in
        console.log('Session found, proceeding to sign in...');
        await this.signIn(startUrl);
        console.log('Sign in completed.');
      } else {
        // No session - check if we're on the redirect path
        const currentPath = window.location.pathname.toLowerCase();
        const redirectPath = basePath.toLowerCase();

        if (currentPath === redirectPath || currentPath === redirectPath + '/') {
          // We're on the redirect path after Azure redirect, but no session yet
          // This might be a timing issue, wait a moment and try again
          console.log('On redirect path but no session, retrying...');
          await new Promise((resolve) => setTimeout(resolve, 500));

          const retrySession = await this.msalClient.init(clientId, authInfo.authority, basePath);
          if (retrySession && this.icueSession.getIdToken()) {
            await this.signIn(startUrl);
            return;
          }
        }

        // No session — for the client app, show the OTP/Azure chooser instead
        // of going straight to Azure. Admin app has no OTP option, so it still
        // goes directly to Azure.
        const fullPath = (window.location.pathname + window.location.hash).toLowerCase();
        const onLoginChooser = fullPath.includes('/user/login');

        if (onLoginChooser) {
          console.log('Already on login chooser; not triggering Azure redirect.');
          return;
        }

        const isClientApp = (startUrl || '').toLowerCase().includes('icue-client');
        if (isClientApp) {
          console.log('No session — navigating to login chooser');
          this.router.navigateByUrl('/user/login');
          return;
        }

        console.log('No session found, triggering login redirect');
        await this.msalClient.loginRedirect();
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      throw error;
    }
  }

  async onLoginClick(startUrl: string) {
    try {
      const loginCode = this.determineLoginCode(startUrl);
      this.icueSession.setLoginCode(loginCode);

      const httpSub = this.httpClient.get('/azure/azure-info');
      const apiResp: any = await firstValueFrom(httpSub);

      const configStr = apiResp?.client_config;
      if (!configStr) {
        console.error('Missing client_config');
        return;
      }

      const authInfo = JSON.parse(atob(configStr));
      const clientId = authInfo.clientId;

      if (!clientId) {
        console.error('Invalid Azure config');
        return;
      }

      const basePath = this.getBasePath(startUrl, loginCode);

      const hasSession = await this.msalClient.init(clientId, authInfo.authority, basePath);

      if (hasSession && this.icueSession.getIdToken()) {
        await this.signIn(startUrl);
      } else {
        await this.msalClient.loginRedirect();
      }
    } catch (error) {
      console.error('Login click error:', error);
    }
  }

  async signIn(startUrl: string) {
    try {
      if (this.isLocalBypassAuth()) {
        console.warn('Skipping backend sign-in (LOCAL)');
        this.router.navigateByUrl(startUrl);
        return;
      }

      console.log('=== Backend Sign In Started ===');
      const resp = await this.icueService.signIn();

      if (!resp || resp.Error) {
        const errorMsg = resp?.Error || 'Sign-in failed. Please contact your administrator.';
        console.error('Backend sign-in failed:', errorMsg);

        // Clear MSAL cache locally (no Azure redirect) to prevent auto-login loop on refresh
        this.msalClient.clearMsalCache();

        // Store in icueSession (persistent — not cleared by HTTP interceptor)
        this.icueSession.setAuthError(errorMsg);
        return;
      }

      console.log('Backend sign-in successful');

      if (resp['User']) {
        this.icueSession.setEmailId(resp['User']['email_id']);
        this.icueSession.setFirstName(resp['User']['first_name']);
        this.icueSession.setLastName(resp['User']['last_name']);
        this.icueSession.setVersion(resp['AppVersion']);
        this.icueSession.setTimeZone(resp['User']['time_zone']);
        this.icueSession.setLocale(resp['User']['locale']);

        const defaultLang = resp['User']['default_language'] || 'en';
        this.icueSession.setDefaultLang(defaultLang);
        this.translate.use(defaultLang);
      }

      // Store screen permissions from sign-in response
      if (resp['ScreenPermissions']) {
        this.icueSession.setScreenPermissions(resp['ScreenPermissions']);
      }

      if (startUrl && startUrl.includes('client')) {
        const mainModules: ModuleModel[] = resp['MainModules'];

        for (const module of mainModules) {
          if (module.icon_path) {
            const fileResp = await this.fileUtil.displayFile(module.icon_path, FILE_PATH_CONSTANTS.MODULES_ICON);
            if (fileResp && !fileResp.Error) {
              module.module_icon = fileResp;
            }
          }
        }

        // Filter modules by screen permissions before storing
        const screenPerms = resp['ScreenPermissions'] || [];
        const filteredModules = mainModules.filter((m: any) => {
          const codes = MODULE_TO_CLIENT_SCREEN[m.module];
          if (!codes) return true;
          const codeArray = Array.isArray(codes) ? codes : [codes];
          return codeArray.some((code) => {
            const perm =
              screenPerms.find((p: any) => p.screen_code === code && p.application === 'Client') ||
              screenPerms.find((p: any) => p.screen_code === code);
            return perm ? perm.is_active !== false : false;
          });
        });
        this.icueSession.setModules(filteredModules);
      }

      const loginCode = this.icueSession.getLoginCode();

      // Get the correct app route
      const appRoute = this.getAppRoute(startUrl, loginCode);

      // Prefer a route that survived an MSAL redirect (e.g. a pasted document URL)
      const savedRoute = sessionStorage.getItem('icue.postLoginRoute');
      if (savedRoute && savedRoute !== '/' && savedRoute.includes('/')) {
        console.log('Restoring saved post-login route:', savedRoute);
        sessionStorage.removeItem('icue.postLoginRoute');
        this.router.navigateByUrl(savedRoute);
      } else if (this.pathName && this.pathName !== '/' && this.pathName.includes('/')) {
        // Restore the original route (works for both localhost and production with HashLocationStrategy)
        console.log('Restoring - Original Route: ', this.pathName);
        this.router.navigateByUrl(this.pathName);
      } else if (!window.location.href.includes('localhost')) {
        // Production/UAT with no stored path: navigate to app route
        this.router.navigateByUrl(appRoute);
      } else {
        // Localhost with no stored path: use startUrl
        this.router.navigateByUrl(startUrl);
      }
    } catch (error) {
      console.error('Sign-in error:', error);

      this.msalClient.clearMsalCache();
      this.icueSession.setAuthError('An unexpected error occurred during sign-in. Please try again.');
    }
  }

  private isLocalBypassAuth(): boolean {
    return window.location.hostname.includes('localhost') && window.location.search.includes('skipAuth=false');
  }

  private looksLikeMsalFragment(hash: string): boolean {
    return /(^|&|\/)(id_token=|access_token=|code=|error=|state=|session_state=)/.test(hash);
  }

  public onLogout() {
    this.msalClient.logout();
  }
}
