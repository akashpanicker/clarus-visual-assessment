import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { AlertRule } from './alert.model';

/**
 * Presentational table view of alert rules. Mirrors the rule-card's
 * edit / toggle events so card and table layouts are interchangeable.
 */
@Component({
  selector: 'app-rule-table',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './rule-table.component.html',
})
export class RuleTableComponent {
  @Input() rules: AlertRule[] = [];

  @Output() edit = new EventEmitter<AlertRule>();
  @Output() toggle = new EventEmitter<AlertRule>();

  /** Pulls a value out of the rule's metadata rows by label. */
  metaValue(rule: AlertRule, label: string): string {
    return rule.meta.find((m) => m.label.toLowerCase() === label.toLowerCase())?.value ?? '—';
  }

  trackByRule(_: number, rule: AlertRule): string {
    return rule.id;
  }
}
