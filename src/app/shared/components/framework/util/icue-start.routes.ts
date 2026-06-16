import { Injectable } from '@angular/core';
import { Router, Routes } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class IcueStartRoutes {
  constructor(private router: Router) {}

  public addRoutes(appRoutes: Routes, allowedModules: any) {
    if (appRoutes && allowedModules && allowedModules.length > 0) {
      appRoutes.map((route) => {
        if (route.data && allowedModules.indexOf(route.data['app']) > -1) {
          route.data['allowedModules'] = allowedModules;
          console.log('Adding route', route.path);

          this.router.config.push(route);
        }
      });
    }
  }
}
