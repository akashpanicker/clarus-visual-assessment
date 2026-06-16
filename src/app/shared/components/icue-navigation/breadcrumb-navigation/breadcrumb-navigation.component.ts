import { Component, EventEmitter, HostListener, Input, OnDestroy, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { BreadcrumbService } from '../services/breadcrumb.service';
import { EquipmentTypeModel, LevelDetailModel } from '@clarus-shared/icue-model';
import { LangChangeEvent, TranslateModule, TranslateService } from '@ngx-translate/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbUtil } from '../util/breadcrumb.util';
import { BreadcrumbOverlayComponent } from '../breadcrumb-overlay/breadcrumb-overlay.component';
import { Subscription } from 'rxjs';

@Component({
  selector: 'icue-breadcrumb-navigation',
  standalone: true,
  imports: [CommonModule, MatIconModule, TranslateModule, FormsModule, BreadcrumbOverlayComponent],
  templateUrl: './breadcrumb-navigation.component.html',
  styleUrl: './breadcrumb-navigation.component.css',
})
export class BreadcrumbNavigationComponent implements OnDestroy {
  @Input() isReadOnly = false;
  @Input() hasHomeLevel = false;
  @Input() hasComponentLevel = false;
  @Output() breadcrumbCallback = new EventEmitter<any>();
  @Output() breadcrumbComponentCallback = new EventEmitter<any>();

  dropdownOpenIndex: number | null = null;
  lang: string = 'en';
  componentDropdownOpen = false;
  private subscriptions: Subscription[] = [];
  private suppressRouteParamHandling = false;
  private fetchPromises: Map<number, Promise<any>> = new Map();

  constructor(
    private breadcrumbUtil: BreadcrumbUtil,
    private breadcrumbService: BreadcrumbService,
    private translate: TranslateService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.translate.onLangChange.subscribe((event: LangChangeEvent) => {
      this.lang = event.lang;
    });
  }

  ngOnInit() {
    const fetchSub = this.breadcrumbUtil.fetchComponentsRequest.subscribe((levelId: number) => {
      this.fetchComponentsByLevelId(levelId);
    });
    this.subscriptions.push(fetchSub);

    // Subscribe to binding requests that come before initialization
    const bindingSub = this.breadcrumbUtil.bindingInitialized$.subscribe(() => {
      this.handlePendingBindings();
    });
    this.subscriptions.push(bindingSub);

    // Track current module from query params for component navigation control
    const moduleSub = this.route.queryParams.subscribe((params: any) => {
      if (params?.module) {
        this.breadcrumbUtil.currentModule = params.module;
      }
    });
    this.subscriptions.push(moduleSub);

    this.fetchEntityMaster();
  }

  /**
   * Fetch entity master data (level hierarchy)
   * Initializes root nodes and breadcrumb path
   */
  fetchEntityMaster() {
    this.breadcrumbService.fetchEntityMaster().subscribe((resp: any) => {
      if (resp && resp.LevelTrees) {
        this.breadcrumbUtil.rootNodes = resp.LevelTrees;
        this.breadcrumbUtil.levelDtos = resp.List;

        if (this.breadcrumbUtil.rootNodes.length > 0) {
          // Notify that initialization is complete
          this.breadcrumbUtil.markAsInitialized();

          // Check for route params first
          const qpSub = this.route.queryParams.subscribe((params: any) => {
            if (this.suppressRouteParamHandling) {
              return;
            }

            if (params?.ref_id) {
              this.handleRouteParams(params);
            } else if (!this.breadcrumbUtil.bindingLevelId && !this.breadcrumbUtil.bindingComponentId) {
              // Only initialize default path if no binding is pending
              this.initializeFullPath(this.breadcrumbUtil.rootNodes[0]);
            }
          });
          this.subscriptions.push(qpSub);
        }
      }
    });
  }

  /**
   * Handle route parameters for deep linking
   */
  private handleRouteParams(params: any) {
    const { ref_id, component_id } = params;

    if (!ref_id) return;

    const findFullPath = (nodes: LevelDetailModel[], targetId: number, currentPath: LevelDetailModel[] = []): LevelDetailModel[] | null => {
      for (const node of nodes) {
        const newPath = [...currentPath, node];
        if (node.id === targetId) return newPath;
        if (node.children?.length) {
          const found = findFullPath(node.children, targetId, newPath);
          if (found) return found;
        }
      }
      return null;
    };

    const path = findFullPath(this.breadcrumbUtil.rootNodes, +ref_id);
    if (!path) return;

    this.breadcrumbUtil.breadcrumbPath = path;
    const targetIndex = path.length - 1;
    const targetLevel = path[targetIndex];

    this.autoPopulateChildLevels(targetLevel, targetIndex);
    const displaySelected = this.hasHomeLevel ? targetIndex + 1 : targetIndex;

    this.breadcrumbUtil.selectedLevelIndex = displaySelected;
    this.breadcrumbUtil.setSelectedLevel(targetIndex, targetLevel);
    this.breadcrumbUtil.renderLevel(targetLevel);
    this.updateLevelDtosSelections();

    this.breadcrumbUtil.clearComponentSelections();

    if (this.hasComponentLevel) {
      if (component_id && !this.breadcrumbUtil.isComponentRedirectPrevented()) {
        this.breadcrumbUtil.bindingComponentId = +component_id;
      }
      this.fetchComponentsByLevelId(targetLevel.id);
    } else {
      this.breadcrumbCallback.emit();
    }
  }

  /**
   * Update route with current selection
   */
  private updateRoute(ref_id: number | null = null, component_id: number | null | undefined = undefined) {
    const levelId = ref_id ?? this.breadcrumbUtil.level_detail_selected?.id ?? null;
    const queryParams: any = {
      ref_id: levelId,
    };

    const compId = component_id !== undefined ? component_id : this.breadcrumbUtil.componentSelected?.id ?? null;

    queryParams.component_id = compId;

    this.suppressRouteParamHandling = true;
    this.router
      .navigate([], {
        relativeTo: this.route,
        queryParams,
        queryParamsHandling: 'merge',
      })
      .finally(() => {
        this.suppressRouteParamHandling = false;
      });
  }

  private initializeFullPath(rootItem: LevelDetailModel) {
    this.breadcrumbUtil.breadcrumbPath = [];
    let current = rootItem;
    while (current) {
      this.breadcrumbUtil.breadcrumbPath.push(current);
      current = current.children && current.children.length > 0 ? current.children[0] : null;
    }

    const initialActualIndex = 0;
    const initialDisplayIndex = this.hasHomeLevel ? 1 : 0;
    const initialLevel = this.breadcrumbUtil.breadcrumbPath[initialActualIndex];

    this.breadcrumbUtil.selectedLevelIndex = initialDisplayIndex;
    this.breadcrumbUtil.setSelectedLevel(initialActualIndex, initialLevel);
    this.breadcrumbUtil.renderLevel(initialLevel);
    this.updateLevelDtosSelections();

    this.breadcrumbUtil.clearComponentSelections();

    if (this.hasComponentLevel) {
      this.fetchComponentsByLevelId(initialLevel.id);
    }
  }

  getFullBreadcrumbPath(): any[] {
    let fullPath = [];

    if (this.hasHomeLevel) {
      fullPath.push({ id: 'home', name: 'Home', type: 'home' });
    }

    this.breadcrumbUtil.breadcrumbPath.forEach((item) => {
      fullPath.push({
        id: item.id,
        name: item['lang_name_' + this.lang],
        type: 'level',
        data: item,
      });
    });

    if (this.hasComponentLevel) {
      // Show equipment type as the component base label
      if (this.breadcrumbUtil.selectedEquipmentType) {
        fullPath.push({
          id: 'component_base',
          name: this.breadcrumbUtil.selectedEquipmentType.name,
          type: 'component_base',
          hasDropdown: true,
        });
      } else {
        // Fallback to generic "Component" if no equipment type selected yet
        fullPath.push({
          id: 'component_base',
          name: 'Component',
          type: 'component_base',
          hasDropdown: true,
        });
      }

      // Get component breadcrumb chain (handles nested components)
      const componentChain = this.breadcrumbUtil.getComponentBreadcrumbChain();

      if (componentChain.length > 0) {
        componentChain.forEach((comp, index) => {
          const isLast = index === componentChain.length - 1;
          const isSelected = this.breadcrumbUtil.componentSelected?.id === comp.id;

          fullPath.push({
            id: comp.id,
            name: comp.tag_number,
            type: index === 0 ? 'component_item' : 'sub_component',
            hasDropdown: !isLast || isSelected,
            isActive: isSelected,
            depth: index,
            isLastInChain: isLast,
          });
        });
      }
    }

    return fullPath;
  }

  getLevelItems(level: number): LevelDetailModel[] {
    if (this.hasHomeLevel && level === 0) {
      return [];
    }

    const actualLevel = this.hasHomeLevel ? level - 1 : level;

    if (actualLevel === 0) {
      return this.breadcrumbUtil.rootNodes;
    } else {
      const parent = this.breadcrumbUtil.breadcrumbPath[actualLevel - 1];
      return parent?.children || [];
    }
  }

  /**
   * Replace level and update route
   */
  replaceAtLevel(item: LevelDetailModel, levelIndex: number) {
    const actualIndex = this.hasHomeLevel ? levelIndex - 1 : levelIndex;

    this.breadcrumbUtil.breadcrumbPath[actualIndex] = item;
    this.breadcrumbUtil.breadcrumbPath = this.breadcrumbUtil.breadcrumbPath.slice(0, actualIndex + 1);

    this.autoPopulateChildLevels(item, actualIndex);

    this.breadcrumbUtil.selectedLevelIndex = this.hasHomeLevel ? levelIndex : actualIndex;
    this.breadcrumbUtil.setSelectedLevel(actualIndex, item);
    this.breadcrumbUtil.renderLevel(item);
    this.updateLevelDtosSelections();

    this.breadcrumbUtil.clearComponentSelections();

    this.updateRoute(item.id, null);

    if (this.hasComponentLevel) {
      this.fetchComponentsByLevelId(item.id);
    }

    this.breadcrumbCallback.emit();
  }

  /**
   * Auto-populates the breadcrumb path by following the first child at each subsequent level.
   */
  private autoPopulateChildLevels(item: LevelDetailModel, startIndex: number) {
    const pathUpToStart = this.breadcrumbUtil.breadcrumbPath.slice(0, startIndex);
    pathUpToStart.push(item);

    this.breadcrumbUtil.processLevelPath(pathUpToStart, false);
  }

  onItemClick(item: any, levelIndex?: number) {
    if (!this.isReadOnly && levelIndex !== undefined) {
      if (item.type === 'home') {
        this.breadcrumbUtil.selectedLevelIndex = -1;
        this.breadcrumbUtil.setSelectedLevel(-1);
        this.updateRoute(null);
        this.breadcrumbCallback.emit();
        return;
      }

      if (item.type === 'component_base') {
        return;
      }

      // Handle component types
      if (['equipment_type', 'component_item', 'sub_component'].includes(item.type)) {
        this.handleComponentClick(item);
        return;
      }

      // Handle level type
      if (item.type === 'level') {
        this.handleLevelClick(item, levelIndex);
      }
    }
  }

  /**
   * Handle component click - updated to support routing (using consolidated logic)
   */
  private handleComponentClick(item: any) {
    const components = this.breadcrumbUtil.components || [];
    const isRedirectPrevented = this.breadcrumbUtil.isComponentRedirectPrevented();

    if (item.type === 'equipment_type') {
      this.breadcrumbUtil.selectedEquipmentType = { id: item.id, name: item.name } as EquipmentTypeModel;

      const componentsForType = components.filter((c) => c.equipment_type_id === item.id && !c.parent_id);
      if (componentsForType.length > 0) {
        this.breadcrumbUtil.selectedComponent = componentsForType[0];
        this.breadcrumbUtil.componentSelected = null;
        this.breadcrumbUtil.subComponents = components.filter((c) => c.parent_id === componentsForType[0].id);
      }
      this.breadcrumbComponentCallback.emit();

      return;
    }

    // Handle both component_item and sub_component clicks
    if (item.type === 'component_item' || item.type === 'sub_component') {
      const component = components.find((c) => c.id === item.id);
      if (component) {
        const success = this.breadcrumbUtil.setSelectedComponentById(component.id, this.breadcrumbUtil.level_detail_selected?.id);

        if (success) {
          if (!isRedirectPrevented) {
            this.updateRoute(this.breadcrumbUtil.level_detail_selected.id, component.id);
            this.breadcrumbComponentCallback.emit();
          }
        }
      }
    }
  }

  /**
   * Handle level click from breadcrumb
   * Renders level and fetches components if needed
   */
  private handleLevelClick(item: any, levelIndex: number) {
    this.replaceAtLevel(item.data, levelIndex);
  }

  private updateLevelDtosSelections() {
    this.breadcrumbUtil.levelDtos.forEach((dto) => {
      dto.level_detail_selected = undefined;
    });

    this.breadcrumbUtil.breadcrumbPath.forEach((lvl) => {
      const targetDto = this.breadcrumbUtil.levelDtos.find((dto) => dto.current_level_number === lvl.current_level_number);
      if (targetDto) {
        targetDto.level_detail_selected = lvl;
      }
    });
  }

  isLevelCompleted(levelIndex: number): boolean {
    if (this.breadcrumbUtil.selectedLevelIndex === -1) {
      return false;
    }

    const fullPath = this.getFullBreadcrumbPath();
    const item = fullPath[levelIndex];

    if (this.breadcrumbUtil.componentSelected) {
      if (item?.type === 'level') {
        return true;
      }

      if (item?.type === 'component_base') {
        return false;
      }

      if (item?.type === 'component_item' || item?.type === 'sub_component') {
        const currentItemIndex = levelIndex;
        const activeItemIndex = fullPath.findIndex((p) => p.id === this.breadcrumbUtil.componentSelected?.id);
        return currentItemIndex < activeItemIndex;
      }
    }

    if (this.hasComponentLevel && item?.type === 'component_base') {
      return false;
    }

    const selectedDisplayIndex = this.hasHomeLevel ? this.breadcrumbUtil.selectedLevelIndex + 1 : this.breadcrumbUtil.selectedLevelIndex;

    return levelIndex < selectedDisplayIndex;
  }

  isLevelActive(levelIndex: number): boolean {
    if (this.breadcrumbUtil.selectedLevelIndex === -1 && levelIndex === 0 && this.hasHomeLevel) {
      return true;
    }

    const fullPath = this.getFullBreadcrumbPath();
    const item = fullPath[levelIndex];

    if (item?.type === 'component_base') {
      return false;
    }

    if (item?.type === 'component_item') {
      return this.breadcrumbUtil.componentSelected?.id === item.id;
    }

    if (item?.type === 'sub_component') {
      return this.breadcrumbUtil.componentSelected?.id === item.id;
    }

    if (item?.type === 'level') {
      if (this.breadcrumbUtil.componentSelected) {
        return false;
      }

      const selectedDisplayIndex = this.hasHomeLevel ? this.breadcrumbUtil.selectedLevelIndex + 1 : this.breadcrumbUtil.selectedLevelIndex;

      return levelIndex === selectedDisplayIndex;
    }

    const selectedDisplayIndex = this.hasHomeLevel ? this.breadcrumbUtil.selectedLevelIndex + 1 : this.breadcrumbUtil.selectedLevelIndex;

    return levelIndex === selectedDisplayIndex;
  }

  isComponentInactive(item: any): boolean {
    if (item.type === 'component_item') {
      return this.breadcrumbUtil.selectedComponent?.id === item.id && this.breadcrumbUtil.componentSelected?.id !== item.id;
    }
    if (item.type === 'sub_component') {
      return this.breadcrumbUtil.selectedSubComponent?.id === item.id && this.breadcrumbUtil.componentSelected?.id !== item.id;
    }
    return false;
  }

  onDropdownSelect(level: number, item: LevelDetailModel) {
    if (!this.isReadOnly) {
      this.replaceAtLevel(item, level);
      this.dropdownOpenIndex = null;
    }
  }

  toggleDropdown(index: number, event: MouseEvent) {
    event.stopPropagation();
    this.dropdownOpenIndex = this.dropdownOpenIndex === index ? null : index;
    this.componentDropdownOpen = false;
  }

  toggleComponentDropdown(event: MouseEvent) {
    event.stopPropagation();

    this.componentDropdownOpen = !this.componentDropdownOpen;
    this.dropdownOpenIndex = null;
  }

  getLevelName(levelIndex: number): string {
    if (this.hasHomeLevel && levelIndex === 0) {
      return '';
    }

    const actualIndex = this.hasHomeLevel ? levelIndex - 1 : levelIndex;

    const breadcrumbItem = this.breadcrumbUtil.breadcrumbPath[actualIndex];
    if (!breadcrumbItem) {
      return '';
    }

    const levelDto = this.breadcrumbUtil.levelDtos.find((dto) => dto.current_level_number === breadcrumbItem.current_level_number);
    return levelDto?.level_config?.['lang_level_name_' + this.lang] || '';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    this.dropdownOpenIndex = null;
    this.componentDropdownOpen = false;
  }

  /**
   * Fetch components with improved handling
   */
  fetchComponentsByLevelId(levelId: number) {
    if (!levelId) return;

    const handleLoaded = () => {
      const pendingId = this.breadcrumbUtil.bindingComponentId;
      const isRedirectPrevented = this.breadcrumbUtil.isComponentRedirectPrevented();

      if (pendingId) {
        const success = this.breadcrumbUtil.setSelectedComponentById(pendingId, levelId);
        this.breadcrumbUtil.bindingComponentId = null;
        this.breadcrumbUtil.bindingLevelId = null;

        if (success) {
          if (!isRedirectPrevented) {
            this.updateRoute(levelId, pendingId);
          }
          this.breadcrumbComponentCallback.emit();
          return;
        }
      }

      this.autoPopulateBreadcrumbTrail();

      if (!this.breadcrumbUtil.componentSelected) {
        this.populateBaseComponentLists();
      }

      if (this.breadcrumbUtil.componentSelected) {
        this.breadcrumbComponentCallback.emit();
      } else if (this.breadcrumbCallback.observed) {
        this.breadcrumbCallback.emit();
      }
    };

    if (this.breadcrumbUtil.componentsLevelId === levelId && this.breadcrumbUtil.components.length > 0) {
      handleLoaded();
      return;
    }

    if (this.fetchPromises.has(levelId)) {
      return;
    }

    const promise = new Promise((resolve, reject) => {
      this.breadcrumbService.fetchComponentsByLevelId(levelId).subscribe({
        next: (resp: any) => {
          if (!resp?.List) {
            resolve(null);
            return;
          }
          this.breadcrumbUtil.initializeComponentData(resp.List, levelId);
          handleLoaded();
          resolve(resp);
        },
        error: reject,
        complete: () => {
          this.fetchPromises.delete(levelId);
        },
      });
    });

    this.fetchPromises.set(levelId, promise);
  }

  /**
   * Populate base component lists for component base view
   * Only if we're at the last level
   */
  private populateBaseComponentLists() {
    const isAtLastLevel = this.breadcrumbUtil.selectedLevelIndex === this.breadcrumbUtil.breadcrumbPath.length - 1;

    if (isAtLastLevel && this.breadcrumbUtil.components?.length > 0) {
      const baseComponents = this.breadcrumbUtil.components.filter((c) => !c.parent_id || c.parent_id === 0);

      // Set source and drop lists
      this.breadcrumbUtil.sourceList = baseComponents.filter((comp) => !comp.map_x_axis);
      this.breadcrumbUtil.dropList = baseComponents
        .filter((comp) => comp.map_x_axis && comp.map_y_axis)
        .map((comp) => ({
          ...comp,
          map_font_size: comp.map_font_size || 14,
        }));

      this.breadcrumbUtil.clonedDropList = [...this.breadcrumbUtil.dropList];
    }
  }

  /**
   * Auto-populate breadcrumb trail with first equipment type and component
   * Does NOT select component (keeps it inactive)
   */
  private autoPopulateBreadcrumbTrail() {
    if (this.breadcrumbUtil.selectedEquipmentType) return false;

    if (this.breadcrumbUtil.equipmentTypes.length === 0) return false;

    const firstEquipmentType = this.breadcrumbUtil.equipmentTypes[0];
    this.breadcrumbUtil.selectedEquipmentType = firstEquipmentType;

    const rootComponents = this.breadcrumbUtil.getComponentsByEquipmentType(firstEquipmentType.id).filter((c) => !c.parent_id);
    if (rootComponents.length === 0) return false;

    const firstRoot = rootComponents[0];
    this.breadcrumbUtil.selectedComponent = firstRoot;

    // Get subcomponents (children of root)
    const subComponents = this.breadcrumbUtil.getSubComponentsByParent(firstRoot.id);
    this.breadcrumbUtil.subComponents = subComponents;

    if (subComponents.length > 0) {
      const firstSub = subComponents[0];
      this.breadcrumbUtil.selectedSubComponent = firstSub;
    } else {
      this.breadcrumbUtil.selectedSubComponent = null;
    }

    return true;
  }

  onComponentFilterConfirm() {
    if (this.breadcrumbUtil.level_detail_selected) {
      const componentId = this.breadcrumbUtil.componentSelected?.id || null;
      const isRedirectPrevented = this.breadcrumbUtil.isComponentRedirectPrevented();

      if (!isRedirectPrevented) {
        this.updateRoute(this.breadcrumbUtil.level_detail_selected.id, componentId);
      }
      this.breadcrumbComponentCallback.emit();
    }
    this.componentDropdownOpen = false;
  }

  /**
   * Handle any pending bindings after entity master is loaded
   */
  private handlePendingBindings() {
    if (this.breadcrumbUtil.bindingLevelId && this.breadcrumbUtil.bindingComponentId) {
      const path = this.breadcrumbUtil.setSelectedLevelById(this.breadcrumbUtil.bindingLevelId);
      if (path) {
        const levelId = this.breadcrumbUtil.bindingLevelId;
        const componentId = this.breadcrumbUtil.bindingComponentId;
        this.breadcrumbUtil.bindingLevelId = null;
        this.breadcrumbUtil.bindingComponentId = null;

        const result = this.breadcrumbUtil.processLevelPath(path, this.hasHomeLevel);
        if (!result) return;

        this.breadcrumbUtil.renderLevel(result.targetLevel);
        this.updateLevelDtosSelections();
        this.updateRoute(levelId, componentId);

        if (this.hasComponentLevel) {
          this.breadcrumbUtil.bindingComponentId = componentId;
          this.fetchComponentsByLevelId(levelId);
        } else {
          this.breadcrumbCallback.emit();
        }
      }
    } else if (this.breadcrumbUtil.bindingLevelId) {
      const path = this.breadcrumbUtil.setSelectedLevelById(this.breadcrumbUtil.bindingLevelId);
      if (path) {
        const levelId = this.breadcrumbUtil.bindingLevelId;
        this.breadcrumbUtil.bindingLevelId = null;

        const result = this.breadcrumbUtil.processLevelPath(path, this.hasHomeLevel);
        if (!result) return;

        this.breadcrumbUtil.renderLevel(result.targetLevel);
        this.updateLevelDtosSelections();
        this.updateRoute(levelId, null);

        if (this.hasComponentLevel) {
          this.breadcrumbUtil.level_detail_selected = result.targetLevel;
          this.breadcrumbUtil.componentsLevelId = null;
          this.breadcrumbUtil.components = [];

          this.fetchComponentsByLevelId(levelId);
        } else {
          this.breadcrumbCallback.emit();
        }
      }
    } else if (this.breadcrumbUtil.bindingComponentId) {
      const success = this.breadcrumbUtil.setSelectedComponentById(
        this.breadcrumbUtil.bindingComponentId,
        this.breadcrumbUtil.level_detail_selected?.id,
      );
      if (success) {
        this.breadcrumbComponentCallback.emit();
      }
    }
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
  }
}
