import { Injectable } from '@angular/core';
import { DynamicLayoutUtil, PluginConstants } from '@clarus-frontend-package/dynamic-layout';
import { ComponentModel, DynamicTemplateModel, LevelDTO, LevelDetailModel, PanelItemModel } from '@clarus-shared/icue-model';
import { cloneDeep } from 'lodash-es';

export interface BookmarkLevelInfo {
  tree_index?: number;

  child_default_map?: {};
  stepper_index?: number;
  component_id?: number;
}

@Injectable({
  providedIn: 'root',
})
export class HierarchyLevelUtil {
  levelTrees: LevelDetailModel[];
  levelSteppers: LevelDTO[] = [];
  levelDtos: LevelDTO[] = [];
  clonedLevelDtos: LevelDTO[] = [];
  treeIndex: number = 0;

  levelDtoActive: LevelDTO;

  stepperIndex: number = 0;

  sourceList: (ComponentModel | LevelDetailModel | any)[] = [];

  dropList: (ComponentModel | LevelDetailModel | any)[] = [];
  parentComps: ComponentModel[]; //Contains only the parent component with children nodes
  components: ComponentModel[];
  componentSelected: ComponentModel;
  componentId: number = -1;
  selectedParentComp: ComponentModel;

  subComponents: ComponentModel[];

  fileName: string;

  clonedDropList: (ComponentModel | LevelDetailModel | any)[] = [];
  threeDFileName: string;

  panelItems: PanelItemModel[];

  componentLayout: DynamicTemplateModel;

  childDefaultMap = {};

  nthLevelIndex = 0;

  bookmarkInfo: BookmarkLevelInfo = {
    tree_index: 0,
    child_default_map: {},
    stepper_index: 0,
    component_id: null,
  };

  constructor(private dynamicLayoutUtil: DynamicLayoutUtil) {}

  visibleLevels: number[] = [];

  levelIndex: number = 0;

  /**
   *
   * @param levelResp - Latest Level Response from DB
   */

  resetLevelSteppers(isChildReset: boolean = false) {
    const levelDtos: LevelDTO[] = this.levelDtos;

    if (this.levelTrees && levelDtos && levelDtos.length > 0) {
      for (let levelIndex = 0; levelIndex < levelDtos.length; levelIndex++) {
        if (isChildReset) {
          this.childDefaultMap[levelIndex] = null;
        }

        const levelDto: LevelDTO = levelDtos[levelIndex];
        levelDto.is_visible = false;

        levelDto.children = [];
        levelDto.current_level_number = null;
        levelDto.next_level_number = null;

        levelDto.level_detail_selected = null;
        levelDto.child_id_selected = this.childDefaultMap[levelIndex];
      }
      levelDtos[0].children = this.levelTrees;
    }
  }

  setNthStepperByLevelId(entityIds: number[]) {
    let entityIndex = 0;

    if (entityIds) {
      for (let index = 0; index < this.levelDtos.length; index++) {
        let parentIndex = this.levelDtos[index].children.findIndex((o) => o.id === entityIds[entityIndex]);

        if (parentIndex > -1) {
          this.onLevelChange(index, parentIndex);
          this.renderLevel(this.levelDtos[index]);
          this.clonedLevelDtos = cloneDeep(this.levelDtos);
          entityIndex++;
        }
      }
    }
  }

  setMultiSelectedEntities(entityIds: number[]): number[] {
  if (entityIds?.length && this.levelDtoActive && this.levelDtoActive.children) {
    this.levelDtoActive.children.forEach((ent) => {
      ent.is_selected = entityIds.includes(ent.id);
    });
  }

  // Return the IDs of selected entities after update
  return this.levelDtoActive?.children
    .filter((ent) => ent.is_selected)
    .map((ent) => ent.id) || [];
}


  defineLevelSteppers(isReset: boolean = false, isChildReset: boolean = false) {
    if (isReset) {
      this.resetLevelSteppers(isChildReset);
    }

    const levelDtos: LevelDTO[] = this.levelDtos;
    if (this.levelTrees && this.levelTrees.length > this.treeIndex && levelDtos && levelDtos.length > 0) {
      let parentInfo: LevelDetailModel = this.levelTrees[this.treeIndex];

      this.visibleLevels = [];

      for (let levelIndex = 0; levelIndex < levelDtos.length; ) {
        const levelDto: LevelDTO = levelDtos[levelIndex];

        this.visibleLevels.push(levelIndex);

        if (levelDto && parentInfo) {
          levelDto.is_visible = true;
          levelDto.current_level_number = parentInfo.current_level_number;
          levelDto.next_level_number = parentInfo.next_level_number;
          levelDto.level_detail_selected = parentInfo;

          levelIndex = parentInfo.next_level_number - 1;

          if (levelIndex > -1 && levelIndex < levelDtos.length) {
            levelDtos[levelIndex].children = parentInfo.children || [];
            levelDtos[levelIndex].prev_level_number = parentInfo.current_level_number;
          }

          // Next Parent Info

          if (parentInfo.children && parentInfo.children.length > 0) {
            if (!levelDto.child_id_selected) {
              levelDto.child_id_selected = parentInfo.children[0].id;
            }

            parentInfo = parentInfo.children.find((o) => o.id === levelDto.child_id_selected);
          } else {
            parentInfo = null;
          }
        } else {
          if (levelDto) {
            levelDto.is_visible = true;
            levelDto.current_level_number = levelIndex + 1;
            levelDto.next_level_number = this.levelDtos.length;
          }
          levelIndex = this.levelDtos.length;
        }
      }
    }
  }

