import { CommonModule } from '@angular/common';
import { Component, forwardRef, Input, OnInit } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { ComponentModel } from '@clarus-shared/icue-model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'icue-component-selection',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, MatCheckboxModule, TableComponent],
  templateUrl: './component-selection.component.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ComponentSelectionComponent),
      multi: true,
    },
  ],
})
export class ComponentSelectionComponent implements ControlValueAccessor, OnInit {
  @Input() components: ComponentModel[] = [];

  tableUiModel: TableUiModel;
  selectedComponentIds: number[] = [];
  allSelected = false;
  disabled = false;
  @Input() tableHeight: number = 350;

  /** CVA callbacks */
  private onChange: (value: number[]) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {}

  ngOnInit(): void {
    this.initializeTables();
  }

  private initializeTables(): void {
    this.tableUiModel = new TableUiModel();
    this.tableUiModel.setAllProperties(true, this.tableHeight);
    this.tableUiModel.hideAddButton();
  }

  /* ---------------- CVA METHODS ---------------- */

  writeValue(value: number[] | null): void {
    this.selectedComponentIds = value ?? [];

    this.components.forEach((c) => (c.is_selected = this.selectedComponentIds.includes(c.id)));

    this.allSelected = this.components.length > 0 && this.components.every((c) => c.is_selected);
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  /* ---------------- UI HANDLERS ---------------- */

  updateSelection(event: any, comp?: ComponentModel) {
    if (this.disabled) return;

    if (comp) {
      comp.is_selected = event.checked;
    } else {
      this.components.forEach((c) => {
        if (c['display']) {
          c.is_selected = event.checked;
        }
      });
    }

    this.selectedComponentIds = this.components.filter((c) => c.is_selected).map((c) => c.id);

    this.allSelected = this.components.length > 0 && this.components.every((c) => c.is_selected);

    this.onChange(this.selectedComponentIds);
    this.onTouched();
  }

  reset() {
    this.components.forEach((c) => (c.is_selected = false));
    this.selectedComponentIds = [];
    this.allSelected = false;

    this.onChange([]);
    this.onTouched();
  }
}
