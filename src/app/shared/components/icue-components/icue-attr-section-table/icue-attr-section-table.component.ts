import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { BmFieldDirective, TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { IcueComponentService } from '../../services/icue-component.service';
import { AdminAttributeSectionModel } from '@clarus-shared/icue-model';
import { AppUtil } from '@clarus-frontend-shared/util';
import { TranslateUtil } from '@clarus-frontend-shared/framework';
import { cloneDeep, sortBy } from 'lodash-es';

@Component({
  selector: 'icue-attr-section-table',
  standalone: true,
  imports: [CommonModule, FormsModule, TableComponent, BmFieldDirective, MatFormFieldModule, MatInputModule, MatSelectModule, DragDropModule],
  templateUrl: './icue-attr-section-table.component.html',
})
export class IcueAttrSectionTableComponent implements OnInit,OnChanges {
  @Input() moduleCode: string;
  @Input() tabOptions: { value: string; label: string }[] = [];

  data: AdminAttributeSectionModel[] = [];
  clonedData: AdminAttributeSectionModel[] = [];
  tableUiModel: TableUiModel;

  trackedFields = ['id', 'sort_order', 'lang_section_label_en', 'lang_section_label_pt', 'tab_key', 'is_active', 'module_code', 'mark_delete'];

  mandatoryFields: string[] = ['id', 'sort_order', 'lang_section_label_en', 'lang_section_label_pt', 'tab_key', 'is_active', 'mark_delete'];

  constructor(
    private compAdminService: IcueComponentService,
    private appUtil: AppUtil,
    private translateUtil: TranslateUtil,
  ) {}

  ngOnInit(): void {
    this.initializeTable();
    this.getSections();
  }

  ngOnChanges(changes: any): void {
    if (changes.moduleCode) {
      this.getSections();
    }
  }

  initializeTable() {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true, document.body.clientHeight - 265);
    const attrsToByePass = ['is_active', 'sort_order'];
    if(!this.tabOptions || !this.tabOptions.length){
      attrsToByePass.push('tab_key');
    }
    this.tableUiModel.setReviewProperties(this.mandatoryFields, 'id', 'I18N_SECTION_ERR', attrsToByePass);
    this.tableUiModel.setTableDrag(true, 'sort_order');
    this.tableUiModel.addTranslateButton();
    this.tableUiModel.setTableFilter(true);
  }

  getSections(): void {
    this.compAdminService.getSections(this.moduleCode).subscribe((resp: any) => {
      if (resp && !resp.Error) {
        this.data = sortBy((resp.List || resp || []).map((s: any) => ({ ...s })), 'sort_order');
        this.clonedData = JSON.parse(JSON.stringify(this.data));
      }
    });
  }

  saveSections(): void {
    const _sections = cloneDeep(sortBy(this.data, 'sort_order'));

    _sections.forEach((s: any) => {
      if (s.mark_delete) s.is_active = false;
      delete s.mark_delete;
      if (!s.module_code) s.module_code = this.moduleCode;
    });

    const modifiedSections = this.appUtil.differenceList(_sections, this.clonedData, this.trackedFields, 'PARTIAL-ALL');

    if (modifiedSections?.length > 0) {
      this.compAdminService.saveSections(modifiedSections).subscribe(() => {
        this.getSections();
      });
    }
  }

  insertCallback(item: any): void {
    const records = this.tableUiModel._records || this.data;
    const maxSort = records.reduce((max: number, s: any) => Math.max(max, s.sort_order || 0), 0);
    item.sort_order = maxSort + 1;
    item.module_code = this.moduleCode;
    item.is_active = true;
    item.tab_key = this.tabOptions.length > 0 ? this.tabOptions[0].value : '';

    // Always push to _records (survives drag-drop reference reassignment)
    this.tableUiModel._records.unshift(item);
    this.data = this.tableUiModel._records;
  }

  async translateSections() {
    const translatedValues = await this.translateUtil.translateItems(this.data, this.clonedData, this.trackedFields);
    if (translatedValues?.length) {
      this.translateUtil.mapTranslatedValues(this.data, translatedValues, this.trackedFields);
    }
  }

  getTabLabel(tabKey: string): string {
    const tab = this.tabOptions.find(t => t.value === tabKey);
    return tab ? tab.label : tabKey;
  }
}
