import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatNativeDateModule, provideNativeDateAdapter } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCalendarCellClassFunction, MatCalendarView, MatDatepickerModule } from '@angular/material/datepicker';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'icue-year-picker',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
  ],
  templateUrl: './year-picker.component.html',
  styleUrls: ['./year-picker.component.css'],
  providers: [provideNativeDateAdapter()],
})
export class YearPickerComponent {
  startYear: number | null = null;
  endYear: number | null = null;

  @Input() initialRange?: {
    startYear: number;
    endYear: number;
  };

  @Output() yearRangeChange = new EventEmitter<{ startYear: number; endYear: number }>();

  ngOnInit() {
    if (this.initialRange) {
      this.startYear = this.initialRange.startYear;
      this.endYear = this.initialRange.endYear;
    }
  }

  onYearSelected(date: Date) {
    const year = date.getFullYear();

    if (this.startYear === null || this.endYear !== null) {
      this.startYear = year;
      this.endYear = null;
      return;
    }

    this.endYear = year;

    if (this.startYear > this.endYear) {
      [this.startYear, this.endYear] = [this.endYear, this.startYear];
    }

    this.yearRangeChange.emit({
      startYear: this.startYear,
      endYear: this.endYear,
    });
  }
  yearRangeClass: MatCalendarCellClassFunction<Date> = (cellDate, view) => {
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

  forceMultiYear(view: MatCalendarView) {
    if (view !== 'multi-year') {
      setTimeout(() => {
        const buttons = document.querySelectorAll('button.mat-calendar-period-button');
        buttons.forEach((b) => (b as HTMLElement).click());
      });
    }
  }

  get pickerLabel(): string {
    if (this.startYear !== null && this.endYear !== null) {
      return `${this.startYear} - ${this.endYear}`;
    }

    if (this.startYear === null) {
      return 'Select start year';
    }

    return 'Select end year';
  }

  clearRange() {
    this.startYear = null;
    this.endYear = null;

    this.yearRangeChange.emit({
      startYear: null,
      endYear: null,
    });

    this.yearRangeClass(null,null)

    return 'Select start year';
  }
}
