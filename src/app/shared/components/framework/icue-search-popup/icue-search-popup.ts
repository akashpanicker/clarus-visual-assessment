import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { BmFieldDirective, TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { FieldModel, LevelConfigModel } from '@clarus-shared/icue-model';
import { LangChangeEvent, TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'icue-search-popup',
  standalone: true,
  imports: [CommonModule, FormsModule, TableComponent, TranslateModule, BmFieldDirective],
  templateUrl: './icue-search-popup.html',
})
export class IcueSearchPopupComponent {
  searchResults: any[] = [];
  tableUiModel: TableUiModel;
  fields: FieldModel[];
  tableHeaders: string[];
  levels: LevelConfigModel[];
  lang: string = 'en';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<IcueSearchPopupComponent>,
    private translate: TranslateService,
  ) {
    this.searchResults = data.searchResults ?? [];
    this.levels = data.levels ?? [];

    this.translate.onLangChange.subscribe((event: LangChangeEvent) => {
      this.lang = event.lang;
    });
  }
  ngOnInit() {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true);
    this.tableUiModel.setTableFilter(true);
    this.tableUiModel.hideAddButton();
  }

  closePopup(): void {
    this.dialogRef.close();
  }

  onTagClick(item: any): void {
    const componentId = item?.component_id;
    if (!componentId) {
      return;
    }

    this.dialogRef.close({ component_id: componentId, ref_id: item.level_n_id });
  }
}
