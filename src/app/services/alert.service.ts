import { Injectable } from '@angular/core';
import { Alert, AlertRule, AlertSettings } from '../components/alert-center/alert.model';

/**
 * Provides the Alert Center mock data and the small amount of stateful behaviour
 * the UI needs (acknowledge / dismiss / mark-all-read). Kept in a service so the
 * view components stay presentational and reusable.
 */
@Injectable({ providedIn: 'root' })
export class AlertService {
  private alerts: Alert[] = [
    {
      id: '136',
      color: 'red',
      label: 'ACTION OVERDUE',
      module: 'action',
      type: 'overdue',
      priority: 'critical',
      timestamp: '2 hours ago',
      title: 'Action #136 "Continue CP Survey" is 5 days overdue',
      meta: [
        { icon: 'map-pin', text: 'Gulf of Mexico → Lamina → Process Piping' },
        { icon: 'user', text: 'Assigned to: You' },
        { icon: 'calendar', text: 'Due: Jun 10, 2026' },
      ],
      primaryAction: 'Go to Action',
      secondaryAction: { label: 'Acknowledge', kind: 'acknowledge' },
      status: 'unread',
      group: 'today',
    },
    {
      id: 'kpi-ci',
      color: 'amber',
      label: 'KPI THRESHOLD EXCEEDED',
      module: 'kpi',
      type: 'threshold',
      priority: 'warning',
      timestamp: '4 hours ago',
      title: 'Corrosion Inhibitor Dosage exceeded Amber limit (12.5%)',
      meta: [
        { icon: 'map-pin', text: 'Asset: XTO3' },
        { icon: 'bar-chart-3', text: 'Rule: "Critical KPI Monitoring"' },
        { icon: 'trending-up', text: 'Current: 14.2% | Limit: 12.5%' },
      ],
      primaryAction: 'View KPI',
      secondaryAction: { label: 'Acknowledge', kind: 'acknowledge' },
      status: 'unread',
      group: 'today',
    },
    {
      id: 'insp-gvi',
      color: 'blue',
      label: 'INSPECTION REMINDER',
      module: 'inspection',
      type: 'scheduled',
      priority: 'info',
      timestamp: '6 hours ago',
      title: 'Planned inspection "2026 GVI Campaign" due in 30 days',
      meta: [
        { icon: 'map-pin', text: 'Asset: Lamina Topsides' },
        { icon: 'calendar', text: 'Scheduled: Jul 15, 2026' },
      ],
      primaryAction: 'View Inspection Plan',
      secondaryAction: { label: 'Dismiss', kind: 'dismiss' },
      status: 'unread',
      group: 'today',
    },
    {
      id: 'anom-fj',
      color: 'red',
      label: 'ANOMALY OVERDUE',
      module: 'anomaly',
      type: 'overdue',
      priority: 'critical',
      timestamp: 'Yesterday',
      title: '"FlexJoint Elastomer Defects" target date has passed',
      meta: [
        { icon: 'map-pin', text: 'Daisy Topsides → DA-FJ-01' },
        { icon: 'alert-triangle', text: 'Priority: P2' },
        { icon: 'calendar', text: 'Due: Jun 12, 2026 (3 days overdue)' },
      ],
      primaryAction: 'Go to Anomaly',
      secondaryAction: { label: 'Acknowledge', kind: 'acknowledge' },
      status: 'read',
      group: 'yesterday',
    },
    {
      id: '122',
      color: 'green',
      label: 'ACTION CLOSED',
      module: 'action',
      type: 'manual',
      priority: 'info',
      timestamp: 'Yesterday',
      title: 'Action #122 "Low CP Readings - LA-1-XT-01" was closed by A. Costa',
      meta: [
        { icon: 'map-pin', text: 'Lamina' },
        { icon: 'calendar', text: 'Originally alerted: Jun 10, 2026' },
      ],
      primaryAction: 'View Action',
      status: 'resolved',
      group: 'yesterday',
    },
    {
      id: 'kpi-wave',
      color: 'gray',
      label: 'ACKNOWLEDGED',
      module: 'kpi',
      type: 'threshold',
      priority: 'warning',
      timestamp: '3 days ago',
      title: 'KPI "Wave Height" exceeded Amber limit · Acknowledged by you on Jun 12',
      meta: [],
      primaryAction: 'View KPI',
      status: 'acknowledged',
      group: 'thisWeek',
    },
    {
      id: 'kpi-temp',
      color: 'gray',
      label: 'ACKNOWLEDGED',
      module: 'kpi',
      type: 'threshold',
      priority: 'warning',
      timestamp: '4 days ago',
      title: 'KPI "Riser Temperature" exceeded Amber limit · Acknowledged by you on Jun 11',
      meta: [],
      primaryAction: 'View KPI',
      status: 'acknowledged',
      group: 'thisWeek',
    },
    {
      id: 'act-130',
      color: 'gray',
      label: 'ACKNOWLEDGED',
      module: 'action',
      type: 'overdue',
      priority: 'warning',
      timestamp: '5 days ago',
      title: 'Action #130 "Inspect Anode Bracket" overdue · Acknowledged by you on Jun 10',
      meta: [],
      primaryAction: 'View Action',
      status: 'acknowledged',
      group: 'thisWeek',
    },
    {
      id: 'insp-cvi',
      color: 'gray',
      label: 'ACKNOWLEDGED',
      module: 'inspection',
      type: 'scheduled',
      priority: 'info',
      timestamp: '5 days ago',
      title: 'Inspection "CVI Riser Sweep" reminder · Acknowledged by you on Jun 10',
      meta: [],
      primaryAction: 'View Inspection Plan',
      status: 'acknowledged',
      group: 'thisWeek',
    },
    {
      id: 'kpi-old-1',
      color: 'blue',
      label: 'INSPECTION REMINDER',
      module: 'inspection',
      type: 'scheduled',
      priority: 'info',
      timestamp: '2 weeks ago',
      title: 'Planned inspection "Annual ROV Survey" due in 60 days',
      meta: [
        { icon: 'map-pin', text: 'Asset: Daisy Subsea' },
        { icon: 'calendar', text: 'Scheduled: Aug 20, 2026' },
      ],
      primaryAction: 'View Inspection Plan',
      secondaryAction: { label: 'Dismiss', kind: 'dismiss' },
      status: 'read',
      group: 'older',
    },
    {
      id: 'kpi-old-2',
      color: 'amber',
      label: 'KPI THRESHOLD EXCEEDED',
      module: 'kpi',
      type: 'threshold',
      priority: 'warning',
      timestamp: '3 weeks ago',
      title: 'Sand Production Rate exceeded Amber limit (8.1%)',
      meta: [
        { icon: 'map-pin', text: 'Asset: XTO3' },
        { icon: 'trending-up', text: 'Current: 8.1% | Limit: 7.5%' },
      ],
      primaryAction: 'View KPI',
      secondaryAction: { label: 'Acknowledge', kind: 'acknowledge' },
      status: 'read',
      group: 'older',
    },
  ];

