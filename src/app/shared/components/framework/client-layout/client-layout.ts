import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, effect, Input, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import {
  AppUtil,
  ChildStateService,
  EquipmentModules,
  getModuleConfig,
  ICueSession,
  IcueSharedConstants,
  IcueSignalService,
  ModuleConstants,
  MODULE_TO_CLIENT_SCREEN,
  PermissionService,
  ScreenCodes,
} from '@clarus-frontend-shared/util';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { StartUtil } from '../util/start.util';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FileUtil } from '@clarus-frontend-package/file-upload';
import { FILE_PATH_CONSTANTS, ModuleModel } from '@clarus-shared/icue-model';
import { IcueBookmarkComponent } from '../icue-bookmark/icue-bookmark';
import { IcueSearchComponent } from '../icue-search/icue-search';
import { IcueService } from '../services/icue.service';

@Component({
  selector: 'icue-client-layout',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    MatButtonModule,
    MatMenuModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonToggleModule,
    MatTooltipModule,
    MatIconModule,
    IcueSearchComponent,
    IcueBookmarkComponent,
    MatMenuModule,
  ],
  templateUrl: './client-layout.html',
  styleUrls: ['./client-layout.scss'],
})
export class IcueClientLayoutComponent implements OnInit, OnDestroy {
  @Input() appName: string;

  dynamicSubHeader: any;
  loginDisplay = false;
  currentDate: Date;
  menuSelected: string;
  subTitle: string;
  currentLang: string = 'en';
  isAdmin: boolean;
  isLeftPanelImage: boolean = true;
  moduleId: number = 4;
  moduleSelected: any = null;
  isPanelHovered = false;
  successMessage: string;
  errorMessage: string;
  filePath = FILE_PATH_CONSTANTS.MODULES_ICON;

  languages = [
    { value: 'en', label: 'EN' },
    { value: 'pt', label: 'PT' },
  ];

  isDigitalStoreRoute = false;
  private routerSub: Subscription;

  clientLogoUrl: string | null = null;
  private clientLogoFileName: string | null = null;

