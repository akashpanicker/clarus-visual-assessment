import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MatCalendarCellClassFunction,
  MatDatepicker,
  MatDatepickerModule,
  MatDateRangeInput,
} from '@angular/material/datepicker';
import { DateAdapter } from '@angular/material/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { forwardRef } from '@angular/core';
@Component({
  selector: 'icue-year-range-picker',
  templateUrl: './year-range-picker.component.html',
  imports: [CommonModule, MatFormFieldModule, MatInputModule, MatDateRangeInput, MatNativeDateModule, FormsModule, MatDatepickerModule],
  styleUrls: ['./year-range-picker.component.css'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => YearRangePickerComponent),
      multi: true,
    },
  ],
})
export class YearRangePickerComponent implements ControlValueAccessor, OnInit, OnDestroy {
  startYearInput: Date | null = null;
  endYearInput: Date | null = null;
  currentYear!: number;
  @Input() minYearDate!: Date;

  private selectingStart = true;
  startYear: number | null = null;
  endYear: number | null = null;

  private onChange = (_: any) => {};
  private onTouched = () => {};
  disabled = false;
  private manualInputSubject = new Subject<void>();

  constructor(private dateAdapter: DateAdapter<Date>) {}

  ngOnInit(): void {
    this.currentYear = this.getCurrentYear();

    this.manualInputSubject.pipe(debounceTime(2000)).subscribe(() => {
      this.emitManualInputChange();
    });
  }
  ngOnDestroy(): void {
    this.manualInputSubject.complete();
  }
  private getCurrentYear(): number {
    return new Date().getFullYear();
  }

  chosenYearHandler(normalizedYear: Date, datepicker: MatDatepicker<any>) {
    const ctrlValue = this.dateAdapter.clone(normalizedYear);

    if (this.selectingStart) {
      this.startYearInput = ctrlValue;
      this.selectingStart = false;
    } else {
      this.endYearInput = ctrlValue;
      this.selectingStart = true;

      const startYear = this.startYearInput?.getFullYear();
      const endYear = this.endYearInput?.getFullYear();

      if (startYear && endYear) {
        this.onChange({ startYear, endYear });
        this.onTouched();
      }
    }

    datepicker.close();
    this.onTouched();
  }

  writeValue(value: { startYear: number; endYear: number } | null): void {
    if (!value) {
      this.startYearInput = null;
      this.endYearInput = null;
      this.selectingStart = true;
      return;
    }

    this.startYearInput = new Date(value.startYear, 0, 1);
    this.endYearInput = new Date(value.endYear, 0, 1);
    this.selectingStart = true;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  yearRangeClass: MatCalendarCellClassFunction<Date> = (cellDate, view) => {
    this.startYear = this.startYearInput ? this.startYearInput.getFullYear() : null;

    this.endYear = this.endYearInput ? this.endYearInput.getFullYear() : null;

    if (view !== 'multi-year' || this.startYear === null) {
      return '';
    }

    const year = cellDate.getFullYear();

    if (this.startYear !== null && this.endYear === null) {
      return year === this.startYear ? 'range-start' : '';
    }

    if (this.startYear !== null && this.endYear !== null) {
      if (year === this.startYear) return 'range-start';
      if (year === this.endYear) return 'range-end';
      if (year > this.startYear && year < this.endYear) return 'range-middle';
    }

    return '';
  };

  get yearRangeLabel(): string {
    const start = this.startYearInput?.getFullYear();
    const end = this.endYearInput?.getFullYear();

    if (start && end) return `${start} - ${end}`;
    if (start) return `${start} - Select end year`;

    return `${this.currentYear} - ${this.currentYear + 4}`;
  }
  onManualInputChange() {
    this.manualInputSubject.next();
  }
  private emitManualInputChange() {
    if (!this.startYearInput || !this.endYearInput) return;

    const startYear = this.startYearInput.getFullYear();
    const endYear = this.endYearInput.getFullYear();

    if (!isNaN(startYear) && !isNaN(endYear)) {
      this.onChange({ startYear, endYear });
      this.onTouched();
    }
  }
}