  private rules: AlertRule[] = [
    {
      id: 'rule-1',
      name: 'Critical KPI Monitoring',
      active: true,
      meta: [
        { label: 'Module', value: 'KPI' },
        { label: 'Trigger', value: 'When value exceeds Amber or Red limit' },
        { label: 'KPIs', value: 'Fatigue, Corrosion Inhibitor (2 of 45)' },
        { label: 'Recipients', value: 'Allen Grimes, Cody Johnson' },
        { label: 'Channel', value: 'Email + In-app' },
      ],
      footer: 'Last triggered: Jun 14, 2026 · Triggered 3x this month',
    },
    {
      id: 'rule-2',
      name: 'Overdue Actions Auto-Alert',
      active: true,
      meta: [
        { label: 'Module', value: 'Action' },
        { label: 'Trigger', value: 'When due date passes and status ≠ Closed' },
        { label: 'Scope', value: 'All actions' },
        { label: 'Recipients', value: 'Assigned user (auto)' },
        { label: 'Channel', value: 'Email + In-app' },
      ],
      footer: 'Last triggered: Jun 15, 2026 · 22 currently active',
    },
    {
      id: 'rule-3',
      name: 'Inspection 30-Day Reminder',
      active: true,
      meta: [
        { label: 'Module', value: 'Inspection' },
        { label: 'Trigger', value: '30 days before planned inspection date' },
        { label: 'Also reminds at', value: '15 days, 7 days, 1 day' },
        { label: 'Recipients', value: 'Lamina Engineers (group, 4 members)' },
        { label: 'Channel', value: 'Email' },
      ],
      footer: 'Last triggered: Jun 1, 2026',
    },
    {
      id: 'rule-4',
      name: 'Quarterly Report Reminder',
      active: false,
      meta: [
        { label: 'Module', value: 'Custom' },
        { label: 'Trigger', value: 'Recurring quarterly (15 days before end)' },
        { label: 'Recipients', value: 'All Hub Managers (group)' },
        { label: 'Channel', value: 'Email' },
      ],
      footer: 'Paused since: May 20, 2026',
    },
  ];

  private settings: AlertSettings = {
    inApp: true,
    email: true,
    digest: 'daily',
    modules: [
      { label: 'Action', enabled: true },
      { label: 'Anomaly', enabled: true },
      { label: 'KPI', enabled: true },
      { label: 'Inspection', enabled: true },
      { label: 'Inventory', enabled: false },
      { label: 'SO Planning', enabled: false },
    ],
  };

  getAlerts(): Alert[] {
    return this.alerts;
  }

  getRules(): AlertRule[] {
    return this.rules;
  }

  getSettings(): AlertSettings {
    return this.settings;
  }

  get unreadCount(): number {
    return this.alerts.filter((a) => a.status === 'unread').length;
  }

  get activeRuleCount(): number {
    return this.rules.filter((r) => r.active).length;
  }

  acknowledge(alert: Alert): void {
    alert.status = 'acknowledged';
    alert.color = 'gray';
    alert.label = 'ACKNOWLEDGED';
    alert.secondaryAction = undefined;
  }

  dismiss(alert: Alert): void {
    alert.status = 'read';
    alert.group = 'older';
    alert.secondaryAction = undefined;
  }

  markAllRead(): void {
    this.alerts.forEach((a) => {
      if (a.status === 'unread') {
        a.status = 'read';
      }
    });
  }

  toggleRule(rule: AlertRule): void {
    rule.active = !rule.active;
  }

  /** Adds a newly created rule to the top of the list. */
  addRule(rule: AlertRule): void {
    this.rules.unshift(rule);
  }
}
