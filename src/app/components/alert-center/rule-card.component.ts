import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { AlertRule } from './alert.model';

/** Presentational alert-rule card with Edit and Pause/Resume controls. */
@Component({
  selector: 'app-rule-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div
      class="w-full bg-white border border-[#dfdfdf] rounded-[8px] p-4 transition-shadow hover:shadow-md"
    >
      <!-- Header -->
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <span
            *ngIf="rule.active"
            class="w-2.5 h-2.5 rounded-full bg-[#16A34A] shrink-0"
            title="Active"
          ></span>
          <lucide-icon
            *ngIf="!rule.active"
            name="pause"
            [size]="14"
            [strokeWidth]="2"
            class="text-[#9ca3af] shrink-0"
          ></lucide-icon>
          <h3 class="text-[16px] font-semibold text-[#0a2440] truncate">{{ rule.name }}</h3>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button
            (click)="edit.emit(rule)"
            class="px-2.5 py-1 text-[13px] font-semibold text-[#0861D9] hover:bg-[#e6effb] rounded-[5px] transition-colors"
          >
            Edit
          </button>
          <button
            (click)="toggle.emit(rule)"
            [title]="rule.active ? 'Pause rule' : 'Resume rule'"
            class="p-1.5 rounded-[5px] text-[#6b7280] hover:bg-gray-100 transition-colors"
          >
            <lucide-icon [name]="rule.active ? 'pause' : 'play'" [size]="16" [strokeWidth]="2"></lucide-icon>
          </button>
        </div>
      </div>

      <!-- Metadata rows -->
      <div class="mt-3 flex flex-col gap-1.5">
        <div *ngFor="let m of rule.meta" class="flex items-start gap-2 text-[13px]">
          <span class="text-[#6c757d] min-w-[110px] shrink-0">{{ m.label }}:</span>
          <span class="text-[#0a2440]">{{ m.value }}</span>
        </div>
      </div>

      <!-- Footer -->
      <div class="mt-3 pt-3 border-t border-[#f1f3f5] text-[12px] text-[#9ca3af]">
        {{ rule.footer }}
      </div>
    </div>
  `,
})
export class RuleCardComponent {
  @Input({ required: true }) rule!: AlertRule;

  @Output() edit = new EventEmitter<AlertRule>();
  @Output() toggle = new EventEmitter<AlertRule>();
}
