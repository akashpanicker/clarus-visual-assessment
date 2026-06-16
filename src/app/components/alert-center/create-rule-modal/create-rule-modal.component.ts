import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AlertRule, RuleMeta } from '../alert.model';

interface ModuleOption {
  id: string;
  name: string;
  icon: string;
  desc: string;
}

interface UserGroup {
  name: string;
  members: number;
}

type ModuleGroup = 'actionLike' | 'kpi' | 'inspection';

@Component({
  selector: 'app-create-rule-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, LucideAngularModule],
  templateUrl: './create-rule-modal.component.html',
  styleUrls: ['./create-rule-modal.component.css'],
})
export class CreateRuleModalComponent implements OnChanges {
  @Input() isOpen = false;

  @Output() closed = new EventEmitter<void>();
  @Output() ruleCreated = new EventEmitter<AlertRule>();

  @ViewChild('panel') panel?: ElementRef<HTMLElement>;

  // ── Step / flow state ──────────────────────────────────────────────────────
  currentStep = 1;
  /** Direction the step content slides in from. */
  slideDir: 'right' | 'left' = 'right';
  /** Per-step flag — errors only show after the user tries to advance. */
  triedNext = false;
  isSaving = false;
  isSuccess = false;

  // ── Reference data ─────────────────────────────────────────────────────────
  readonly modules: ModuleOption[] = [
    { id: 'action', name: 'Action', icon: 'zap', desc: 'Overdue tracking' },
    { id: 'anomaly', name: 'Anomaly', icon: 'alert-triangle', desc: 'Overdue / Priority' },
    { id: 'kpi', name: 'KPI', icon: 'bar-chart-3', desc: 'Threshold monitoring' },
    { id: 'inspection', name: 'Inspection', icon: 'search', desc: 'Scheduled reminders' },
    { id: 'inventory', name: 'Inventory', icon: 'package', desc: 'Stock alerts' },
    { id: 'so_planning', name: 'SO Planning', icon: 'anchor', desc: 'Activity reminders' },
  ];

  readonly steps = [
    { n: 1, label: 'Module' },
    { n: 2, label: 'Trigger' },
    { n: 3, label: 'Recipients' },
  ];

  readonly statusOptions = ['Open', 'In Progress', 'Closed', 'Overdue'];
  readonly availableUsers = ['Allen Grimes', 'A. Costa', 'Cody Johnson', 'Sarah Smith'];
  readonly availableGroups: UserGroup[] = [
    { name: 'Lamina Engineers', members: 4 },
    { name: 'Gulf of Mexico Team', members: 6 },
    { name: 'All Hub Managers', members: 3 },
  ];
  readonly availableKpis = [
    'Fatigue',
    'Corrosion Inhibitor',
    'Wave Height',
    'Riser Temperature',
    'Sand Production Rate',
  ];
  readonly assetOptions = ['XTO3', 'Lamina Topsides', 'Daisy Subsea', 'Daisy Topsides'];

  // ── Selections held outside the FormGroup (arrays / dropdown UI) ────────────
  recipientUsers: string[] = [];
  specificKpis: string[] = [];
  isUserDropdownOpen = false;
  isKpiDropdownOpen = false;
  kpiSearch = '';

