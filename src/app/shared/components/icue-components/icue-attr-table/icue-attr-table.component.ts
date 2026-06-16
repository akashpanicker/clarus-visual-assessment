import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatTooltipModule } from '@angular/material/tooltip';
import { cloneDeep, sortBy } from 'lodash-es';
import { AdminAttributeModel, AdminAttributeSectionModel, MODULE_CODE } from '@clarus-shared/icue-model';
import { IcueComponentService } from '../../services/icue-component.service';
import { AppUtil } from '@clarus-frontend-shared/util';
import { TranslateUtil } from '@clarus-frontend-shared/framework';
import { TranslateModule } from '@ngx-translate/core';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'icue-attr-table',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableComponent,
    MatSelectModule,
    MatInputModule,
    MatCheckbox,
    MatChipsModule,
    MatIconModule,
    MatTooltipModule,
    TranslateModule,
    DragDropModule,
  ],
  templateUrl: './icue-attr-table.component.html',
  styleUrl: './icue-attr-table.component.css',
})
export class IcueAttrTableComponent implements OnInit {
  data: AdminAttributeModel[] = [];
  clonedData: AdminAttributeModel[] = [];
  sections: AdminAttributeSectionModel[] = [];
  tableUiModel: TableUiModel;
  attributes = [
    'id',
    'sort_order',
    'lang_attribute_label_en',
    'lang_attribute_label_pt',
    'attribute_key',
    'is_visible_on_client',
    'is_active',
    'field_type',
    'is_visible_on_report',
    'attribute_type',
    'mark_delete',
    'module_code',
    'section_id',
    'field_width',
    'is_mandatory',
    'dropdown_values',
    'field_options',
    'is_shipping_manifest'
  ];

  mandatoryFields: string[] = [
    'id',
    'sort_order',
    'lang_attribute_label_en',
    'lang_attribute_label_pt',
    'attribute_key',
    'is_visible_on_client',
    'is_active',
    'field_type',
    'attribute_type',
    'mark_delete',
  ];

  dropDownMandateCheck:string[] = [
    'id',
    'sort_order',
    'lang_attribute_label_en',
    'lang_attribute_label_pt',
    'attribute_key',
    'is_visible_on_client',
    'is_active',
    'field_type',
    'is_visible_on_report',
    'attribute_type',
    'mark_delete',
    'module_code',
    'section_id',
    'dropdown_values',
  ]

  // Temp input for adding new chip options (keyed by id or unique _tempId)
  newOptionInput: Record<string, string> = {};
  private _tempIdCounter = 0;

  @Input() moduleCode: string;

  MODULE_CODE = MODULE_CODE;
  

  constructor(
    private adminService: IcueComponentService,
    private appUtil: AppUtil,
    private translateUtil: TranslateUtil,
    private matDialog: MatDialog
  ) {}

  ngOnInit() {
    this.initializeTable();
    this.getAttributes();
  }

  initializeTable() {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true, document.body.clientHeight - 265);

