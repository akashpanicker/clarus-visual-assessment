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
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ActionItem, AlertPayload } from '../action-item.model';

@Component({
  selector: 'app-bulk-alert-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './bulk-alert-modal.component.html',
  styleUrls: ['./bulk-alert-modal.component.css'],
})
export class BulkAlertModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() selectedItems: ActionItem[] = [];

  @Output() closed = new EventEmitter<void>();
  @Output() alertSent = new EventEmitter<AlertPayload>();

  @ViewChild('panel') panel?: ElementRef<HTMLElement>;

  isUserDropdownOpen = false;
  readonly availableUsers = ['Allen Grimes', 'Cody Johnson', 'A. Costa', 'Sarah Smith'];

  isSending = false;
  isSuccess = false;

  alertConfig: any = this.defaultConfig();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.reset();
      setTimeout(() => this.focusFirst(), 0);
    }
  }

  private defaultConfig() {
    return {
      recipientType: 'user', // 'user' | 'group'
      recipientUsers: ['Allen Grimes'],
      recipientGroup: '',
      triggerType: 'before_due', // immediately | specific_date | before_due | overdue | recurring
      triggerDays: 7,
      triggerDate: '',
      recurring: { frequency: 'Weekly', day: 'Monday', startDate: '', endDate: '' },
      channelInApp: true,
      channelEmail: true,
      message: '',
    };
  }

  // ── Keyboard / focus trap ──────────────────────────────────────────────────
  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancel();
    } else if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }
  private focusable(): HTMLElement[] {
    if (!this.panel) return [];
    const sel =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(this.panel.nativeElement.querySelectorAll<HTMLElement>(sel)).filter(
      (el) => el.offsetParent !== null,
    );
  }
  private focusFirst(): void { this.focusable()[0]?.focus(); }
  private trapFocus(e: KeyboardEvent): void {
    const items = this.focusable();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement;
    if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  // ── Recipients ─────────────────────────────────────────────────────────────
  toggleUserSelection(user: string): void {
    if (!this.alertConfig.recipientUsers) this.alertConfig.recipientUsers = [];
    const i = this.alertConfig.recipientUsers.indexOf(user);
    if (i > -1) this.alertConfig.recipientUsers.splice(i, 1);
    else this.alertConfig.recipientUsers.push(user);
  }
  removeUser(user: string, event: Event): void {
    event.stopPropagation();
    const i = this.alertConfig.recipientUsers.indexOf(user);
    if (i > -1) this.alertConfig.recipientUsers.splice(i, 1);
  }

  // ── Selected items preview ─────────────────────────────────────────────────
  get previewItems(): ActionItem[] { return this.selectedItems.slice(0, 3); }
  get extraCount(): number { return Math.max(0, this.selectedItems.length - 3); }

  // ── Validation / summary ───────────────────────────────────────────────────
  get hasChannel(): boolean { return this.alertConfig.channelInApp || this.alertConfig.channelEmail; }
  get canSend(): boolean { return this.selectedItems.length > 0 && this.hasChannel && !this.isSending; }

  get recipientsLabel(): string {
    if (this.alertConfig.recipientType === 'group') return this.alertConfig.recipientGroup || '—';
    return this.alertConfig.recipientUsers?.length ? this.alertConfig.recipientUsers.join(', ') : '—';
  }
  get channelsLabel(): string {
    const c: string[] = [];
    if (this.alertConfig.channelInApp) c.push('In-app');
    if (this.alertConfig.channelEmail) c.push('Email');
    return c.join(' + ');
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  send(): void {
    if (!this.canSend) return;
    this.isSending = true;
    setTimeout(() => {
      this.isSending = false;
      this.isSuccess = true;
      this.alertSent.emit({
        recipients: this.alertConfig.recipientType === 'user' ? [...this.alertConfig.recipientUsers] : [],
        group: this.alertConfig.recipientType === 'group' ? this.alertConfig.recipientGroup : undefined,
        when: this.alertConfig.triggerType,
        channels: [this.alertConfig.channelInApp ? 'In-app' : '', this.alertConfig.channelEmail ? 'Email' : ''].filter(Boolean),
        message: this.alertConfig.message,
        items: this.selectedItems,
      });
    }, 800);
  }

  done(): void { this.closed.emit(); }
  sendAnother(): void { this.reset(); }
  cancel(): void { this.closed.emit(); }

  private reset(): void {
    this.alertConfig = this.defaultConfig();
    this.isUserDropdownOpen = false;
    this.isSending = false;
    this.isSuccess = false;
  }
}