  constructor(
    private router: Router,
    public icueSession: ICueSession,
    private translate: TranslateService,
    private startUtil: StartUtil,
    private icueSignalService: IcueSignalService,
    private cdRef: ChangeDetectorRef,
    private appUtil: AppUtil,
    private dialog: MatDialog,
    private fileUtil: FileUtil,
    private icueService: IcueService,
    public childStateService: ChildStateService,
    private permissionService: PermissionService,
  ) {
    translate.addLangs(['en', 'pt']);
    translate.setDefaultLang(this.currentLang);
    translate.use(this.currentLang);

    effect(() => {
      this.successMessage = this.icueSignalService.getSuccessMessage();
      this.errorMessage = this.icueSignalService.getErrorMessage();
      this.cdRef.detectChanges();
    });

    this.isDigitalStoreRoute = this.router.url.startsWith('/icue/digital-store');
    this.routerSub = this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e: NavigationEnd) => {
      this.isDigitalStoreRoute = e.urlAfterRedirects.startsWith('/icue/digital-store');
      this.syncModuleFromUrl(e.urlAfterRedirects);
    });
  }

  async ngOnInit() {
    const savedLang = this.icueSession.getDefaultLang();
    if (savedLang && savedLang !== this.currentLang) {
      this.currentLang = savedLang;
      this.translate.use(savedLang);
    }

    const paths = window.location.pathname.split('/');

    if (paths && paths.length === 4) {
      const moduleInfos: ModuleModel[] = this.filteredModules;

      if (moduleInfos) {
        this.moduleSelected = moduleInfos.find((mod) => mod.module === paths[2].toUpperCase());
      }
    }

    await this.loadClientLogo();
  }

  async loadClientLogo() {
    try {
      // Get logo filename from App config
      this.clientLogoFileName = await this.icueService.getClientLogoFileName();

      if (!this.clientLogoFileName) {
        this.clientLogoUrl = null;
        return;
      }

      const logoData = await this.fileUtil.displayFile(this.clientLogoFileName, FILE_PATH_CONSTANTS.CLIENT_LOGO);
      if (logoData && !logoData.Error) {
        this.clientLogoUrl = logoData;
      }
    } catch {
      this.clientLogoUrl = null;
    }
  }

  async openLogoUploadDialog() {
    if (!this.isAdmin) return;

    const { ClientLogoUploadComponent } = await import('../client-logo-upload/client-logo-upload.component');

    const dialogRef = this.dialog.open(ClientLogoUploadComponent, {
      width: '500px',
      data: {
        currentLogo: this.clientLogoUrl,
        saveLogoFileName: (fileName: string) => this.icueService.saveClientLogoFileName(fileName),
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.fileName) {
        this.clientLogoFileName = result.fileName;
        this.clientLogoUrl = result.logoUrl;
      }
    });
  }

  onLoginClick() {
    this.startUtil.onLoginClick('/icue-client');
  }

  public changeI18n(language: string) {
    this.translate.use(language);
    this.currentLang = language;
  }

  navigate(moduleInfo: ModuleModel) {
    this.moduleSelected = moduleInfo;
    const moduleCode: string = moduleInfo.module;

    // RISK has its own separate route
    if (moduleCode === ModuleConstants.RISK) {
      this.router.navigateByUrl(IcueSharedConstants.CLIENT_PATH + '/' + moduleCode.toLowerCase());
      return;
    }

    // Get module configuration
    const config = getModuleConfig(moduleCode);

    if (!config) {
      this.appUtil.showMsg('This application is not available.');
      return;
    }

    const routeConfig = config.routeConfig;

    // Handle standalone routes
    if (routeConfig.standalone) {
      this.router.navigateByUrl(routeConfig.routePath);
      return;
    }

    // Handle equipment-based routes with module query param
    if (EquipmentModules.includes(moduleCode as any)) {
      const queryParams: any = {};
      if (routeConfig.queryParamKey) {
        queryParams[routeConfig.queryParamKey] = moduleCode;
      }
      // Use merge to preserve existing query params (ref_id, component_id, etc.)
      this.router.navigate([routeConfig.routePath], { queryParams, queryParamsHandling: 'merge' });
      return;
    }
  }

  public onLogout() {
    this.startUtil.onLogout();
  }

  fullScreen() {
    const elem = document.getElementById('main-content');
    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if ((elem as any).webkitRequestFullscreen) {
      (elem as any).webkitRequestFullscreen();
    } else if ((elem as any).msRequestFullscreen) {
      (elem as any).msRequestFullscreen();
    }
  }

  get userInitials(): string {
    const first = this.icueSession?.getFirstName()?.charAt(0) || '';
    const last = this.icueSession?.getLastName()?.charAt(0) || '';
    return (first + last).toUpperCase();
  }

  async onSettings() {
    const { UserSettingsPopupComponent } = await import('../user-settings/user-settings-popup.component');
    this.dialog.open(UserSettingsPopupComponent, { width: '35vw', minHeight: '45vh' });
  }

  toggleAdmin() {
    this.icueSession.setAdmin(!this.icueSession.isAdmin());
    this.isAdmin = this.icueSession.isAdmin();
    this.icueSignalService.setAdmin(this.isAdmin);
  }

  async openChatbotOverlay() {
    const { ChatbotLayoutComponent } = await import('@clarus-frontend-package/genai-chatbot');
    this.dialog.open(ChatbotLayoutComponent, {
      width: '400px',
      height: '500px',
      panelClass: 'chatbot-dialog-panel',
      autoFocus: false,
    });
  }

  goToDigitalAppStore() {
    this.router.navigate(['/icue/digital-store']);
  }

  onCategorySelected(name: string) {
    this.childStateService.selectedDigitalStoreCategory.set(name);
  }

  private syncModuleFromUrl(url: string) {
    try {
      const moduleInfos: ModuleModel[] = this.filteredModules;
      if (!moduleInfos) return;

      const urlObj = new URL(url, window.location.origin);
      const moduleParam = urlObj.searchParams.get('module');

      // If URL has module query param, use it (equipment-based routes)
      if (moduleParam) {
        const found = moduleInfos.find((mod) => mod.module === moduleParam.toUpperCase());
        if (found) {
          this.moduleSelected = found;
        }
        return;
      }

      // Fallback: check path segments for standalone routes (e.g. /icue-client/risk/...)
      const paths = urlObj.pathname.split('/');
      if (paths.length >= 3) {
        const found = moduleInfos.find((mod) => mod.module === paths[2].toUpperCase());
        if (found) {
          this.moduleSelected = found;
        }
      }
    } catch {
      // Ignore URL parse errors
    }
  }

  get filteredModules(): any[] {
    const modules: any[] = this.icueSession.getModules() || [];
    return modules.filter(m => {
      const codes = MODULE_TO_CLIENT_SCREEN[m.module];
      if (!codes) return true; // no mapping = always show
      const codeArray = Array.isArray(codes) ? codes : [codes];
      return codeArray.some(code => this.permissionService.isActive(code));
    });
  }

  get isAdminToggleEnabled(): boolean {
    return this.permissionService.isActive(ScreenCodes.CLIENT_ADMIN_TOGGLE);
  }

  get isChatbotEnabled(): boolean {
    return this.permissionService.isActive(ScreenCodes.CLIENT_CHATBOT);
  }

  get isDigitalStoreEnabled(): boolean {
    return this.permissionService.isActive(ScreenCodes.CLIENT_DIGITAL_STORE);
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }
}
