import { Component, EventEmitter, Output, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ComponentModel, EquipmentTypeModel } from '@clarus-shared/icue-model';
import { BreadcrumbUtil } from '../util/breadcrumb.util';

@Component({
  selector: 'icue-breadcrumb-overlay',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatTooltipModule],
  templateUrl: './breadcrumb-overlay.component.html',
  styleUrl: './breadcrumb-overlay.component.css',
})
export class BreadcrumbOverlayComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() confirmFilter = new EventEmitter<void>();

  // Filter fields
  equipmentTypeFilter = '';
  componentFilter = '';
  subComponentFilter = '';

  // Temporary selections
  tempSelectedEquipmentType: EquipmentTypeModel | null = null;
  tempSelectedComponent: ComponentModel | null = null;
  tempSelectedSubComponent: ComponentModel | null = null;

  // Subcomponent hierarchy
  tempSubComponents: ComponentModel[] = [];

  // Track expanded nodes in the tree
  expandedNodes: Set<number> = new Set<number>();

  constructor(public breadcrumbUtil: BreadcrumbUtil) {}

  ngOnInit() {
    // Restore previous selection with full breadcrumb path
    this.tempSelectedEquipmentType = this.breadcrumbUtil.selectedEquipmentType || null;
    this.tempSelectedComponent = this.breadcrumbUtil.selectedComponent || null;
    this.tempSelectedSubComponent = this.breadcrumbUtil.selectedSubComponent || null;

    // Load hierarchy if component is already selected
    if (this.tempSelectedComponent) {
      this.loadTempSubComponents(this.tempSelectedComponent.id);

      // Expand all parent nodes in the breadcrumb path
      const breadcrumbChain = this.breadcrumbUtil.getComponentBreadcrumbChain();
      breadcrumbChain.forEach((comp) => {
        this.expandedNodes.add(comp.id);
      });

      // Also expand all ancestors of selected sub-component
      if (this.tempSelectedSubComponent) {
        let current = this.tempSelectedSubComponent;
        while (current && current.parent_id) {
          this.expandedNodes.add(current.parent_id);
          current = this.breadcrumbUtil.components.find((c) => c.id === current.parent_id);
        }
      }
    }
  }

  getFilteredEquipmentTypes(): EquipmentTypeModel[] {
    return (this.breadcrumbUtil.equipmentTypes || []).filter((et) => et.name?.toLowerCase().includes(this.equipmentTypeFilter.toLowerCase() || ''));
  }

  getFilteredComponents(): ComponentModel[] {
    if (!this.breadcrumbUtil.components) return [];

    let comps = this.breadcrumbUtil.components;

    // Filter by equipment type
    if (this.tempSelectedEquipmentType) {
      comps = comps.filter((c) => c.equipment_type_id === this.tempSelectedEquipmentType.id);
    }

    // Filter by search
    if (this.componentFilter) {
      comps = comps.filter((c) => c.tag_number?.toLowerCase().includes(this.componentFilter.toLowerCase()));
    }

    // Only top-level components
    return comps.filter((c) => !c.parent_id || c.parent_id === 0);
  }

  /** SUBCOMPONENT TREE FILTER */
  getFilteredSubComponentsTree(): ComponentModel[] {
    const filterFn = (node: ComponentModel): boolean => {
      const matchesSearch = !this.subComponentFilter || node.tag_number?.toLowerCase().includes(this.subComponentFilter.toLowerCase());
      const matchesType = !this.tempSelectedEquipmentType || node.equipment_type_id === this.tempSelectedEquipmentType.id;
      return matchesSearch && matchesType;
    };

    const filterTree = (nodes: ComponentModel[]): ComponentModel[] => {
      return nodes
        .map((n) => ({
          ...n,
          children: filterTree(n.children || []),
        }))
        .filter((n) => filterFn(n) || (n.children && n.children.length > 0));
    };

    return filterTree(this.tempSubComponents);
  }
  onEquipmentTypeSelect(equipmentType: EquipmentTypeModel) {
    this.tempSelectedEquipmentType = equipmentType;
    this.tempSelectedComponent = null;
    this.tempSelectedSubComponent = null;
    this.tempSubComponents = [];
    this.expandedNodes.clear();
    this.componentFilter = '';
    this.subComponentFilter = '';
  }

  onEquipmentTypeDoubleClick(equipmentType: EquipmentTypeModel) {
    this.onEquipmentTypeSelect(equipmentType);
    this.confirmSelection();
  }

  onComponentSelect(component: ComponentModel) {
    // Find the root component for this selection
    const breadcrumbPath = this.buildComponentPath(component);
    const rootComponent = breadcrumbPath[0];

    this.tempSelectedComponent = rootComponent;
    this.tempSelectedSubComponent = component.id === rootComponent.id ? null : component;
    this.expandedNodes.clear();
    this.subComponentFilter = '';

    // Load tree from root
    this.loadTempSubComponents(rootComponent.id);

    // Expand all nodes in path to selected component
    breadcrumbPath.forEach((comp) => {
      this.expandedNodes.add(comp.id);
    });
  }

  onComponentDoubleClick(component: ComponentModel) {
    this.onComponentSelect(component);
    this.confirmSelection();
  }

  onSubComponentSelect(node: ComponentModel) {
    // Find root component
    const breadcrumbPath = this.buildComponentPath(node);
    const rootComponent = breadcrumbPath[0];

    this.tempSelectedComponent = rootComponent;
    this.tempSelectedSubComponent = node;

    // Expand all ancestors
    let current = node;
    while (current && current.parent_id) {
      this.expandedNodes.add(current.parent_id);
      current = this.breadcrumbUtil.components.find((c) => c.id === current.parent_id);
    }
  }

  onSubComponentDoubleClick(node: ComponentModel) {
    this.onSubComponentSelect(node);
    this.confirmSelection();
  }

  private buildComponentPath(targetComponent: ComponentModel): ComponentModel[] {
    const path: ComponentModel[] = [];
    let current = targetComponent;
    const components = this.breadcrumbUtil.components || [];

    while (current) {
      path.unshift(current);
      if (!current.parent_id || current.parent_id === 0) {
        break;
      }
      current = components.find((c) => c.id === current.parent_id);
    }

    return path;
  }

  toggleExpand(node: ComponentModel) {
    if (this.expandedNodes.has(node.id)) this.expandedNodes.delete(node.id);
    else this.expandedNodes.add(node.id);
  }

  hasChildren(node: ComponentModel): boolean {
    return !!node.children && node.children.length > 0;
  }

  private loadTempSubComponents(parentId: number) {
    const comps = this.breadcrumbUtil.components || [];
    this.tempSubComponents = this.buildTree(comps, parentId);
  }

  private buildTree(flat: ComponentModel[], parentId: number, breadcrumbs: ComponentModel[] = []): ComponentModel[] {
    const children = flat.filter((c) => c.parent_id === parentId);
    return children.map((child) => {
      const crumbs = [...breadcrumbs, child];
      return {
        ...child,
        breadcrumbs: crumbs,
        children: this.buildTree(flat, child.id, crumbs),
      };
    });
  }

  clearFilters() {
    this.equipmentTypeFilter = '';
    this.componentFilter = '';
    this.subComponentFilter = '';
    this.tempSelectedEquipmentType = null;
    this.tempSelectedComponent = null;
    this.tempSelectedSubComponent = null;
    this.tempSubComponents = [];
    this.expandedNodes.clear();
  }

  onClose() {
    this.close.emit();
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    const dropdown = document.querySelector('.component-dropdown') as HTMLElement;
    if (dropdown) {
      const baseOffset = 131;
      dropdown.style.top = `${baseOffset - window.scrollY}px`;
    }
  }

  /** FINALIZE SELECTION **/
  confirmSelection() {
    const bu = this.breadcrumbUtil;
    const isRedirectPrevented = bu.isComponentRedirectPrevented();

    bu.selectedEquipmentType = this.tempSelectedEquipmentType;

    // Determine the actual selection hierarchy
    let targetComponent = this.tempSelectedSubComponent || this.tempSelectedComponent;

    if (targetComponent) {
      // Set component with full breadcrumb path
      const breadcrumbPath = this.buildComponentPath(targetComponent);
      const rootComponent = breadcrumbPath[0];

      bu.selectedComponent = rootComponent;
      bu.selectedSubComponent = breadcrumbPath.length > 1 ? breadcrumbPath[breadcrumbPath.length - 1] : null;
      if (!isRedirectPrevented) {
        bu.componentSelected = targetComponent;
      }

      // Store breadcrumb path for reconstruction
      (targetComponent as any).selectedBreadcrumbPath = breadcrumbPath;

      bu.subComponents = bu.buildComponentTreeFlexible(bu.components, rootComponent, true);
      bu.setDragAndDropList(bu.components, targetComponent.id);
      bu.emitComponentSelectionChange(targetComponent);
    } else if (this.tempSelectedEquipmentType && !this.tempSelectedComponent && bu.isComponentBaseView()) {
      bu.selectedComponent = null;
      bu.componentSelected = null;
      bu.selectedSubComponent = null;
      bu.subComponents = [];
    } else if (bu.isComponentBaseView()) {
      bu.selectedEquipmentType = null;
      bu.selectedComponent = null;
      bu.componentSelected = null;
      bu.selectedSubComponent = null;
      bu.subComponents = [];
    }

    this.confirmFilter.emit();
  }
}
