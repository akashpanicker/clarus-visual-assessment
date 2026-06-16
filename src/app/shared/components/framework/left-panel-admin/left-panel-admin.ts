import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { PermissionService } from '@clarus-frontend-shared/util';

@Component({
  selector: 'icue-admin-left-panel',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, MatButtonModule],
  templateUrl: './left-panel-admin.html',
  styleUrls: ['./left-panel-admin.css'],
})
export class AdminLeftPanelComponent implements OnInit {
  menuSelected: string;
  currentLang: string = 'en';

  menuTree = [
    {
      name: 'modules',
      title: 'Modules',
      submenus: [
        { key: 'equipment-setup', label: 'SUB_TITLE.admin-module-equipment' },
        { key: 'admin-module-risk', label: 'SUB_TITLE.admin-module-risk' },
        { key: 'anomaly', label: 'SUB_TITLE.admin-module-anomaly' },
        { key: 'action', label: 'SUB_TITLE.admin-module-action' },
        { key: 'kpi-monitoring', label: 'SUB_TITLE.admin-module-kpi-monitoring' },
        { key: 'kpi-digital-twin', label: 'SUB_TITLE.admin-module-kpi-digital-twin' },
        { key: 'metrics', label: 'SUB_TITLE.admin-module-metrics' },
        { key: 'inspection', label: 'SUB_TITLE.admin-module-inspection' },
        { key: 'inventory', label: 'SUB_TITLE.admin-module-inventory' },
        { key: 'subsea', label: 'SUB_TITLE.admin-module-subsea' },
      ],
    },
    {
      name: 'config',
      title: 'Application Setup',
      submenus: [
        { key: 'user-mgmt', label: 'User Management', icon: 'add_moderator' },
        { key: 'admin-config-configurations', label: 'SUB_TITLE.admin-config-configurations' },
        { key: 'admin-config-documents', label: 'SUB_TITLE.admin-config-documents' },
        { key: 'genai-setup', label: 'GenAI Setup' },
        { key: 'arcgis-setup', label: 'ArcGIS Setup' },
      ],
    },
    {
      name: 'hierarchy',
      title: 'System Setup',
      submenus: [
        { key: 'system-hierarchy', label: 'System Hierarchy' },
        { key: 'component-attribute', label: 'SUB_TITLE.admin-hierarchy-component-attribute', icon: 'swap_horiz', screenCode: 'admin-hierarchy-component-attribute' },
        { key: 'component-template', label: 'SUB_TITLE.admin-hierarchy-component-template', icon: 'swap_horiz', screenCode: 'admin-hierarchy-component-template' },
        { key: 'module-setup', label: 'Module List', icon: 'add_moderator', routeMenu: 'modules' },
      ],
    },
  ];

  filteredMenuTree: any[] = [];
  showSubmenu: { [key: string]: boolean } = { modules: true, config: true, hierarchy: true };

  subMenu: string;

  constructor(
    private router: Router,
    translate: TranslateService,
    private permissionService: PermissionService,
  ) {
    translate.addLangs(['en', 'pt']);
    translate.setDefaultLang(this.currentLang);
    translate.use(this.currentLang);
  }

  async ngOnInit() {
    const paths = window.location.pathname.split('/');

    if (paths && paths.length === 4) {
      this.menuSelected = paths[2];
      this.subMenu = paths[3];
    }

    this.filterMenuByPermissions();
  }

  private filterMenuByPermissions() {
    this.filteredMenuTree = this.menuTree
      .map((menu) => ({
        ...menu,
        submenus: menu.submenus.filter((sub: any) => this.permissionService.isActive(sub.screenCode || sub.key)),
      }))
      .filter((menu) => menu.submenus.length > 0);
  }

  toggleSubmenu(menu: string): void {
    this.menuSelected = menu;
    this.showSubmenu[menu] = !this.showSubmenu[menu];
  }

  isSelected(menu: string, submenu: string): boolean {
    return this.menuSelected === menu && this.subMenu === submenu;
  }

  navigate(menu: string, submenu: string): void {
    this.menuSelected = menu;
    this.subMenu = submenu;
    this.router.navigateByUrl(`icue-admin/${menu.toLowerCase()}/${submenu}`);
  }
}
