import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { LucideAngularModule, Search, Bookmark, ChevronDown } from 'lucide-angular';
import { LogoMarkComponent } from './shared/components/logo-mark.component';
import { LogoTextComponent } from './shared/components/logo-text.component';
import { SidebarIconComponent } from './shared/components/sidebar-icon.component';
import { BreadcrumbArrowComponent } from './shared/components/breadcrumb-arrow.component';
import { FullScreenViewerComponent } from './components/full-screen-viewer.component';
import { UploadModalComponent } from './components/upload-modal.component';
import { filter } from 'rxjs/operators';

interface Breadcrumb {
  label: string;
  tag: string;
  pillBg: string;
  pillBorder: string;
  textColor: string;
  tagColor: string;
  tagBg: string;
  isActive: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    LogoMarkComponent,
    LogoTextComponent,
    SidebarIconComponent,
    BreadcrumbArrowComponent,
    FullScreenViewerComponent,
    UploadModalComponent,
    LucideAngularModule
  ],
  templateUrl: './app.component.html'
})
export class AppComponent {
  currentScreen: 'gallery' | 'timeline' | 'comparison' | 'alerts' = 'gallery';
  selectedSubLocation: string = '';

  sidebarItems = [
    { icon: 'equipment', label: "Equipment", active: false, route: '' },
    { icon: 'risk', label: "Risk Assessment", active: false, route: '' },
    { icon: 'action', label: "Action", active: false, route: '' },
    { icon: 'document', label: "Document", active: false, route: '' },
    { icon: 'inspection', label: "Inspection", active: false, route: '' },
    { icon: 'kpi', label: "KPI", active: false, route: '' },
    { icon: 'metrics', label: "Metrics", active: false, route: '' },
    { icon: 'inventory', label: "Inventory", active: false, route: '' },
    { icon: 'subsea', label: "Subsea", active: false, route: '' },
    { icon: 'camera', label: "Visual Assessment", active: true, route: '/gallery' },
    { icon: 'alert', label: "Alert Center", active: false, route: '/alerts' },
  ];

  breadcrumbs: Breadcrumb[] = [];

  constructor(private router: Router) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects;

      if (url.includes('/alerts')) {
        this.currentScreen = 'alerts';
        this.selectedSubLocation = '';
      } else if (url.includes('/timeline/')) {
        this.currentScreen = 'timeline';
        const parts = url.split('/');
        this.selectedSubLocation = decodeURIComponent(parts[parts.length - 1]);
      } else if (url.includes('/comparison')) {
        this.currentScreen = 'comparison';
      } else {
        this.currentScreen = 'gallery';
        this.selectedSubLocation = '';
      }

      this.updateActiveSidebar();
      this.updateBreadcrumbs();
    });

    this.updateBreadcrumbs();
  }

  navigate(item: { route: string }) {
    if (item.route) {
      this.router.navigateByUrl(item.route);
    }
  }

  updateActiveSidebar() {
    const isAlerts = this.currentScreen === 'alerts';
    this.sidebarItems.forEach(item => {
      if (item.route === '/alerts') {
        item.active = isAlerts;
      } else if (item.route === '/gallery') {
        item.active = !isAlerts;
      }
    });
  }

  updateBreadcrumbs() {
    if (this.currentScreen === 'alerts') {
      this.breadcrumbs = [
        {
          label: "Alert Center",
          tag: "Module",
          pillBg: "#e6effb",
          pillBorder: "#0861D9",
          textColor: "#0861D9",
          tagColor: "#0861D9",
          tagBg: "#cce4f7",
          isActive: true,
        },
      ];
      return;
    }

    this.breadcrumbs = [
      {
        label: "Platform A",
        tag: "Asset",
        pillBg: "#ffffff",
        pillBorder: "#dfdfdf",
        textColor: "#0a2440",
        tagColor: "#6c757d",
        tagBg: "#f1f3f5",
        isActive: false,
      },
      {
        label: this.currentScreen !== "gallery" ? this.selectedSubLocation : "CA-AWP-01",
        tag: this.currentScreen !== "gallery" ? "Sub-Location" : "Component",
        pillBg: "#e6effb",
        pillBorder: "#0861D9",
        textColor: "#0861D9",
        tagColor: "#0861D9",
        tagBg: "#cce4f7",
        isActive: true,
      },
    ];
  }
}
