// ── Alert Center domain models ──────────────────────────────────────────────

export type AlertColor = 'red' | 'amber' | 'blue' | 'green' | 'gray';
export type AlertType = 'overdue' | 'threshold' | 'scheduled' | 'manual';
export type AlertModule = 'action' | 'anomaly' | 'kpi' | 'inspection';
export type AlertPriority = 'critical' | 'warning' | 'info';
export type AlertStatus = 'unread' | 'read' | 'acknowledged' | 'resolved';
export type AlertDateGroup = 'today' | 'yesterday' | 'thisWeek' | 'older';

/** A single metadata row inside an alert card (icon + text). */
export interface AlertMeta {
  /** Lucide icon name. */
  icon: string;
  text: string;
}

/** Bottom-right action button on an alert card. */
export interface AlertAction {
  label: string;
  /** 'acknowledge' / 'dismiss' render as the gray secondary button. */
  kind: 'acknowledge' | 'dismiss';
}

export interface Alert {
  id: string;
  color: AlertColor;
  /** Uppercase module + type label, e.g. "ACTION OVERDUE". */
  label: string;
  module: AlertModule;
  type: AlertType;
  priority: AlertPriority;
  /** Relative time, e.g. "2 hours ago". */
  timestamp: string;
  title: string;
  meta: AlertMeta[];
  /** Blue "Go to …" text button. */
  primaryAction?: string;
  /** Gray outlined acknowledge/dismiss button. */
  secondaryAction?: AlertAction;
  status: AlertStatus;
  group: AlertDateGroup;
}

// ── Rules ───────────────────────────────────────────────────────────────────

export interface RuleMeta {
  label: string;
  value: string;
}

export interface AlertRule {
  id: string;
  name: string;
  active: boolean;
  meta: RuleMeta[];
  /** Small gray footer line, e.g. "Last triggered: Jun 14, 2026 · …". */
  footer: string;
}

// ── Settings ────────────────────────────────────────────────────────────────

export type DigestFrequency = 'immediate' | 'daily' | 'weekly';

export interface ModulePreference {
  label: string;
  enabled: boolean;
}

export interface AlertSettings {
  inApp: boolean;
  email: boolean;
  digest: DigestFrequency;
  modules: ModulePreference[];
}