  onLevelChange(levelDtoIndex: number, childrenIndex: number) {
    const levelDto: LevelDTO = this.levelDtos[levelDtoIndex];

    if (levelDto && levelDto.children && levelDto.children.length > childrenIndex) {
      if (levelDtoIndex > 0) {
        const levelIndex = levelDto.prev_level_number - 1;

        this.childDefaultMap[levelIndex] = levelDto.children[childrenIndex].id;

        this.defineLevelSteppers(true);
      } else if (levelDtoIndex === 0) {
        this.treeIndex = childrenIndex;
        this.defineLevelSteppers(true, true);
      }
    }

    this.checkMultiSelectedLevel();
  }

  renderLevel(levelDTO: LevelDTO) {
    this.levelDtoActive = levelDTO;

    this.sourceList = [];
    this.dropList = [];

    let fileName = this.fileName;

    const nextLevelChildren = levelDTO.level_detail_selected?.children || [];

    if (nextLevelChildren) {
      this.sourceList = nextLevelChildren.filter((ld) => !ld.map_x_axis);

      this.dropList = nextLevelChildren
        .filter((ld) => ld.map_x_axis)
        .map((ld) => ({
          ...ld,
          map_font_size: ld.map_font_size || 14,
        }));
    }

    if (levelDTO.level_detail_selected) {
      if (levelDTO.level_detail_selected.image_path) {
        fileName = levelDTO.level_detail_selected.image_path;
      } else {
        fileName = null;
      }

      if (levelDTO.level_detail_selected.three_d_image_path) {
        this.threeDFileName = levelDTO.level_detail_selected.three_d_image_path;
      } else {
        this.threeDFileName = null;
      }
    }

    this.fileName = fileName;
  }

  setDragAndDropList(dragList: (ComponentModel | LevelDetailModel)[], parentId: number = 0) {
    if (dragList) {
      this.sourceList = dragList.filter((ld) => !ld.map_x_axis && ld.parent_id === parentId);

      this.dropList = dragList
        .filter((ld) => ld.map_x_axis && ld.parent_id === parentId)
        .map((ld) => ({
          ...ld,
          map_font_size: ld.map_font_size || 14,
        }));
      this.clonedDropList = cloneDeep(this.dropList);
    }
  }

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

  buildComponentTreeSimple(flat: ComponentModel[], parent: ComponentModel | null = null): ComponentModel[] {
    const parentId = parent ? parent.id : 0;

    const matched = flat.filter((node) => node.parent_id === parentId);

    matched.forEach((node) => {
      node.children = this.buildComponentTreeSimple(flat, node);
    });

    return matched;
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

    return null; // not found
  }

  setComponentLayout(panelItems: PanelItemModel[]) {
    this.panelItems = cloneDeep(panelItems);
    this.componentLayout = this.dynamicLayoutUtil.buildDynamicLayoutData(panelItems);

    // Find the first panel item with ct_field === PluginConstants.CT_IMAGE
    const imagePanelItem = this.componentLayout.componentPanels
      .flatMap((panel) => panel.panel_items)
      .find((item) => item.ct_field === PluginConstants.CT_IMAGE);

    if (imagePanelItem) {
      if(this.stepperIndex > this.visibleLevels.length - 1){
        this.setDragAndDropList(this.components, this.componentSelected.id);
      }
      imagePanelItem.sub_components_map = this.dropList;
      imagePanelItem.image_height = this.componentSelected.image_height;
      imagePanelItem.image_width = this.componentSelected.image_width;
    }
  }

  getLevelDetailByStepperIndex(_stepperIndex?: number) {
    if (_stepperIndex >= 0) {
      this.stepperIndex = _stepperIndex;
    } else {
      _stepperIndex = this.stepperIndex;
    }

    let index = _stepperIndex;

    if (_stepperIndex === this.visibleLevels.length) {
      index = _stepperIndex - 1;
    }

    this.levelIndex = this.visibleLevels[index];
    const leveDto: LevelDTO = this.levelDtos[this.levelIndex];

    return leveDto;
  }

  findParentIds(data: LevelDetailModel[], targetId: number, withRef: boolean = false): number[] | null {
    const helper = (nodes: LevelDetailModel[], path: number[]): number[] | null => {
      for (const node of nodes) {
        if (node.id === targetId) {
          if (withRef) {
            return [...path, targetId];
          }
          return path;
        }

        if (Array.isArray(node.children)) {
          const result = helper(node.children, [...path, node.id]);
          if (result) return result;
        }
      }

      return null;
    };

    return helper(data, []);
  }

  getFullBreadcrumb(componentId: number) {
    const breadcrumbs: { id: number; tag_number: string }[] = [];

    if (!this.components?.length) return breadcrumbs;

    let current = this.components.find((c) => c.id === componentId);

    while (current) {
      breadcrumbs.unshift({
        id: current.id,
        tag_number: current.tag_number,
      });

      if (!current.parent_id) break;

      const parent = this.components.find((c) => c.id === current.parent_id);

      if (!parent) break;

      current = parent;
    }

    return breadcrumbs;
  }

  getParentComponentRecursively(parentCompId: number) {
    const findRootParent = (compId: number) => {
      const comp = this.components.find((c) => c.id === compId);
      if (comp) {
        if (comp.parent_id && comp.parent_id !== 0) {
          return findRootParent(comp.parent_id);
        } else {
          return comp;
        }
      } return null
    };

    return findRootParent(parentCompId);
  }

checkMultiSelectedLevel(){
    this.levelDtoActive.is_multi_selected = this.levelDtoActive?.children?.filter((ent) => ent.is_selected).length > 1;
  }

}
