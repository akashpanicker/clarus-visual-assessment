import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { LevelDetailModel, ComponentModel, EquipmentTypeModel, LevelDTO, PanelItemModel, DynamicTemplateModel } from '@clarus-shared/icue-model';
import { DynamicLayoutUtil, PluginConstants } from '@clarus-frontend-package/dynamic-layout';
import { cloneDeep } from 'lodash-es';
import { BreadcrumbChangeEvent } from './breadcrumb-change.model';

@Injectable({
  providedIn: 'root',
})
export class BreadcrumbUtil {
  // Root nodes of the level hierarchy
  rootNodes: LevelDetailModel[] = [];
  levelDtos: LevelDTO[] = [];
  breadcrumbPath: LevelDetailModel[] = [];

  // Level related properties
  level_detail_selected?: LevelDetailModel;
  selectedLevelIndex: number = 0;
  levelDtoActive: LevelDTO;

  // Component related properties
  components: ComponentModel[] = [];
  subComponents: ComponentModel[] = [];
  equipmentTypes: EquipmentTypeModel[] = [];

  // Selection state
  selectedEquipmentType: EquipmentTypeModel | null = null;
  selectedComponent: ComponentModel | null = null;
  selectedSubComponent: ComponentModel | null = null;

  // Legacy property for backward compatibility
  componentSelected: ComponentModel | null = null;
  bindingComponentId: number | null = null;
  bindingLevelId: number | null = null;
  componentsLevelId: number | null = null;

  // Subject to request component fetch - emits the levelId
  fetchComponentsRequest: Subject<number> = new Subject<number>();

  // Component layout properties
  panelItems: PanelItemModel[];
  componentLayout: DynamicTemplateModel;

  // Level layout (documents attached to a hierarchy level)
  levelLayout: DynamicTemplateModel;
  levelLayoutLevelId: number | null = null;
  levelPanelItemsSnapshot: PanelItemModel[] = [];

  // Drag and drop lists for components and levels
  sourceList: (ComponentModel | LevelDetailModel | any)[] = [];
  dropList: (ComponentModel | LevelDetailModel | any)[] = [];
  clonedDropList: (ComponentModel | LevelDetailModel | any)[] = [];

  private initialized = false;
  private bindingInitializedSubject = new Subject<void>();
  bindingInitialized$ = this.bindingInitializedSubject.asObservable();

  private preventComponentRedirect = false;
  currentModule: string | null = null;
  private selectionChangeSubject = new Subject<BreadcrumbChangeEvent>();
  public selectionChange$: Observable<BreadcrumbChangeEvent> = this.selectionChangeSubject.asObservable();

  constructor(private dynamicLayoutUtil: DynamicLayoutUtil) {}

  /**
   * Returns the selected level information.
   * @returns An object with the following properties:
   * - selectedIndex: The index of the currently selected level in the breadcrumb path.
   * - selectedLevel: The detailed model of the currently selected level, or undefined if none is selected.
   * - firstLevel: The first level in the breadcrumb path, or null if the path is empty.
   */
  getSelectedLevel() {
    return {
      selectedIndex: this.selectedLevelIndex,
      selectedLevel: this.level_detail_selected,
      firstLevel: this.breadcrumbPath?.[0] ?? null,
    };
  }

  /**
   * Returns the components for the currently selected level.
   * @returns An object with the following properties:
   * - components: All components for the selected level
   * - equipmentTypes: Available equipment types
   * - levelId: The level ID these components belong to
   */
  getSelectedComponents() {
    return {
      components: this.components || [],
      equipmentTypes: this.equipmentTypes || [],
      levelId: this.componentsLevelId,
    };
  }

  /**
   * Returns breadcrumb array from root till the given levelId.
   */
  getSelectedLevelById(levelId: number): LevelDetailModel[] {
    if (!this.rootNodes?.length || !levelId) {
      return [];
    }

    const findPath = (nodes: LevelDetailModel[], targetId: number, path: LevelDetailModel[] = []): LevelDetailModel[] | null => {
      for (const node of nodes) {
        const newPath = [...path, node];

        if (node.id === targetId) {
          return newPath;
        }

        if (node.children?.length) {
          const result = findPath(node.children, targetId, newPath);
          if (result) {
            return result;
          }
        }
      }
      return null;
    };

    return findPath(this.rootNodes, levelId) ?? [];
  }

