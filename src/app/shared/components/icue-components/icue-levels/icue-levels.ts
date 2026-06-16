import { CommonModule, Location } from '@angular/common';
import {
  AfterViewInit,
  Component,
  EventEmitter,
  HostListener,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  QueryList,
  SimpleChanges,
  ViewChild,
  ViewChildren,
} from '@angular/core';

import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatMenu, MatMenuModule } from '@angular/material/menu';
import { MatStep, MatStepperModule } from '@angular/material/stepper';
import { LangChangeEvent, TranslateModule, TranslateService } from '@ngx-translate/core';
import { IcueComponentService } from '../../services/icue-component.service';

import { ComponentModel, LevelDetailModel, LevelDTO } from '@clarus-shared/icue-model';
import { BookmarkLevelInfo, HierarchyLevelUtil } from '../util/hierarchy-level.util';

import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { cloneDeep } from 'lodash-es';

@Component({
  selector: 'icue-levels',
  imports: [CommonModule, MatStepperModule, FormsModule, ReactiveFormsModule, TranslateModule, MatMenuModule, MatButtonModule, MatIconModule],
  templateUrl: './icue-levels.html',
  styles: `
  .icue-stepper{
      ::ng-deep {
        .mat-stepper-horizontal-line{
          border-top-width: 1px;
          border-top-style: dashed;
        }

        .mat-step-icon {
          font-size:10px;
          font-weight:700;
          border: 1px solid #9fa7ad;
        }

        .mat-step-icon-selected {
          border: 2px solid white;
          outline: 1px solid #0992c6;
        }
    }
  }
  

.step-title {
  font-weight: bold;
  font-size: 12px;
}

.step-subtitle {
  display: flex;
  align-items: center;
  font-size: 11px;
  font-weight:500;
  cursor: pointer;
}

  `,
})
export class IcueLevelsComponent implements OnInit, OnChanges, AfterViewInit {
  @Input() hasComponentLevel: boolean = true;
  @Input() hasComponentMenu: boolean = true;
  @Input() hasLevelNumber: boolean = true;
  @Input() levelNumber: number;
  @Input() isReadOnly: boolean;
  @Input() disableRoute: boolean = false;
  @Input() isMultiSelect: boolean = false;
  @Input() hideSubtitles: boolean = false;

  @Input() isNewClientSetup: boolean = false;
  @Input() activeOnly: boolean = true;
  @Output() responseCallback = new EventEmitter<any>();
  @Output() levelCallback = new EventEmitter<any>();
  @ViewChildren(MatStep) steps!: QueryList<MatStep>;
  @ViewChild('subtitleMenu') subTitleMenu: MatMenu;
  lang: string = 'en';