  form: FormGroup;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      module: ['', Validators.required],
      // Step 2 — action / anomaly / inventory / so-planning
      triggerType: [''],
      daysBefore: [7],
      statusChange: [''],
      scope: ['all'],
      scopeUser: [''],
      scopeAsset: [''],
      // Step 2 — KPI
      kpiTrigger: [''],
      kpiSelection: ['all'],
      kpiAsset: ['all'],
      // Step 2 — inspection
      inspectionTrigger: [''],
      inspectionDays: [30],
      remind15: [true],
      remind7: [true],
      remind1: [true],
      // Step 3
      ruleName: ['', Validators.required],
      recipientType: ['user'],
      recipientGroup: [''],
      channelInApp: [true],
      channelEmail: [true],
      message: [''],
      active: [true],
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.reset();
      // Move focus into the dialog once it has rendered.
      setTimeout(() => this.focusFirst(), 0);
    }
  }

  // ── Keyboard handling ──────────────────────────────────────────────────────
  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  private focusable(): HTMLElement[] {
    if (!this.panel) return [];
    const selector =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(this.panel.nativeElement.querySelectorAll<HTMLElement>(selector)).filter(
      (el) => el.offsetParent !== null,
    );
  }

  private focusFirst(): void {
    this.focusable()[0]?.focus();
  }

  private trapFocus(event: KeyboardEvent): void {
    const items = this.focusable();
    if (items.length === 0) return;

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // ── Module group helpers ───────────────────────────────────────────────────
  get moduleGroup(): ModuleGroup {
    const m = this.form.value.module;
    if (m === 'kpi') return 'kpi';
    if (m === 'inspection') return 'inspection';
    return 'actionLike';
  }

  get selectedModuleName(): string {
    return this.modules.find((m) => m.id === this.form.value.module)?.name ?? '';
  }

  selectModule(id: string): void {
    this.form.patchValue({ module: id });
  }

  // ── Recipient helpers ──────────────────────────────────────────────────────
  initials(name: string): string {
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const second = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + second).toUpperCase();
  }

  toggleUser(user: string): void {
    const i = this.recipientUsers.indexOf(user);
    if (i > -1) this.recipientUsers.splice(i, 1);
    else this.recipientUsers.push(user);
  }

  removeUser(user: string, event: Event): void {
    event.stopPropagation();
    const i = this.recipientUsers.indexOf(user);
    if (i > -1) this.recipientUsers.splice(i, 1);
  }

  get groupMembers(): number {
    return this.availableGroups.find((g) => g.name === this.form.value.recipientGroup)?.members ?? 0;
  }

  // ── KPI multi-select helpers ───────────────────────────────────────────────
  get filteredKpis(): string[] {
    const q = this.kpiSearch.trim().toLowerCase();
    return q ? this.availableKpis.filter((k) => k.toLowerCase().includes(q)) : this.availableKpis;
  }

  toggleKpi(kpi: string): void {
    const i = this.specificKpis.indexOf(kpi);
    if (i > -1) this.specificKpis.splice(i, 1);
    else this.specificKpis.push(kpi);
  }

  removeKpi(kpi: string, event: Event): void {
    event.stopPropagation();
    const i = this.specificKpis.indexOf(kpi);
    if (i > -1) this.specificKpis.splice(i, 1);
  }

  // ── Validation ─────────────────────────────────────────────────────────────
  private isPositiveInt(value: any): boolean {
    const n = Number(value);
    return Number.isInteger(n) && n > 0;
  }

  get step2Valid(): boolean {
    const v = this.form.value;
    if (this.moduleGroup === 'actionLike') {
      if (!v.triggerType) return false;
      if (v.triggerType === 'days_before' && !this.isPositiveInt(v.daysBefore)) return false;
      if (v.triggerType === 'status_change' && !v.statusChange) return false;
      if (!v.scope) return false;
      if (v.scope === 'user' && !v.scopeUser) return false;
      if (v.scope === 'asset' && !v.scopeAsset) return false;
      return true;
    }
    if (this.moduleGroup === 'kpi') {
      if (!v.kpiTrigger) return false;
      if (!v.kpiSelection) return false;
      if (v.kpiSelection === 'specific' && this.specificKpis.length === 0) return false;
      return true;
    }
    // inspection
    if (!v.inspectionTrigger) return false;
    if (v.inspectionTrigger === 'days_before' && !this.isPositiveInt(v.inspectionDays)) return false;
    return true;
  }

  get hasRecipient(): boolean {
    const v = this.form.value;
    if (this.recipientUsers.length > 0) return true;
    return v.recipientType === 'group' && !!v.recipientGroup;
  }

  get hasChannel(): boolean {
    const v = this.form.value;
    return !!v.channelInApp || !!v.channelEmail;
  }

  get step3Valid(): boolean {
    return !!this.form.value.ruleName?.trim() && this.hasRecipient && this.hasChannel;
  }

  get canProceed(): boolean {
    if (this.currentStep === 1) return !!this.form.value.module;
    if (this.currentStep === 2) return this.step2Valid;
    return this.step3Valid;
  }

  // ── Navigation ─────────────────────────────────────────────────────────────
  next(): void {
    this.triedNext = true;
    if (!this.canProceed) return;
    if (this.currentStep < 3) {
      this.slideDir = 'right';
      this.currentStep++;
      this.triedNext = false;
    }
  }

  back(): void {
    if (this.currentStep > 1) {
      this.slideDir = 'left';
      this.currentStep--;
      this.triedNext = false;
    }
  }

  // ── Step indicator state ───────────────────────────────────────────────────
  stepState(n: number): 'active' | 'completed' | 'upcoming' {
    if (n < this.currentStep) return 'completed';
    if (n === this.currentStep) return 'active';
    return 'upcoming';
  }

  // ── Trigger summary text (used in success card) ────────────────────────────
  private triggerSummary(): string {
    const v = this.form.value;
    if (this.moduleGroup === 'kpi') {
      switch (v.kpiTrigger) {
        case 'amber':
          return 'When value exceeds Amber limit';
        case 'red':
          return 'When value exceeds Red limit';
        default:
          return 'When value exceeds Amber or Red limit';
      }
    }
    if (this.moduleGroup === 'inspection') {
      if (v.inspectionTrigger === 'days_before') return `${v.inspectionDays} days before planned date`;
      if (v.inspectionTrigger === 'overdue') return 'When inspection becomes overdue';
      return 'When inspection status changes';
    }
    // actionLike
    if (v.triggerType === 'days_before') return `${v.daysBefore} days before due date`;
    if (v.triggerType === 'status_change') return `When status changes to ${v.statusChange}`;
    return 'When item becomes overdue';
  }

  private recipientsSummary(): string {
    const v = this.form.value;
    const parts: string[] = [...this.recipientUsers];
    if (v.recipientType === 'group' && v.recipientGroup) {
      parts.unshift(`${v.recipientGroup} (group)`);
    }
    return parts.length ? parts.join(', ') : '—';
  }

  private channelSummary(): string {
    const v = this.form.value;
    const ch: string[] = [];
    if (v.channelEmail) ch.push('Email');
    if (v.channelInApp) ch.push('In-app');
    return ch.join(' + ');
  }

  /** Snapshot shown in the success state. */
  summary = {
    name: '',
    module: '',
    trigger: '',
    recipients: '',
    channel: '',
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  save(): void {
    this.triedNext = true;
    if (!this.step3Valid || this.isSaving) return;

    this.isSaving = true;

    const v = this.form.value;
    this.summary = {
      name: v.ruleName.trim(),
      module: this.selectedModuleName,
      trigger: this.triggerSummary(),
      recipients: this.recipientsSummary(),
      channel: this.channelSummary(),
    };

    const meta: RuleMeta[] = [
      { label: 'Module', value: this.summary.module },
      { label: 'Trigger', value: this.summary.trigger },
      { label: 'Recipients', value: this.summary.recipients },
      { label: 'Channel', value: this.summary.channel },
    ];
    if (this.moduleGroup === 'kpi' && v.kpiSelection === 'specific') {
      meta.splice(2, 0, { label: 'KPIs', value: this.specificKpis.join(', ') });
    }

    const rule: AlertRule = {
      id: `rule-${Date.now()}`,
      name: this.summary.name,
      active: !!v.active,
      meta,
      footer: 'Created just now · Not yet triggered',
    };

    // Simulate an async save so the loading state is visible.
    setTimeout(() => {
      this.isSaving = false;
      this.isSuccess = true;
      this.ruleCreated.emit(rule);
    }, 900);
  }

  // ── Close / reset ──────────────────────────────────────────────────────────
  onBackdrop(): void {
    this.close();
  }

  close(): void {
    this.closed.emit();
  }

  private reset(): void {
    this.currentStep = 1;
    this.slideDir = 'right';
    this.triedNext = false;
    this.isSaving = false;
    this.isSuccess = false;
    this.isUserDropdownOpen = false;
    this.isKpiDropdownOpen = false;
    this.kpiSearch = '';
    this.recipientUsers = [];
    this.specificKpis = [];
    this.form.reset({
      module: '',
      triggerType: '',
      daysBefore: 7,
      statusChange: '',
      scope: 'all',
      scopeUser: '',
      scopeAsset: '',
      kpiTrigger: '',
      kpiSelection: 'all',
      kpiAsset: 'all',
      inspectionTrigger: '',
      inspectionDays: 30,
      remind15: true,
      remind7: true,
      remind1: true,
      ruleName: '',
      recipientType: 'user',
      recipientGroup: '',
      channelInApp: true,
      channelEmail: true,
      message: '',
      active: true,
    });
  }
}
