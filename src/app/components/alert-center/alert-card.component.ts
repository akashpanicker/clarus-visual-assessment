import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { Alert, AlertColor } from './alert.model';

/**
 * Presentational alert card. Emits intent events (open / acknowledge / dismiss)
 * and leaves all state mutation to the parent so the card stays reusable.
 */
@Component({
  selector: 'app-alert-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div
      (click)="open.emit(alert)"
      class="group relative w-full rounded-[8px] border border-[#e5e7eb] cursor-pointer transition-all duration-200 overflow-hidden hover:shadow-md hover:border-[#d1d5db]"
      [class.shadow-sm]="alert.status === 'unread'"
      [style.background]="cardBg"
    >
      <!-- Left color border -->
      <div class="absolute left-0 top-0 bottom-0 w-1" [style.background]="accent"></div>

      <div class="pl-5 pr-5 py-3 transition-colors group-hover:bg-black/[0.015]">
        <!-- Title row -->
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2 min-w-0">
            <!-- Unread blue dot -->
            <span
              *ngIf="alert.status === 'unread'"
              class="w-2 h-2 rounded-full bg-[#0861D9] shrink-0"
            ></span>
            <span
              class="text-[12px] font-semibold uppercase tracking-[0.4px] whitespace-nowrap flex items-center gap-1"
              [style.color]="accent"
            >
              {{ alert.label }}
              <lucide-icon
                *ngIf="alert.status === 'resolved'"
                name="check-circle-2"
                [size]="13"
                [strokeWidth]="2.5"
              ></lucide-icon>
              <lucide-icon
                *ngIf="alert.status === 'acknowledged'"
                name="check"
                [size]="13"
                [strokeWidth]="3"
              ></lucide-icon>
            </span>
          </div>
          <span class="text-[12px] text-[#9ca3af] whitespace-nowrap shrink-0">{{ alert.timestamp }}</span>
        </div>

        <!-- Body -->
        <p
          class="mt-2 text-[14px] leading-[1.4] max-w-[640px]"
          [class.font-semibold]="alert.status === 'unread'"
          [style.color]="bodyColor"
        >
          {{ alert.title }}
        </p>

        <!-- Metadata (single line) -->
        <div *ngIf="alert.meta.length" class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <div *ngFor="let m of alert.meta" class="flex items-center gap-1.5 text-[13px] text-[#6b7280]">
            <lucide-icon [name]="m.icon" [size]="14" [strokeWidth]="1.75" class="shrink-0 text-[#9ca3af]"></lucide-icon>
            <span>{{ m.text }}</span>
          </div>
        </div>

        <!-- Actions -->
        <div
          *ngIf="alert.primaryAction || alert.secondaryAction"
          class="mt-3 flex items-center justify-start gap-3"
        >
          <button
            *ngIf="alert.primaryAction"
            (click)="open.emit(alert); $event.stopPropagation()"
            class="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold rounded-[6px] border border-[#0861D9] text-[#0861D9] bg-white hover:bg-[#e6effb] transition-colors"
          >
            {{ alert.primaryAction }}
          </button>
          <button
            *ngIf="alert.secondaryAction"
            (click)="onSecondary($event)"
            class="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold rounded-[6px] border border-[#dfdfdf] text-[#6b7280] bg-white hover:bg-gray-50 hover:border-[#cecece] transition-colors"
          >
            {{ alert.secondaryAction.label }}
            <lucide-icon
              [name]="alert.secondaryAction.kind === 'acknowledge' ? 'check' : 'x'"
              [size]="14"
              [strokeWidth]="2.5"
            ></lucide-icon>
          </button>
        </div>
      </div>
    </div>
  `,
})
export class AlertCardComponent {
  @Input({ required: true }) alert!: Alert;

  @Output() open = new EventEmitter<Alert>();
  @Output() acknowledge = new EventEmitter<Alert>();
  @Output() dismiss = new EventEmitter<Alert>();

  private accentMap: Record<AlertColor, string> = {
    red: '#DC2626',
    amber: '#D97706',
    blue: '#0861D9',
    green: '#16A34A',
    gray: '#6B7280',
  };

  get accent(): string {
    return this.accentMap[this.alert.color];
  }

  get cardBg(): string {
    switch (this.alert.status) {
      case 'acknowledged':
        return '#F9FAFB';
      case 'resolved':
        return '#F0FDF4';
      default:
        return '#FFFFFF';
    }
  }

  get bodyColor(): string {
    switch (this.alert.status) {
      case 'read':
        return '#4b5563';
      case 'acknowledged':
        return '#6b7280';
      default:
        return '#0a2440';
    }
  }

  onSecondary(event: Event): void {
    event.stopPropagation();
    if (this.alert.secondaryAction?.kind === 'acknowledge') {
      this.acknowledge.emit(this.alert);
    } else {
      this.dismiss.emit(this.alert);
    }
  }
}
