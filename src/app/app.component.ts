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
import { AlertService } from './services/alert.service';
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
  userName = 'Akash Panicker';
  userInitials = 'AP';
  currentScreen: 'gallery' | 'timeline' | 'comparison' | 'alerts' | 'action' | 'action-detail' | 'metrics' = 'gallery';
  selectedSubLocation: string = '';

  sidebarItems = [
    { icon: 'equipment', label: "Equipment", active: false, route: '' },
    { icon: 'risk', label: "Risk Assessment", active: false, route: '' },
    { icon: 'action', label: "Action", active: false, route: '/action' },
    { icon: 'document', label: "Document", active: false, route: '' },
    { icon: 'inspection', label: "Inspection", active: false, route: '' },
    { icon: 'kpi', label: "KPI", active: false, route: '' },
    { icon: 'metrics', label: "Metrics", active: false, route: '/metrics' },
    { icon: 'inventory', label: "Inventory", active: false, route: '' },
    { icon: 'subsea', label: "Subsea", active: false, route: '' },
    { icon: 'camera', label: "Visual Assessment", active: true, route: '/gallery' },
    { icon: 'alert-config', label: "Alert Center", active: false, route: '/alerts' },
  ];

  breadcrumbs: Breadcrumb[] = [];

  constructor(private router: Router, private alertService: AlertService) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects;

      if (url.includes('/alerts')) {
        this.currentScreen = 'alerts';
        this.selectedSubLocation = '';
      } else if (url.includes('/metrics')) {
        this.currentScreen = 'metrics';
        this.selectedSubLocation = '';
      } else if (url.includes('/action-detail')) {
        this.currentScreen = 'action-detail';
        this.selectedSubLocation = '';
      } else if (url.includes('/action')) {
        this.currentScreen = 'action';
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

  /** Unread alert count for the top-bar notification bell badge. */
  get unreadAlertCount(): number {
    return this.alertService.unreadCount;
  }

  openAlerts() {
    this.router.navigateByUrl('/alerts');
  }

  updateActiveSidebar() {
    this.sidebarItems.forEach(item => {
      if (item.route === '/alerts') {
        item.active = this.currentScreen === 'alerts';
      } else if (item.route === '/metrics') {
        item.active = this.currentScreen === 'metrics';
      } else if (item.route === '/action') {
        item.active = this.currentScreen === 'action' || this.currentScreen === 'action-detail';
      } else if (item.route === '/gallery') {
        item.active = this.currentScreen === 'gallery' || this.currentScreen === 'timeline' || this.currentScreen === 'comparison';
      } else {
        item.active = false;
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

    if (this.currentScreen === 'action' || this.currentScreen === 'action-detail' || this.currentScreen === 'metrics') {
      this.breadcrumbs = [
        {
          label: "Gulf of Mexico",
          tag: "Region",
          pillBg: "#ffffff",
          pillBorder: "#dfdfdf",
          textColor: "#0861D9",
          tagColor: "#6c757d",
          tagBg: "#f1f3f5",
          isActive: false,
        },
        {
          label: "Lamina",
          tag: "Hub",
          pillBg: "#ffffff",
          pillBorder: "#dfdfdf",
          textColor: "#0861D9",
          tagColor: "#6c757d",
          tagBg: "#f1f3f5",
          isActive: false,
        },
        {
          label: "Lamina Topsides",
          tag: "Loop",
          pillBg: "#ffffff",
          pillBorder: "#dfdfdf",
          textColor: "#0861D9",
          tagColor: "#6c757d",
          tagBg: "#f1f3f5",
          isActive: false,
        },
        {
          label: "SPAR Top Level",
          tag: "TTR",
          pillBg: "#ffffff",
          pillBorder: "#dfdfdf",
          textColor: "#0a2440",
          tagColor: "#eab308",
          tagBg: "#fef9c3",
          isActive: false,
        },
        {
          label: "Process Piping",
          tag: "Deck",
          pillBg: "#ffffff",
          pillBorder: "#dfdfdf",
          textColor: "#0a2440",
          tagColor: "#f97316",
          tagBg: "#ffedd5",
          isActive: false,
        },
        {
          label: "Component",
          tag: "",
          pillBg: "#ffffff",
          pillBorder: "#dfdfdf",
          textColor: "#0861D9",
          tagColor: "transparent",
          tagBg: "transparent",
          isActive: true,
        }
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
