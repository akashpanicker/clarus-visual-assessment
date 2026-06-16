import { inject } from '@angular/core';
import { provideAppInitializer } from '@angular/core';
import { StartUtil } from '../util/start.util';
import { ICueSession } from '@clarus-frontend-shared/util';

/**
 * Pre-initialize login code SYNCHRONOUSLY before any HTTP calls
 * This is critical because HTTP interceptor needs login code in header
 */
function setLoginCodeSync(icueSession: ICueSession) {
  const hostname = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();

  let loginCode = 'default';

  if (window.location.href.includes('localhost')) {
    // Local development
    let cin = 'product';
    if (window.location.search.includes('login=bm') || window.location.origin.includes('7700')) {
      cin = 'bizmetric';
    }

    if (pathname.includes('client')) {
      loginCode = `client-dev-${cin}`;
    } else if (pathname.includes('admin')) {
      loginCode = `admin-dev-${cin}`;
    } else {
      loginCode = `app-portal-dev-${cin}`;
    }
  }
  // Path-based (SIT/PROD)
  else if (pathname.includes('sit') || pathname.includes('uat') || pathname.includes('prod')) {
    const pathSegment = pathname.split('/').filter(Boolean)[0];
    if (pathSegment) {
      loginCode = pathSegment;
    }
  }
  // Subdomain-based
  else {
    const domainParts = hostname.split('.');
    if (domainParts.length >= 3) {
      loginCode = domainParts[0];
    } else if (hostname.includes('azurecontainerapps.io')) {
      loginCode = hostname.split('.')[0];
    }
  }

  console.log('SYNC: Setting login code:', loginCode);
  icueSession.setLoginCode(loginCode);
}

/**
 * Factory function that handles authentication initialization
 * This runs BEFORE Angular routing and component initialization
 */
export function initializeAuth(startUtil: StartUtil, icueSession: ICueSession): Promise<void> {
  // STEP 1: Set login code SYNCHRONOUSLY before any HTTP calls
  setLoginCodeSync(icueSession);

  // STEP 2: Determine which app we're initializing
  // Check both pathname and hash for HashLocationStrategy support
  const pathname = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const fullPath = pathname + hash;

  let startUrl = '/icue-client';

  if (fullPath.includes('client')) {
    startUrl = '/icue-client';
  } else if (fullPath.includes('admin')) {
    startUrl = '/icue-admin';
  } else if (fullPath.includes('portal') || fullPath.includes('app-portal')) {
    startUrl = '/icue-app-portal';
  }

  console.log('AUTH_INITIALIZER: Starting with URL:', startUrl);

  // STEP 3: Initialize authentication (async)
  return startUtil.init(startUrl);
}

/**
 * Provider function to add to app.config.ts
 * Use this in providers array
 */
export function authInitializerProvider() {
  return provideAppInitializer(() => {
    const startUtil = inject(StartUtil);
    const icueSession = inject(ICueSession);

    return initializeAuth(startUtil, icueSession);
  });
}
