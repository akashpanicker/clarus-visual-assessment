import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AttributeOptionModel, ComponentAttributeModel, FieldModel, IcueAttributeModel } from '@clarus-shared/icue-model';
import { TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { TranslateModule } from '@ngx-translate/core';
import { AppUtil, ModuleUiConstants, UiUtil } from '@clarus-frontend-shared/util';
import { FormGroup, FormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { cloneDeep, pick } from 'lodash-es';
import { IcueComponentService } from '../../services/icue-component.service';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateUtil } from '@clarus-frontend-shared/framework';

@Component({
  selector: 'icue-attribute-lovs-popup',
  imports: [CommonModule, TableComponent, TranslateModule, FormsModule, MatInputModule, MatButtonModule, MatTooltipModule],
  templateUrl: './icue-attribute-lovs-popup.component.html',
  styleUrl: './icue-attribute-lovs-popup.component.css',
})
export class IcueAttributeLovsPopupComponent implements OnInit {
  attributeDetail: IcueAttributeModel;
  tableUiModel: TableUiModel;
  moduleCode: string;
  fields: FieldModel[];
  attrs: string[] = [];
  clonedAttribtueDetail: IcueAttributeModel;
  isEdit: boolean = false;
  isReviewed: boolean = false;

  constructor(
    private dialogRef: MatDialogRef<IcueAttributeLovsPopupComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private uiUtil: UiUtil,
    private appUtil: AppUtil,
    private adminService: IcueComponentService,
    private translateUtil: TranslateUtil,
  ) {
    if (data && data.attribute) {
      this.attributeDetail = cloneDeep(data.attribute);
      this.attributeDetail.dropdown_values = this.attributeDetail.dropdown_values ? this.attributeDetail.dropdown_values : [];
      this.clonedAttribtueDetail = cloneDeep(this.attributeDetail);
    }

    if (data && data.moduleCode) {
      this.moduleCode = data.moduleCode;
    }
  }

  ngOnInit(): void {
    this.fields = this.uiUtil.getUiAttributes(ModuleUiConstants.attribute_options);
    this.attrs = this.fields.map((field) => field.field);
    this.initTableModel();
  }

  initTableModel() {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true, this.dialogRef._containerInstance['_elementRef'].nativeElement.clientHeight - 120);
    this.tableUiModel.hideAddButton();
    this.tableUiModel.setTrInApp();
    this.tableUiModel.addTranslateButton();
  }

  insertOption() {
    const attributeOption = new AttributeOptionModel();

    this.attrs.forEach((field) => {
      attributeOption[field] = '';
    });

    attributeOption.display = true;
    attributeOption.is_active = true;

    this.attributeDetail.dropdown_values.unshift(attributeOption);
    this.tableUiModel.filterRecords();
  }

  closePopup() {
    this.dialogRef.close();
  }

  handleEdit() {
    this.isEdit = !this.isEdit;
    if (!this.isEdit) {
      this.attributeDetail.dropdown_values = cloneDeep(this.clonedAttribtueDetail.dropdown_values);
      this.tableUiModel.filterRecords();
    }
  }

  reviewOptions() {
    const dropdownList = cloneDeep(this.attributeDetail.dropdown_values);
    const finalList = this.appUtil.navigationCheck(dropdownList, this.clonedAttribtueDetail.dropdown_values, this.attrs, false, null, 'value');
    if (finalList) {
      this.attributeDetail.dropdown_values = finalList;
      if (finalList.length > 0 && finalList.every((option) => !option.errors?.length)) {
        this.isReviewed = true;
      }
    } else {
      this.attributeDetail = cloneDeep(this.clonedAttribtueDetail);
    }
  }

  deleteOption(row: AttributeOptionModel) {
    const index = this.attributeDetail.dropdown_values.findIndex((item) => item === row);

    if (index !== -1) {
      this.attributeDetail.dropdown_values.splice(index, 1);

      this.clonedAttribtueDetail.dropdown_values = this.clonedAttribtueDetail.dropdown_values.filter((item) => item !== row);

      this.tableUiModel.filterRecords();
    }
  }

  saveOptions() {
    this.appUtil.messageReset();
    const dropdownValues = cloneDeep(this.attributeDetail.dropdown_values);
    const optionChanges = this.appUtil.differenceList(dropdownValues, this.clonedAttribtueDetail.dropdown_values, this.attrs, 'PARTIAL-ALL');
    const isDeleted = dropdownValues.length < this.clonedAttribtueDetail.dropdown_values.length;
    if (optionChanges.length > 0 || isDeleted) {
      const validatAttribute = this.isValidateAttribute();
      if (validatAttribute.isValid) {
        this.attributeDetail.dropdown_values = dropdownValues.map((lov) => pick(lov, this.attrs)) as AttributeOptionModel[];
        const modifiedList = this.appUtil.differenceList([this.attributeDetail], [this.clonedAttribtueDetail], this.data.attributeFields, 'ALL');
        if (modifiedList) {
          this.adminService.saveAttributes(modifiedList).subscribe(() => {
            this.dialogRef.close({ isRefresh: true });
          });
        }
      } else {
        this.appUtil.showMsg(`Please fill all mandatory fields: ${validatAttribute.emptyFields.join(', ')}`);
        this.dialogRef.close({ data: this.attributeDetail });
      }
    } else {
      this.appUtil.showMsg('No Changes');
    }
  }
  isValidateAttribute() {
    const attibuteMandateFields = this.data.attributeFields;

    const skipFields = ['id', 'mark_delete', 'is_visible_on_report', 'lang_report_label_en', 'lang_report_label_pt'];

    const emptyFields = attibuteMandateFields.filter((field) => !skipFields.includes(field) && !this.attributeDetail[field]);

    if (emptyFields.length > 0) {
      return { isValid: false, emptyFields };
    }

    return { isValid: true };
  }

  async translateLabelAttrs() {
    const attrs = this.fields.map((field) => field.field).filter((field) => field.startsWith('lang_'));

    const translatedValues = await this.translateUtil.translateItems(this.attributeDetail.dropdown_values, [], attrs);

    if (translatedValues?.length) {
      this.translateUtil.mapTranslatedValues(this.attributeDetail.dropdown_values, translatedValues, attrs);

      this.tableUiModel.filterRecords();
    }
  }
}