  /**
   * Method to be called from parent to bind level and component together.
   * @param levelId The ID of the level to bind.
   * @param componentId (Optional) The ID of the component to bind after level is set and components are fetched.
   */
  bindLevelAndComponent(levelId: number, componentId: number) {
    if (this.initialized) {
      this.bindLevel(levelId, componentId);
    } else {
      this.bindingLevelId = levelId;
      this.bindingComponentId = componentId;
    }
  }

  /**
   * Bind the level, with optional component ID for deferred binding after fetch.
   * @param levelId The ID of the level to bind.
   * @param componentId (Optional) The ID of the component to bind after components are fetched.
   */
  bindLevel(levelId: number, componentId?: number) {
    if (!this.initialized) {
      this.bindingLevelId = levelId;
      if (componentId) this.bindingComponentId = componentId;
      return;
    }

    this.bindingLevelId = null;

    if (componentId) {
      this.bindingComponentId = componentId;
    }

    const path = this.setSelectedLevelById(levelId);

    if (path?.length) {
      this.processLevelPath(path, false);

      this.renderLevel(this.level_detail_selected);
    }

    if (this.componentsLevelId !== levelId) {
      this.fetchComponentsRequest.next(levelId);
    }
  }

  /**
   * Bind the component, with optional sub-component ID.
   * @param componentId The ID of the component to bind.
   * @param subComponentId (Optional) The ID of the sub-component to bind.
   */
  bindComponent(componentId: number, subComponentId?: number) {
    if (!this.initialized) {
      this.bindingComponentId = subComponentId || componentId;
      return;
    }

    const idToBind = subComponentId || componentId;
    const success = this.setSelectedComponentById(idToBind);
    if (!success) {
      this.bindingComponentId = idToBind;
    }
  }

  // View state helpers
  isLevelView(): boolean {
    return this.getCurrentViewState() === 'level';
  }

  isComponentBaseView(): boolean {
    return this.getCurrentViewState() === 'component_base';
  }

  isComponentView(): boolean {
    return this.getCurrentViewState() === 'component_detail';
  }