    // Pass all tracked attributes so review detects changes to any field
    this.tableUiModel.setReviewProperties(this.attributes, 'id', 'I18N_ANOMALY_ERR', [
      'is_visible_on_client',
      'is_visible_on_report',
      'is_active',
      'sort_order',
      'field_options',
      'dropdown_values',
      'attribute_key',
      'section_id',
      'field_width',
      'is_mandatory',
      'module_code',
      'attribute_type',
      'mark_delete',
      'is_shipping_manifest'
    ]);
    this.tableUiModel.setTableDrag(true, 'sort_order');
    this.tableUiModel.addTranslateButton();
    this.tableUiModel.setTableFilter(true);
  }

  getAttributes() {
    this.adminService.getAdminAttributes(this.moduleCode).subscribe((resp: any) => {
      if (resp && !resp.Error) {
        let filteredList = resp.attributes || [];

        this.data = sortBy(filteredList, ['section_id', 'sort_order']);
        this.clonedData = JSON.parse(JSON.stringify(this.data));

        this.sections = resp.sections || [];
      }
    });
  }

  saveAttributes() {
    const _attr = cloneDeep(sortBy(this.data, ['section_id', 'sort_order']));
    this.cleanTempIds(_attr);

    _attr.forEach((attr: any) => {
      if (attr.mark_delete) attr.is_active = false;
      delete attr.mark_delete;

      if (!attr.id) {
        attr.attribute_type = 'CUSTOM';
        // Auto-generate attribute_key from English label
        if (attr.lang_attribute_label_en && !attr.attribute_key) {
          attr.attribute_key = attr.lang_attribute_label_en
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .replace(/\s+/g, '_')
            .replace(/_+/g, '_')
            .replace(/^_|_$/g, '');
        }
      }

      attr.module_code = this.moduleCode;
    });

    const modifiedAttrs = this.appUtil.differenceList(_attr, this.clonedData, this.attributes, 'PARTIAL-ALL');

    if (modifiedAttrs?.length > 0) {
      // Fix field_options: differenceList does recursive object diff on arrays,
      // producing {0: {...}, 1: {...}} instead of a proper array. Replace with full array.
      modifiedAttrs.forEach((attr: any) => {
        if (attr.field_options !== undefined) {
          const fullAttr = _attr.find((a: any) => (attr.id ? a.id === attr.id : a === attr));
          if (fullAttr) {
            attr.field_options = fullAttr.field_options || [];
          }
        }
      });

      this.adminService.saveAdminAttributes(modifiedAttrs).subscribe(() => {
        this.getAttributes();
      });
    }
  }

  async translateAttr() {
    const translatedValues = await this.translateUtil.translateItems(this.data, this.clonedData, this.attributes);

    if (translatedValues?.length) {
      this.translateUtil.mapTranslatedValues(this.data, translatedValues, this.attributes);
    }
  }

  insertLevelCallback(attr: AdminAttributeModel) {
    const records = this.tableUiModel._records || this.data;
    const maxSort = records.reduce((max: number, a: any) => Math.max(max, a.sort_order || 0), 0);
    attr.sort_order = maxSort + 1;
    attr.attribute_type = 'CUSTOM';
    attr.module_code = this.moduleCode;
    attr.is_active = true;

    // Always push to _records (survives drag-drop reference reassignment)
    this.tableUiModel._records.unshift(attr);
    this.data = this.tableUiModel._records as AdminAttributeModel[];
  }

   async openDropdownConfig(attribute: AdminAttributeModel) {
    const { IcueAttributeLovsPopupComponent } = await import('../icue-attribute-lovs-popup/icue-attribute-lovs-popup.component');
    const dialogRef = this.matDialog.open(IcueAttributeLovsPopupComponent, {
      minWidth: '60vw',
      minHeight: '60vh',
      maxHeight: '80vh',
      data: {
        attribute: attribute,
        attributeFields: this.dropDownMandateCheck,
        moduleCode: this.moduleCode,
      },
    });

    dialogRef.afterClosed().subscribe((resp) => {
      if (resp && resp.data) {
        const updatedAttr = resp.data;

        const cleanedDropdownValues = updatedAttr.dropdown_values?.map(
          ({ value, lang_label_en, lang_label_pt }) => ({
            value,
            lang_label_en,
            lang_label_pt,
          })
        );

        const index = this.data.findIndex(
          (item) => item.attribute_key === updatedAttr.attribute_key
        );

        if (index !== -1) {
          this.data[index].dropdown_values = cleanedDropdownValues;
        }
      }

      if (resp && resp.isRefresh) {
        this.getAttributes();
      }
    });
  }

  // ===== Inline chip option helpers =====

  getOptions(item: any): string[] {
    return item.field_options || [];
  }

  getOptionKey(item: any): string {
    if (item.id) return String(item.id);
    if (!item._tempId) item._tempId = 'tmp_' + ++this._tempIdCounter;
    return item._tempId;
  }

  addOption(item: any): void {
    const key = this.getOptionKey(item);
    const label = (this.newOptionInput[key] || '').trim();
    if (!label) return;

    if (!item.field_options) item.field_options = [];
    item.field_options.push(label);
    this.newOptionInput[key] = '';
  }

  removeOption(item: any, index: number): void {
    if (item.field_options) {
      item.field_options.splice(index, 1);
    }
  }

  onOptionKeydown(event: KeyboardEvent, item: any): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addOption(item);
    }
  }

  // Clean _tempId before saving — not a DB column
  private cleanTempIds(list: any[]): void {
    list.forEach((item: any) => delete item._tempId);
  }
}
