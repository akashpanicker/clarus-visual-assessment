import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ActivatedRoute } from '@angular/router';
import { TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { BreadcrumbNavigationComponent } from '../breadcrumb-navigation/breadcrumb-navigation.component';
import { BreadcrumbUtil } from '../util/breadcrumb.util';
import { Subscription } from 'rxjs';

export interface ComponentRow {
  id: number;
  levelName: string;
  parent: string;
  subComponent: string;
  equipmentTypeId: number;
  equipmentType: string;
  selected: boolean;
}

export interface ComponentSelectionChangeEvent {
  selectedIds: number[];
  levelId: number | null;
  components: ComponentRow[];
}

@Component({
  selector: 'icue-component-navigation-list',
  standalone: true,
  imports: [CommonModule, FormsModule, MatCheckboxModule, TableComponent, BreadcrumbNavigationComponent],
  templateUrl: './component-navigation-list.component.html',
  styleUrls: ['./component-navigation-list.component.css'],
})
export class ComponentNavigationList implements OnInit, OnChanges, OnDestroy {
  @Input() selectedComponentIds: number[] = [];
  @Input() hasHomeLevel = false;
  @Input() isReadOnly = false;
  @Input() tableHeight = 300;

  @Output() selectionChange = new EventEmitter<ComponentSelectionChangeEvent>();
  @Output() breadcrumbChange = new EventEmitter<void>();

  tableUiModel: TableUiModel;
  components: ComponentRow[] = [];
  clonedComponents: ComponentRow[] = [];
  allSelected = false;
  levelId: number | null = null;

  private subscriptions: Subscription[] = [];
  private filterComponentId: number | null = null;

  constructor(
    public breadcrumbUtil: BreadcrumbUtil,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.initializeTable();
    this.subscribeToRouteParams();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedComponentIds'] && !changes['selectedComponentIds'].firstChange) {
      const newIds: number[] = changes['selectedComponentIds'].currentValue || [];
      // Update existing component rows with new selections
      this.clonedComponents.forEach((comp) => {
        comp.selected = newIds.includes(comp.id);
      });
      this.components.forEach((comp) => {
        comp.selected = newIds.includes(comp.id);
      });
      this.updateAllSelectedState();
      this.sortSelectedToTop();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
  }

  private subscribeToRouteParams(): void {
    const sub = this.route.queryParams.subscribe((params) => {
      this.filterComponentId = params['component_id'] ? +params['component_id'] : null;
      this.applyFilters();
    });
    this.subscriptions.push(sub);
  }

  private initializeTable(): void {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true, this.tableHeight);
    this.tableUiModel.setTableFilter(true);
    this.tableUiModel.hideAddButton();
  }

  onBreadcrumbChange(): void {
    const { components } = this.breadcrumbUtil.getSelectedComponents();
    const selectedLevel = this.breadcrumbUtil.getSelectedLevel();
    this.levelId = selectedLevel.selectedLevel?.id || null;

    // Preserve existing selections
    const existingSelections = [...this.selectedComponentIds];

    this.clonedComponents = this.buildComponentRows(components, existingSelections);
    // Sync selectedComponentIds with actual component row selections
    this.selectedComponentIds = this.clonedComponents.filter((c) => c.selected).map((c) => c.id);
    this.applyFilters();
    this.sortSelectedToTop();
    this.breadcrumbChange.emit();
    this.emitSelectionChange();
  }

  private applyFilters(): void {
    let filtered = [...this.clonedComponents];

    if (this.filterComponentId) {
      const componentIds = this.getComponentHierarchyIds(this.filterComponentId);
      filtered = filtered.filter((c) => componentIds.includes(c.id));
    }

    this.components = filtered;
    this.updateAllSelectedState();
  }

  private getComponentHierarchyIds(componentId: number): number[] {
    return [componentId];
  }

  private buildComponentRows(componentsList: any[], selectedIds: number[]): ComponentRow[] {
    const parentMap = new Map(componentsList.map((c) => [c.id, c]));

    // Build level name cache for each ref_id
    const levelNameCache = new Map<number, string>();

    // Build equipment type name cache
    const equipmentTypeCache = new Map<number, string>();
    const equipmentTypes = this.breadcrumbUtil.equipmentTypes || [];
    equipmentTypes.forEach((et) => {
      equipmentTypeCache.set(et.id, et.name || '-');
    });

    return componentsList.map((comp) => {
      let levelName = levelNameCache.get(comp.ref_id);
      if (levelName === undefined) {
        levelName = this.buildLevelName(comp.ref_id);
        levelNameCache.set(comp.ref_id, levelName);
      }

      const equipmentTypeName = equipmentTypeCache.get(comp.equipment_type_id) || '-';

      return {
        id: comp.id,
        levelName: levelName,
        parent: parentMap.get(comp.parent_id)?.tag_number ?? '-',
        subComponent: comp.tag_number,
        equipmentTypeId: comp.equipment_type_id,
        equipmentType: equipmentTypeName,
        selected: selectedIds.includes(comp.id),
      };
    });
  }

  private buildLevelName(refId: number): string {
    if (!refId) return '-';

    const levelPath = this.breadcrumbUtil.getSelectedLevelById(refId);
    if (!levelPath || levelPath.length === 0) return '-';

    const lastLevel = levelPath[levelPath.length - 1];
    return lastLevel.lang_name_en || '-';
  }

  updateSelection(event: any, comp?: ComponentRow): void {
    if (comp) {
      comp.selected = event.checked;

      const clonedComp = this.clonedComponents.find((c) => c.id === comp.id);
      if (clonedComp) {
        clonedComp.selected = event.checked;
      }
    } else {
      this.components.forEach((c) => {
        c.selected = event.checked;

        const clonedComp = this.clonedComponents.find((cc) => cc.id === c.id);
        if (clonedComp) {
          clonedComp.selected = event.checked;
        }
      });
    }
    this.selectedComponentIds = this.clonedComponents.filter((c) => c.selected).map((c) => c.id);
    this.updateAllSelectedState();
    this.sortSelectedToTop();
    this.emitSelectionChange();
  }

  /**
   * Get count of selected components (dynamically computed)
   */
  get selectedCount(): number {
    return this.selectedComponentIds.length;
  }

  private updateAllSelectedState(): void {
    this.allSelected = this.components.length > 0 && this.components.every((c) => c.selected);
  }

  private sortSelectedToTop(): void {
    this.components.sort((a, b) => {
      if (a.selected && !b.selected) return -1;
      if (!a.selected && b.selected) return 1;
      return a.id - b.id;
    });
  }

  private emitSelectionChange(): void {
    this.selectionChange.emit({
      selectedIds: this.selectedComponentIds,
      levelId: this.levelId,
      components: this.components,
    });
  }

  /**
   * Set selected component IDs programmatically
   * Useful for edit mode where existing selections need to be restored
   */
  setSelectedIds(ids: number[]): void {
    this.selectedComponentIds = ids;
    this.components.forEach((comp) => {
      comp.selected = ids.includes(comp.id);
    });
    this.updateAllSelectedState();
  }

  /**
   * Get currently selected component IDs
   */
  getSelectedIds(): number[] {
    return this.selectedComponentIds;
  }

  /**
   * Get level ID
   */
  getLevelId(): number | null {
    return this.levelId;
  }

  /**
   * Clear all selections
   */
  clearSelections(): void {
    this.selectedComponentIds = [];
    this.components.forEach((comp) => (comp.selected = false));
    this.allSelected = false;
    this.emitSelectionChange();
  }
}