  /**
   * Mark breadcrumb as initialized and trigger pending bindings
   */
  markAsInitialized() {
    this.initialized = true;
    this.bindingInitializedSubject.next();
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Enable or disable component redirection
   * When enabled, selecting a component will not trigger navigation to component page
   * @param prevent - true to prevent redirection, false to allow (default)
   */
  setPreventComponentRedirect(prevent: boolean): void {
    this.preventComponentRedirect = prevent;
  }

  /**
   * Check if component redirection is currently prevented
   * Returns true if redirection should be prevented:
   * - When preventComponentRedirect flag is set
   * - When current module is not EQUIPMENT (only EQUIPMENT allows component navigation)
   * @returns true if redirection is prevented, false otherwise
   */
  isComponentRedirectPrevented(): boolean {
    if (this.preventComponentRedirect) {
      return true;
    }
    // Check stored module first (most reliable)
    if (this.currentModule) {
      return this.currentModule.toUpperCase() !== 'EQUIPMENT';
    }
    // Fallback: check URL query param
    try {
      const currentUrl = new URL(window.location.href);
      const moduleParam = currentUrl.searchParams.get('module');
      if (moduleParam && moduleParam.toUpperCase() !== 'EQUIPMENT') {
        return true;
      }
    } catch {
      // Ignore URL parse errors
    }
    return false;
  }

  getSelectionChanges(): Observable<BreadcrumbChangeEvent> {
    return this.selectionChange$;
  }

  /**
   * Emit selection change event when component is selected
   */
  public emitComponentSelectionChange(component: ComponentModel): void {
    this.selectionChangeSubject.next({
      type: 'component',
      componentId: component.id,
      component: component,
      levelId: this.level_detail_selected?.id,
      timestamp: Date.now(),
    });
  }

  /**
   * Render level - populate sourceList and dropList from level children
   * Also sets file paths for image and 3D viewer
   */
  renderLevel(levelDetail: LevelDetailModel | null) {
    if (!levelDetail) {
      this.level_detail_selected = undefined;
      this.sourceList = [];
      this.dropList = [];
      return;
    }

    this.level_detail_selected = levelDetail;
    this.sourceList = [];
    this.dropList = [];

    this.levelDtoActive = this.levelDtos?.find((dto) => dto.current_level_number === levelDetail.current_level_number);

    const nextLevelChildren = levelDetail.children || [];

    if (nextLevelChildren.length > 0) {
      this.sourceList = nextLevelChildren.filter((ld) => !ld.map_x_axis);

      this.dropList = nextLevelChildren
        .filter((ld) => ld.map_x_axis)
        .map((ld) => ({
          ...ld,
          map_font_size: ld.map_font_size || 14,
          map_font_color: ld.map_font_color || '#000000',
          map_font_weight: ld.map_font_weight || 'normal',
          map_font_style: ld.map_font_style || 'normal',
        }));

      this.clonedDropList = [...this.dropList];
    }
  }

  /**
   * Set drag and drop lists for components
   * Filters by parent ID and applies default font styling
   */
  setDragAndDropList(components: ComponentModel[], parentId: number = 0): void {
    if (!components) {
      this.sourceList = [];
      this.dropList = [];
      this.clonedDropList = [];
      return;
    }

    let filteredSource: ComponentModel[] = [];
    let filteredDrop: ComponentModel[] = [];

    if (this.isComponentBaseView()) {
      filteredSource = components.filter((comp) => !comp.map_x_axis && comp.ref_id === parentId && (!comp.parent_id || comp.parent_id === 0));

      filteredDrop = components
        .filter((comp) => comp.map_x_axis && comp.ref_id === parentId && (!comp.parent_id || comp.parent_id === 0))
        .map((comp) => ({
          ...comp,
          map_font_size: comp.map_font_size || '14',
        }));
    } else {
      filteredSource = components.filter((comp) => !comp.map_x_axis && comp.parent_id === parentId);

      filteredDrop = components
        .filter((comp) => comp.map_x_axis && comp.parent_id === parentId)
        .map((comp) => ({
          ...comp,
          map_font_size: comp.map_font_size || '14',
        }));
    }

    this.sourceList = filteredSource;
    this.dropList = filteredDrop;
    this.clonedDropList = cloneDeep(filteredDrop);
  }

  clearComponentSelections() {
    this.selectedEquipmentType = null;
    this.selectedComponent = null;
    this.selectedSubComponent = null;
    this.componentSelected = null;
    this.subComponents = [];
    this.bindingComponentId = null;
    this.bindingLevelId = null;
  }

  /**
   * Update source list after items are dropped
   * Removes dropped items from source list
   */
  updateSourceListAfterDrop() {
    const dropIds = new Set(this.dropList.map((item) => item.id));

    if (this.isComponentView() && this.components && this.componentSelected) {
      const subComponents = this.components.filter((o) => o.parent_id === this.componentSelected.id);
      this.sourceList = subComponents.filter((ld) => !dropIds.has(ld.id));
    } else if (this.isComponentBaseView() && this.components && this.level_detail_selected) {
      const baseComponents = this.components.filter(
        (comp) => comp.ref_id === this.level_detail_selected.id && (!comp.parent_id || comp.parent_id === 0),
      );
      this.sourceList = baseComponents.filter((ld) => !dropIds.has(ld.id));
    } else if (this.isLevelView() && this.sourceList) {
      this.sourceList = this.sourceList.filter((ld) => !dropIds.has(ld.id));
    }
  }

  /**
   * Set selected component by ID
   */
  setSelectedComponentById(componentId: number, levelId?: number): boolean {
    if (!this.components?.length) {
      this.bindingComponentId = componentId;
      if (levelId) this.bindingLevelId = levelId;
      return false;
    }

    if (levelId) this.bindingLevelId = levelId;
    this.bindingComponentId = componentId;

    const component = this.components.find((c) => c.id === componentId);
    if (!component) return false;

    // Build breadcrumb path to this component
    const breadcrumbPath = this.buildComponentBreadcrumbPath(component);
    if (breadcrumbPath.length === 0) return false;

    // Set selections based on breadcrumb path
    const rootComponent = breadcrumbPath[0];

    this.selectedEquipmentType = {
      id: rootComponent.equipment_type_id,
      name: rootComponent.equipment_type_name,
    } as EquipmentTypeModel;

    this.selectedComponent = rootComponent;
    if (!this.isComponentRedirectPrevented()) {
      this.componentSelected = component;
    }
    this.selectedSubComponent = breadcrumbPath.length > 1 ? component : null;

    // Store full breadcrumb path for overlay reconstruction
    (component as any).selectedBreadcrumbPath = breadcrumbPath;

    this.subComponents = this.buildComponentTreeFlexible(this.components, rootComponent, true);

    // Set drag and drop for selected component view
    this.setDragAndDropList(this.components, component.id);

    this.bindingComponentId = null;
    this.bindingLevelId = null;

    return true;
  }

  searchComponentTree(tree: ComponentModel[], id: number): ComponentModel | null {
    for (const node of tree) {
      if (node.id === id) {
        return node;
      }

      if (node.children) {
        const found = this.searchComponentTree(node.children, id);
        if (found) {
          return found;
        }
      }
    }

    return null;
  }

  setSelectedLevel(levelIndex: number, selectedItem?: LevelDetailModel) {
    this.selectedLevelIndex = levelIndex;
    if (selectedItem) {
      this.level_detail_selected = selectedItem;
    }
  }

  /**
   * Initialize component data and build parent trees
   */
  initializeComponentData(components: ComponentModel[], levelId?: number) {
    this.components = components || [];
    this.componentsLevelId = levelId ?? null;

    // Build component tree
    this.subComponents = this.buildComponentTreeFlexible(this.components);

    // Build equipment types
    if (this.components.length > 0) {
      const equipmentTypeMap = new Map();
      this.components.forEach((c) => {
        if (c.equipment_type_id && !equipmentTypeMap.has(c.equipment_type_id)) {
          equipmentTypeMap.set(c.equipment_type_id, {
            id: c.equipment_type_id,
            name: c.equipment_type_name,
          });
        }
      });
      this.equipmentTypes = Array.from(equipmentTypeMap.values());
    } else {
      this.equipmentTypes = [];
    }

    this.setDragAndDropList(this.components, 0);
  }

  /**
   * Build component tree with breadcrumbs
   */
  buildComponentTreeFlexible(
    flat: ComponentModel[],
    parent: ComponentModel | null = null,
    withParent: boolean = false,
    breadcrumbTrails: ComponentModel[] = [],
  ): ComponentModel[] {
    const parentId = parent ? parent.id : 0;
    const matched = flat ? flat.filter((node) => node.parent_id === parentId) : [];

    const children = matched.map((node) => {
      const breadcrumbs = [...breadcrumbTrails, node];
      return {
        ...node,
        breadcrumbs,
        children: this.buildComponentTreeFlexible(flat, node, false, breadcrumbs),
      };
    });

    if (withParent && parent) {
      parent.breadcrumbs = breadcrumbTrails;
      parent.children = children;
      return [{ ...cloneDeep(parent), breadcrumbs: breadcrumbTrails, children }];
    }
    return children;
  }

  getComponentsByEquipmentType(equipmentTypeId: number): ComponentModel[] {
    return this.components?.filter((c) => c.equipment_type_id === equipmentTypeId) ?? [];
  }

  getSubComponentsByParent(parentId: number): ComponentModel[] {
    return this.components?.filter((c) => c.parent_id === parentId) ?? [];
  }

  setComponentFilter(equipmentType: EquipmentTypeModel | null, component: ComponentModel | null, subComponent: ComponentModel | null) {
    this.selectedEquipmentType = equipmentType;
    this.selectedComponent = component;
    this.selectedSubComponent = subComponent;
    this.componentSelected = component;
  }

  getSelectedComponentFilter() {
    return {
      equipmentType: this.selectedEquipmentType,
      component: this.selectedComponent,
      subComponent: this.selectedSubComponent,
    };
  }

  // Set selected level by ID - finds and selects the entire path
  setSelectedLevelById(levelId: number): LevelDetailModel[] | null {
    if (!this.rootNodes || this.rootNodes.length === 0) {
      return null;
    }

    const findPathToLevel = (nodes: LevelDetailModel[], targetId: number, currentPath: LevelDetailModel[] = []): LevelDetailModel[] | null => {
      for (const node of nodes) {
        const newPath = [...currentPath, node];

        if (node.id === targetId) {
          return newPath;
        }

        if (node.children && node.children.length > 0) {
          const foundPath = findPathToLevel(node.children, targetId, newPath);
          if (foundPath) {
            return foundPath;
          }
        }
      }
      return null;
    };

    const path = findPathToLevel(this.rootNodes, levelId);
    if (path) {
      const lastLevel = path[path.length - 1];
      this.level_detail_selected = lastLevel;
      this.selectedLevelIndex = path.length - 1;
    }

    return path;
  }

  /**
   * Build breadcrumb path from root component to target component
   */
  private buildComponentBreadcrumbPath(targetComponent: ComponentModel): ComponentModel[] {
    if (!targetComponent || !this.components?.length) return [];

    const path: ComponentModel[] = [];
    let current: ComponentModel | undefined = targetComponent;
    const visited = new Set<number>();

    while (current) {
      if (visited.has(current.id)) {
        console.error(`Cycle detected in component hierarchy at ID ${current.id}`);
        break;
      }

      visited.add(current.id);
      path.unshift(current);

      if (!current.parent_id || current.parent_id === 0) break;

      current = this.components.find((c) => c.id === current!.parent_id);
      if (!current) {
        console.warn(`Parent not found for component ID ${path[0].id}`);
        break;
      }
    }

    return path;
  }

  /**
   * Get component breadcrumb chain for display
   */
  getComponentBreadcrumbChain(): ComponentModel[] {
    if (this.componentSelected) {
      return (this.componentSelected as any).selectedBreadcrumbPath ?? this.buildComponentBreadcrumbPath(this.componentSelected);
    }

    if (this.selectedComponent) {
      return this.selectedSubComponent ? this.buildComponentBreadcrumbPath(this.selectedSubComponent) : [this.selectedComponent];
    }

    return [];
  }

  /**
   * Recursively find a LevelDetailModel by its ID.
   */
  findLevelById(nodes: LevelDetailModel[], id: number): LevelDetailModel | null {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children?.length) {
        const found = this.findLevelById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * Recursively find all parent IDs leading to the target level ID.
   * @param data The root level tree.
   * @param targetId The target level ID.
   * @param includeTarget Whether to include the target ID in the returned array.
   */
  findParentIds(data: LevelDetailModel[], targetId: number, includeTarget: boolean = false): number[] | null {
    const helper = (nodes: LevelDetailModel[], path: number[]): number[] | null => {
      for (const node of nodes) {
        const newPath = [...path, node.id];
        if (node.id === targetId) {
          return includeTarget ? newPath : path;
        }
        if (node.children?.length) {
          const result = helper(node.children, newPath);
          if (result) return result;
        }
      }
      return null;
    };
    return helper(data, []);
  }

  /**
   * Recursively find all parent LevelDetailModels leading to the target level ID.
   * This variant returns the full objects (useful for bookmarks or stepper compatibility).
   */
  findParentLevels(data: LevelDetailModel[], targetId: number, includeTarget: boolean = false): LevelDetailModel[] | null {
    const helper = (nodes: LevelDetailModel[], path: LevelDetailModel[]): LevelDetailModel[] | null => {
      for (const node of nodes) {
        const newPath = [...path, node];
        if (node.id === targetId) {
          return includeTarget ? newPath : path;
        }
        if (node.children?.length) {
          const result = helper(node.children, newPath);
          if (result) return result;
        }
      }
      return null;
    };
    return helper(data, []);
  }

  /**
   * Build breadcrumb path and update selection state from an array of level IDs.
   * @param levelIds Ordered array of level IDs from root to target.
   */
  setPathByIds(levelIds: number[]): LevelDetailModel[] {
    if (!this.rootNodes?.length || !levelIds?.length) return [];

    const buildPath = (nodes: LevelDetailModel[], ids: number[], currentPath: LevelDetailModel[] = []): LevelDetailModel[] => {
      if (!ids.length) return currentPath;

      const nextId = ids[0];
      const found = nodes.find((n) => n.id === nextId);
      if (!found) return currentPath;

      const remainingIds = ids.slice(1);
      const newPath = [...currentPath, found];

      if (remainingIds.length && found.children?.length) {
        return buildPath(found.children, remainingIds, newPath);
      } else {
        return newPath;
      }
    };

    const fullPath = buildPath(this.rootNodes, levelIds);
    this.breadcrumbPath = fullPath;
    const last = fullPath[fullPath.length - 1];
    this.level_detail_selected = last || null;
    this.selectedLevelIndex = fullPath.length - 1;

    return fullPath;
  }

  /**
   * Get current view state
   * Returns 'level' | 'component_base' | 'component_detail'
   */
  getCurrentViewState(): 'level' | 'component_base' | 'component_detail' {
    if (this.componentSelected) {
      return 'component_detail';
    }

    if (!this.level_detail_selected) {
      return 'level';
    }

    const hasNoChildren = !this.level_detail_selected.children || this.level_detail_selected.children.length === 0;

    const componentsLoadedForThisLevel = !!(
      this.components &&
      this.components.length > 0 &&
      this.componentsLevelId === this.level_detail_selected.id
    );

    if (hasNoChildren && componentsLoadedForThisLevel) {
      return 'component_base';
    }

    return 'level';
  }

  setLevelLayout(levelId: number, panelItems: PanelItemModel[]) {
    const items = panelItems || [];
    this.levelLayout = this.dynamicLayoutUtil.buildDynamicLayoutData(items);
    this.levelLayoutLevelId = levelId;
    this.levelPanelItemsSnapshot = cloneDeep(items);
  }

  clearLevelLayout() {
    this.levelLayout = undefined;
    this.levelLayoutLevelId = null;
    this.levelPanelItemsSnapshot = [];
  }

  setComponentLayout(panelItems: PanelItemModel[]) {
    this.panelItems = cloneDeep(panelItems);
    this.componentLayout = this.dynamicLayoutUtil.buildDynamicLayoutData(panelItems);

    // Find the first panel item with ct_field === PluginConstants.CT_IMAGE
    const imagePanelItem = this.componentLayout.componentPanels
      .flatMap((panel) => panel.panel_items)
      .find((item) => item.ct_field === PluginConstants.CT_IMAGE);

    if (imagePanelItem) {
      if (this.isComponentBaseView()) {
        this.setDragAndDropList(this.components, this.componentSelected.id);
      }
      imagePanelItem.sub_components_map = this.dropList;
      imagePanelItem.image_height = this.componentSelected.image_height;
      imagePanelItem.image_width = this.componentSelected.image_width;
    }
  }

  processLevelPath(
    path: LevelDetailModel[],
    adjustForHomeLevel: boolean = false,
  ): {
    targetLevel: LevelDetailModel;
    targetIndex: number;
    displayIndex: number;
  } | null {
    if (!path || path.length === 0) return null;

    const targetLevel = path[path.length - 1];
    const targetIndex = path.length - 1;

    let current = targetLevel;
    const fullPath = [...path];
    while (current.children && current.children.length > 0) {
      current = current.children[0];
      fullPath.push(current);
    }

    this.breadcrumbPath = fullPath;

    const displayIndex = adjustForHomeLevel ? targetIndex + 1 : targetIndex;

    this.selectedLevelIndex = displayIndex;
    this.level_detail_selected = targetLevel;

    return { targetLevel, targetIndex, displayIndex };
  }
}
