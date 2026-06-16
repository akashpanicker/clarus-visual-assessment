import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AlertService } from '../../services/alert.service';
import {
  Alert,
  AlertDateGroup,
  AlertRule,
  AlertSettings,
  DigestFrequency,
} from './alert.model';
import { AlertCardComponent } from './alert-card.component';
import { RuleCardComponent } from './rule-card.component';
import { AlertTableComponent } from './alert-table.component';
import { RuleTableComponent } from './rule-table.component';
import { ViewToggleComponent, ViewMode } from './view-toggle.component';
import { CreateRuleModalComponent } from './create-rule-modal/create-rule-modal.component';

type Tab = 'inbox' | 'rules' | 'settings';

interface AlertGroup {
  key: AlertDateGroup;
  label: string;
  alerts: Alert[];
}

@Component({
  selector: 'app-alert-center',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    AlertCardComponent,
    RuleCardComponent,
    AlertTableComponent,
    RuleTableComponent,
    ViewToggleComponent,
    CreateRuleModalComponent,
  ],
  templateUrl: './alert-center.component.html',
  host: {
    class: 'flex-1 flex flex-col overflow-hidden',
  },
})
export class AlertCenterComponent {
  activeTab: Tab = 'inbox';

  // Layout preference per tab (card grid vs. table).
  inboxView: ViewMode = 'card';
  rulesView: ViewMode = 'card';

  isCreateRuleOpen = false;

  // ── Inbox filters ──────────────────────────────────────────────────────────
  filterType = 'all';
  filterModule = 'all';
  filterPriority = 'all';
  filterRead = 'all';

  showOlder = false;
  showPausedRules = true;

  private readonly groupLabels: { key: AlertDateGroup; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
    { key: 'thisWeek', label: 'This Week' },
    { key: 'older', label: 'Older' },
  ];

  constructor(private alertService: AlertService) {}

  // ── Tab badges ───────────────────────────────────────────────────────────
  get unreadCount(): number {
    return this.alertService.unreadCount;
  }

  get activeRuleCount(): number {
    return this.alertService.activeRuleCount;
  }

  setTab(tab: Tab): void {
    this.activeTab = tab;
  }

  // ── Inbox ────────────────────────────────────────────────────────────────
  private get filteredAlerts(): Alert[] {
    return this.alertService.getAlerts().filter((a) => {
      if (this.filterType !== 'all' && a.type !== this.filterType) return false;
      if (this.filterModule !== 'all' && a.module !== this.filterModule) return false;
      if (this.filterPriority !== 'all' && a.priority !== this.filterPriority) return false;
      if (this.filterRead === 'unread' && a.status !== 'unread') return false;
      if (this.filterRead === 'read' && a.status === 'unread') return false;
      return true;
    });
  }

  get alertGroups(): AlertGroup[] {
    const alerts = this.filteredAlerts;
    return this.groupLabels
      .map(({ key, label }) => ({
        key,
        label,
        alerts: alerts.filter((a) => a.group === key),
      }))
      .filter((g) => g.alerts.length > 0);
  }

  get hasAnyAlerts(): boolean {
    return this.filteredAlerts.length > 0;
  }

  /** Flat, ungrouped list for the table layout. */
  get alertRows(): Alert[] {
    return this.filteredAlerts;
  }

  get olderCount(): number {
    return this.filteredAlerts.filter((a) => a.group === 'older').length;
  }

  isOlderGroup(group: AlertGroup): boolean {
    return group.key === 'older';
  }

  trackByAlert(_: number, alert: Alert): string {
    return alert.id;
  }

  onOpenAlert(alert: Alert): void {
    // In the real app this would route to the source item.
    console.log('Navigate to source for alert', alert.id);
  }

  onAcknowledge(alert: Alert): void {
    this.alertService.acknowledge(alert);
  }

  onDismiss(alert: Alert): void {
    this.alertService.dismiss(alert);
  }

  markAllRead(): void {
    this.alertService.markAllRead();
  }

  // ── Rules ────────────────────────────────────────────────────────────────
  get activeRules(): AlertRule[] {
    return this.alertService.getRules().filter((r) => r.active);
  }

  get pausedRules(): AlertRule[] {
    return this.alertService.getRules().filter((r) => !r.active);
  }

  get allRules(): AlertRule[] {
    return this.alertService.getRules();
  }

  get hasRules(): boolean {
    return this.alertService.getRules().length > 0;
  }

  trackByRule(_: number, rule: AlertRule): string {
    return rule.id;
  }

  onToggleRule(rule: AlertRule): void {
    this.alertService.toggleRule(rule);
  }

  onEditRule(rule: AlertRule): void {
    console.log('Edit rule', rule.id);
  }

  // ── Create Rule modal ──────────────────────────────────────────────────────
  openCreateRule(): void {
    this.isCreateRuleOpen = true;
  }

  closeCreateRule(): void {
    this.isCreateRuleOpen = false;
  }

  onRuleCreated(rule: AlertRule): void {
    this.alertService.addRule(rule);
    this.activeTab = 'rules';
  }

  // ── Settings ─────────────────────────────────────────────────────────────
  get settings(): AlertSettings {
    return this.alertService.getSettings();
  }

  setDigest(value: DigestFrequency): void {
    this.settings.digest = value;
  }

  toggleModule(index: number): void {
    const mod = this.settings.modules[index];
    mod.enabled = !mod.enabled;
  }

  savePreferences(): void {
    console.log('Saved preferences', this.settings);
  }
}