  private _formBuilder = inject(FormBuilder);
  levelFormGroup = this._formBuilder.group({});
  isMenuOpen: boolean = false;
  @Input() hideSubtitle: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private icueService: IcueComponentService,
    private translate: TranslateService,
    public levelUtil: HierarchyLevelUtil,
    private location: Location,
  ) {
    this.translate.onLangChange.subscribe((event: LangChangeEvent) => {
      this.lang = event.lang;
    });
  }

  ngOnInit() {
    this.fetchLevels();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isNewClientSetup']) {
      this.fetchLevels();
    }
  }

  ngAfterViewInit(): void {
    const interval = setInterval(() => {
      if (this.levelUtil.levelDtos && this.levelUtil.bookmarkInfo && this.levelUtil.bookmarkInfo.stepper_index > -1) {
        setTimeout(() => {
          if (this.hasLevelNumber) {
            this.levelUtil.stepperIndex = this.levelUtil.bookmarkInfo.stepper_index;
          }
        }, 0);

        // if (this.levelUtil.stepperIndex === this.levelUtil.levelDtos.length) {
        //   const leveDto: LevelDTO = this.levelUtil.levelDtos[this.levelUtil.stepperIndex - 1];

        //   if (leveDto && leveDto.level_detail_selected) {
        //     this.fetchComponents(leveDto.level_detail_selected.id, this.levelUtil.bookmarkInfo.component_id);
        //   }
        // }
      }

      clearInterval(interval);
    }, 500);
  }

  shouldShowSubtitle(levelIndex: number): boolean {
    if (!this.hideSubtitles) return true;
    for (let i = 0; i < levelIndex; i++) {
      const level = this.levelUtil.levelDtos[i];

      const selectedCount = level?.children?.filter((c) => c.is_selected).length || 0;
      if (selectedCount > 1) {
        return false;
      }
    }

    return true;
  }

  fetchLevels() {
    const bookmarkInfo: BookmarkLevelInfo = JSON.parse(localStorage.getItem('icue-bookmark-equipment'));

    this.levelUtil.bookmarkInfo = bookmarkInfo;

    this.icueService.fetchEntities(this.icueService.ADMIN_SETUP_API.hierarchy_level_master, this.isNewClientSetup, this.activeOnly).subscribe((resp: any) => {
      if (resp && resp.List) {
        const levelDtos: LevelDTO[] = resp.List;
        this.levelUtil.levelTrees = [];
        this.levelUtil.levelDtos = [];
        if (levelDtos && levelDtos.length > 0) {
          this.levelUtil.levelTrees = resp.LevelTrees;
          this.levelUtil.levelDtos = levelDtos;

          let isChildReset = true;

          if (bookmarkInfo) {
            this.levelUtil.treeIndex = bookmarkInfo.tree_index || 0;

            if (bookmarkInfo.child_default_map) {
              this.levelUtil.childDefaultMap = bookmarkInfo.child_default_map;
              isChildReset = false;
            }
          }
          this.levelUtil.defineLevelSteppers(true, isChildReset);
          this.levelUtil.renderLevel(levelDtos[0]);
          this.levelUtil.clonedLevelDtos = cloneDeep(this.levelUtil.levelDtos);

          const visibleLevels = this.levelUtil.visibleLevels;

          this.levelUtil.nthLevelIndex = visibleLevels[visibleLevels.length - 1];

          // New Client Setup
          if (this.levelUtil.levelTrees && this.levelUtil.levelTrees.length === 0) {
            levelDtos[0].is_visible = true;
            levelDtos[0].current_level_number = 1;
            levelDtos[0].next_level_number = 2;

            if (this.levelUtil.visibleLevels && this.levelUtil.visibleLevels.length === 0) {
              this.levelUtil.visibleLevels.push(0);
            }
          }
        }
        if (this.responseCallback.observed) {
          this.responseCallback.emit();
        }

        this.route.queryParams.subscribe((params) => {
          // Handle Query Params
          this.handleParamBasedNavigation(params);
        });
      }
    });
  }

  handleParamBasedNavigation(params: any) {
    const { component_id, ref_id } = params;

    if (ref_id) {
      // Find Parent Ids based on ref_id
      const ancestors = this.levelUtil.findParentIds(this.levelUtil.levelTrees, +ref_id, true);
      if (!ancestors || !ancestors.length) {
        return;
      }

      // Set Stepper
      this.levelUtil.setNthStepperByLevelId(ancestors);
      if (!this.levelUtil.bookmarkInfo) {
        this.levelUtil.bookmarkInfo = {};
      }

      if (component_id) {
        this.levelUtil.componentId = +component_id || -1;

        if (this.steps.length > 1) {
          this.levelUtil.stepperIndex = ancestors.length;
        } else {
          this.levelUtil.bookmarkInfo.stepper_index = ancestors.length;
        }
      } else {
        if (this.steps.length > 1) {
          this.levelUtil.stepperIndex = ancestors.length - 1;
          if (ancestors.length === this.levelUtil.visibleLevels.length) {
            // If it is n-Level Fetch N Level Components.
            this.fetchComponents(ancestors[ancestors.length - 1]);
          }
        } else {
          this.levelUtil.bookmarkInfo.stepper_index = ancestors.length - 1;
        }
      }
    }
  }

  selectedIndexChange(_stepperIndex: number) {
    if (this.isReadOnly) {
      return;
    }
    const leveDto: LevelDTO = this.levelUtil.getLevelDetailByStepperIndex(_stepperIndex);

    if (_stepperIndex < this.levelUtil.visibleLevels.length) {
      this.levelUtil.renderLevel(leveDto);
      this.levelUtil.componentId = -1;

      if (!this.disableRoute) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {
            tree_index: this.levelUtil.treeIndex,
            ref_id: leveDto.level_detail_selected.id,
          },
        });
      }
    }

    if (leveDto && leveDto.level_detail_selected && _stepperIndex >= this.levelUtil.visibleLevels.length - 1) {
      this.levelUtil.renderLevel(leveDto);
      this.fetchComponents(leveDto.level_detail_selected.id, this.levelUtil.componentId);
    }

    if (this.responseCallback.observed && !this.levelCallback.observed) {
      this.responseCallback.emit();
    }
  }

  onStepperMenuClick(levelDtoIndex: number, currentLevelDetailIndex: number) {
    this.levelUtil.onLevelChange(levelDtoIndex, currentLevelDetailIndex);
    const visibleLevels = this.levelUtil.visibleLevels;
    this.levelUtil.nthLevelIndex = visibleLevels[visibleLevels.length - 1];
    this.levelUtil.renderLevel(this.levelUtil.levelDtos[levelDtoIndex]);
    this.levelUtil.clonedLevelDtos = cloneDeep(this.levelUtil.levelDtos);

    if (!this.disableRoute) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {
          tree_index: this.levelUtil.treeIndex,
          ref_id: this.levelUtil.levelDtoActive.level_detail_selected.id,
        },
      });
    }

    if (this.responseCallback.observed && !this.levelCallback.observed) {
      this.responseCallback.emit();
    }
    if (
      // In Nth Level Components to be showed as children
      this.levelUtil.levelDtoActive &&
      this.levelUtil.levelDtoActive.level_detail_selected &&
      this.levelUtil.stepperIndex >= this.levelUtil.visibleLevels.length - 1
    ) {
      this.fetchComponents(this.levelUtil.levelDtoActive.level_detail_selected.id);
    }
  }

  fetchComponents(refId: number, componentId: number = -1) {
    this.icueService.fetchComponentsByLevelId(refId, this.isNewClientSetup).subscribe((resp: any) => {
      this.levelUtil.components = [];
      this.levelUtil.subComponents = [];

      if (resp && resp.List) {
        this.levelUtil.components = resp.List;
        // Filter the Parent Components Alone to diplay in menu and admin Landing page
        this.levelUtil.parentComps = this.levelUtil.buildComponentTreeFlexible(this.levelUtil.components);
        this.levelUtil.setDragAndDropList(this.levelUtil.components);

        if (this.levelUtil.components) {
          this.levelUtil.components.forEach((comp) => {
            if (comp.parent_id) {
              const parent = this.levelUtil.components.find((p) => p.id === comp.parent_id);
              comp.parent_tag_number = parent ? parent.tag_number : '-';
            } else {
              comp.parent_tag_number = '-';
            }
          });
        }

        if (componentId && this.levelUtil.components.length > 0) {
          let component = this.levelUtil.components.find((o) => o.id === componentId);
          if (!component) {
            component = this.levelUtil.parentComps[0] || this.levelUtil.componentSelected;
          }

          this.fetchComponentInfo(component);
        }

        if (this.levelCallback.observed) {
          this.levelCallback.emit(this.levelUtil.components);
        }
      }
    });
  }

  fetchComponentInfo(component: ComponentModel, isPdf?: boolean) {
    this.levelUtil.componentSelected = component;
    this.levelUtil.selectedParentComp = this.levelUtil.parentComps.find((c) => c.id === component.id);
    this.levelUtil.subComponents = this.levelUtil.buildComponentTreeFlexible(this.levelUtil.components, this.levelUtil.componentSelected, true);

    if (this.levelUtil.stepperIndex >= this.levelUtil.visibleLevels.length) {
      // Set Drag & Drop List for SubComponents
      const subComponents = this.levelUtil.components.filter((o) => o.parent_id === component.id);
      this.levelUtil.setDragAndDropList(subComponents, this.levelUtil.componentSelected.id);
      if (!this.disableRoute && this.levelUtil.stepperIndex >= this.levelUtil.visibleLevels.length) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {
            stepper_index: this.levelUtil.stepperIndex,
            component_id: component.id,
            ref_id: component.ref_id,
          },
        });
      }
    }

    this.icueService.getCompTemplateByCompId(component.id, isPdf, this.levelUtil.componentSelected.tag_number).subscribe((templateResp: any) => {
      if (templateResp && templateResp.List) {
        this.levelUtil.setComponentLayout(templateResp.List);
      }
    });
  }

  selectEntities(event: any, entity: LevelDetailModel) {
    event.preventDefault();
    entity.is_selected = !entity.is_selected;

    if (this.responseCallback.observed) {
      this.responseCallback.emit();
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleSelectAll(event: KeyboardEvent) {
    if (
      this.isMultiSelect &&
      this.levelUtil.levelIndex !== 0 &&
      this.levelUtil.levelDtoActive?.children?.length > 1 &&
      this.isMenuOpen &&
      event.ctrlKey &&
      event.key.toLowerCase() === 'a'
    ) {
      event.preventDefault();
      this.levelUtil.levelDtoActive?.children?.forEach((ent) => {
        ent.is_selected = true;
      });

      if (this.responseCallback.observed) {
        this.responseCallback.emit();
      }
    }
    this.levelUtil.checkMultiSelectedLevel();
  }

  get selectedEntityNames(): string {
    const selectedEntities = this.levelUtil.levelDtoActive?.children?.filter((ent) => ent.is_selected).map((ent) => ent[`lang_name_${this.lang}`]);

    return selectedEntities?.length ? selectedEntities.join(', ') : '';
  }

  onEntitySelection(levelDtoIndex: number, currentLevelDetailIndex: number) {
    const levelDto: LevelDTO = this.levelUtil.levelDtos[levelDtoIndex];
    let selectedEntities: LevelDetailModel[] = levelDto.children?.filter((ent) => ent.is_selected);
    if (!this.isMultiSelect) {
      // If not multiSelect
      this.onStepperMenuClick(levelDtoIndex, currentLevelDetailIndex);
    } else if (this.isMultiSelect && selectedEntities.length && selectedEntities.length <= 1) {
      // If multiselect & selectedEntities < or = 1
      if (levelDto && levelDto.children && levelDto.children.length > currentLevelDetailIndex) {
        if (levelDtoIndex > 0) {
          levelDto.children[currentLevelDetailIndex].is_selected = !levelDto.children[currentLevelDetailIndex].is_selected;
          if (this.responseCallback.observed && !this.levelCallback.observed) {
            this.responseCallback.emit();
          }
          this.levelUtil.checkMultiSelectedLevel();
        } else {
          levelDto?.children?.forEach((ent) => (ent.is_selected = false)); // Make Every is selected false only level 1 change
          this.onStepperMenuClick(levelDtoIndex, currentLevelDetailIndex);
        }
      }
    } else {
      // If multiselect & selectedEntities > 1
      levelDto.children[currentLevelDetailIndex].is_selected = !levelDto.children[currentLevelDetailIndex].is_selected;
      selectedEntities = levelDto.children?.filter((ent) => ent.is_selected);
      if (selectedEntities.length === 1) {
        const entityIndex = selectedEntities[0].sort_order - 1;
        this.onStepperMenuClick(levelDtoIndex, entityIndex);
      } else {
        // If Current Length > 1
        if (this.responseCallback.observed && !this.levelCallback.observed) {
          this.responseCallback.emit();
        }
      }
    }
  }
}
