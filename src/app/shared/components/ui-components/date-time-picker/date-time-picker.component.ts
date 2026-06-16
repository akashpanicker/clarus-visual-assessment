import { Component, ViewChild, TemplateRef, ViewContainerRef, forwardRef, Input } from '@angular/core';

import { ControlValueAccessor, NG_VALUE_ACCESSOR, NG_VALIDATORS, Validator, AbstractControl, ValidationErrors } from '@angular/forms';

import { A11yModule } from '@angular/cdk/a11y';

import { Overlay, OverlayRef, OverlayModule } from '@angular/cdk/overlay';
import { TemplatePortal, PortalModule } from '@angular/cdk/portal';

import { MatCalendar, MatDatepickerToggle } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { provideNativeDateAdapter } from '@angular/material/core';

@Component({
  selector: 'icue-date-time-picker',
  standalone: true,
  providers: [
    provideNativeDateAdapter(),
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DateTimePickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DateTimePickerComponent),
      multi: true,
    },
  ],
  imports: [
    CommonModule,
    FormsModule,
    OverlayModule,
    PortalModule,
    MatCalendar,
    MatInputModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIcon,
    A11yModule,
    MatDatepickerToggle,
    MatSelectModule,
    TranslateModule
  ],
  templateUrl: './date-time-picker.component.html',
  styleUrls: ['./date-time-picker.component.scss'],
})
export class DateTimePickerComponent implements ControlValueAccessor, Validator {
  @ViewChild('pickerTemplate') pickerTemplate!: TemplateRef<any>;

  /* =======================
     Inputs
     ======================= */

  @Input() min?: Date;
  @Input() max?: Date;
  @Input() disableWeekends = false;
  @Input() label: string = 'Select Date & Time';
  @Input() disabled: boolean = false;

  /* =======================
     State
     ======================= */

  selectedDate: Date | null = null;

  hour12 = 12;
  minutes = 0;
  meridian: 'AM' | 'PM' = 'AM';

  private overlayRef!: OverlayRef;

  /* =======================
     CVA callbacks
     ======================= */

  private onChange: (value: Date | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(
    private overlay: Overlay,
    private viewContainerRef: ViewContainerRef,
  ) {}

  /* =======================
     Overlay
     ======================= */

  openPicker() {
    if (this.disabled) return;

    if (!this.overlayRef) {
      this.overlayRef = this.overlay.create({
        hasBackdrop: true,
        backdropClass: 'cdk-overlay-transparent-backdrop',
        positionStrategy: this.overlay.position().global().centerHorizontally().centerVertically(),
      });

      this.overlayRef.backdropClick().subscribe(() => this.close());
    }

    this.overlayRef.attach(new TemplatePortal(this.pickerTemplate, this.viewContainerRef));
  }

  close() {
    this.overlayRef.detach();
    this.onTouched();
  }

  /* =======================
     Date & Time handling
     ======================= */

  onDateChange(date: Date) {
    this.selectedDate = date;
    this.emitValue();
  }

  emitValue() {
    if (!this.selectedDate) return;

    const hours24 = this.to24Hour(this.hour12, this.meridian);

    const dateTime = new Date(this.selectedDate);
    dateTime.setHours(hours24, this.minutes, 0, 0);

    this.onChange(dateTime);
  }

  to24Hour(hour: number, meridian: 'AM' | 'PM'): number {
    if (meridian === 'AM') return hour === 12 ? 0 : hour;
    return hour === 12 ? 12 : hour + 12;
  }

  /* =======================
     Calendar filtering
     ======================= */

  dateFilter = (date: Date | null): boolean => {
    if (!date) return false;

    if (this.disableWeekends) {
      const day = date.getDay();
      if (day === 0 || day === 6) return false;
    }

    return true;
  };

  /* =======================
     CVA implementation
     ======================= */

  writeValue(value: Date | null): void {
    if (!value) return;

    this.selectedDate = new Date(value);
    this.minutes = this.selectedDate.getMinutes();

    const h = this.selectedDate.getHours();
    this.meridian = h >= 12 ? 'PM' : 'AM';
    this.hour12 = h % 12 || 12;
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

  /* =======================
     Validator
     ======================= */

  validate(_: AbstractControl): ValidationErrors | null {
    if (!this.selectedDate) return null;

    const value = new Date(this.selectedDate);
    value.setHours(this.to24Hour(this.hour12, this.meridian), this.minutes, 0, 0);

    if (this.min && value < this.min) {
      return { minDateTime: true };
    }

    if (this.max && value > this.max) {
      return { maxDateTime: true };
    }

    return null;
  }

  /* =======================
     Display
     ======================= */

  validateHour() {
    if (this.hour12 < 1) this.hour12 = 1;
    if (this.hour12 > 12) this.hour12 = 12;
  }

  validateMinutes() {
    if (this.minutes < 0) this.minutes = 0;
    if (this.minutes > 59) this.minutes = 59;
  }

  get displayValue(): string {
    if (!this.selectedDate) return '';
    return new Date(this.selectedDate.setHours(this.to24Hour(this.hour12, this.meridian), this.minutes)).toLocaleString();
  }
}
