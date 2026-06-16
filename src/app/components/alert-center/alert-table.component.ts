import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { Alert, AlertColor, AlertPriority } from './alert.model';

/**
 * Presentational table view of alerts. Mirrors the card view's events
 * (open / acknowledge / dismiss) so the two layouts are interchangeable.
 */
@Component({
  selector: 'app-alert-table',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './alert-table.component.html',
})
export class AlertTableComponent {
  @Input() alerts: Alert[] = [];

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

  accent(alert: Alert): string {
    return this.accentMap[alert.color];
  }

  /** Tailwind classes for the priority pill. */
  priorityClasses(priority: AlertPriority): string {
    switch (priority) {
      case 'critical':
        return 'bg-[#fee2e2] text-[#b91c1c]';
      case 'warning':
        return 'bg-[#fef3c7] text-[#b45309]';
      default:
        return 'bg-[#e6effb] text-[#0861D9]';
    }
  }

  moduleLabel(alert: Alert): string {
    return alert.module.charAt(0).toUpperCase() + alert.module.slice(1);
  }

  trackByAlert(_: number, alert: Alert): string {
    return alert.id;
  }

  onSecondary(alert: Alert, event: Event): void {
    event.stopPropagation();
    if (alert.secondaryAction?.kind === 'acknowledge') {
      this.acknowledge.emit(alert);
    } else {
      this.dismiss.emit(alert);
    }
  }
}
