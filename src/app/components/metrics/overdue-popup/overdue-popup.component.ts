import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ActionItem, AlertPayload } from '../action-item.model';
import { BulkAlertModalComponent } from '../bulk-alert-modal/bulk-alert-modal.component';

@Component({
  selector: 'app-overdue-popup',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, BulkAlertModalComponent],
  templateUrl: './overdue-popup.component.html',
  styleUrls: ['./overdue-popup.component.css'],
})
export class OverduePopupComponent {
  @Input() isOpen = false;
  @Input() rows: ActionItem[] = [];

  @Output() closed = new EventEmitter<void>();

  selectedRows = new Set<number>();
  showBulkAlertModal = false;
  private alertWasSent = false;

  // ── Selection state ────────────────────────────────────────────────────────
  get selectionCount(): number { return this.selectedRows.size; }
  get hasSelection(): boolean { return this.selectedRows.size > 0; }
  get allSelected(): boolean { return this.rows.length > 0 && this.selectedRows.size === this.rows.length; }
  get someSelected(): boolean { return this.hasSelection && !this.allSelected; }

  get selectedItems(): ActionItem[] {
    return this.rows.filter((r) => this.selectedRows.has(r.id));
  }

  isSelected(id: number): boolean { return this.selectedRows.has(id); }

  toggleRow(id: number): void {
    if (this.selectedRows.has(id)) this.selectedRows.delete(id);
    else this.selectedRows.add(id);
  }

  toggleAll(): void {
    if (this.allSelected) this.selectedRows.clear();
    else this.rows.forEach((r) => this.selectedRows.add(r.id));
  }

  clearSelection(): void { this.selectedRows.clear(); }

  // ── Bulk alert modal ───────────────────────────────────────────────────────
  openBulkAlert(): void {
    if (this.hasSelection) this.showBulkAlertModal = true;
  }

  onAlertSent(_payload: AlertPayload): void {
    this.alertWasSent = true;
  }

  /** Closing the bulk modal. After a successful send + Done, close the popup too. */
  onBulkClosed(): void {
    this.showBulkAlertModal = false;
    if (this.alertWasSent) {
      this.alertWasSent = false;
      this.close();
    }
  }

  close(): void {
    this.selectedRows.clear();
    this.closed.emit();
  }
}
