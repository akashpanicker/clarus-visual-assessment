import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { ThreatTypeModel } from '@clarus-shared/icue-model';
import { TranslateModule } from '@ngx-translate/core';
 
@Component({
  selector: 'icue-risk-threat-type-popup',
  standalone: true,
  imports: [CommonModule, TableComponent, TranslateModule],
  templateUrl: './risk-threat-type-popup.component.html',
})
export class RiskThreatTypePopupComponent {
  tableUiModel: TableUiModel;
  constructor(
    @Inject(MAT_DIALOG_DATA) public threatList: ThreatTypeModel[],
    private dialogRef: MatDialogRef<RiskThreatTypePopupComponent>
  ) {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true);
    this.tableUiModel.setTableFilter(false);
    this.tableUiModel.hideAddButton();
  }
  closePopup() {
    this.dialogRef.close();
  }
}
 
 