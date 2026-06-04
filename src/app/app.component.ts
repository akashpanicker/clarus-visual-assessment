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
  currentScreen: 'gallery' | 'timeline' | 'comparison' = 'gallery';
  selectedSubLocation: string = '';

  sidebarItems = [
    { icon: 'equipment', label: "Equipment", active: false },
    { icon: 'risk', label: "Risk Assessment", active: false },
    { icon: 'action', label: "Action", active: false },
    { icon: 'document', label: "Document", active: false },
    { icon: 'inspection', label: "Inspection", active: false },
    { icon: 'kpi', label: "KPI", active: false },
    { icon: 'metrics', label: "Metrics", active: false },
    { icon: 'inventory', label: "Inventory", active: false },
    { icon: 'subsea', label: "Subsea", active: false },
    { icon: 'camera', label: "Visual Assessment", active: true },
  ];

  breadcrumbs: Breadcrumb[] = [];

  constructor(private router: Router) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects;
      
      if (url.includes('/timeline/')) {
        this.currentScreen = 'timeline';
        const parts = url.split('/');
        this.selectedSubLocation = decodeURIComponent(parts[parts.length - 1]);
      } else if (url.includes('/comparison')) {
        this.currentScreen = 'comparison';
      } else {
        this.currentScreen = 'gallery';
        this.selectedSubLocation = '';
      }
      
      this.updateBreadcrumbs();
    });
    
    this.updateBreadcrumbs();
  }

  updateBreadcrumbs() {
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
