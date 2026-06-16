import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

export type ViewMode = 'card' | 'table';

/** Small reusable segmented control to switch between card and table layouts. */
@Component({
  selector: 'app-view-toggle',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="inline-flex items-center p-0.5 bg-[#eef0f2] rounded-[7px]" role="group" aria-label="Switch view">
      <button
        type="button"
        (click)="select('card')"
        [attr.aria-pressed]="view === 'card'"
        [ngClass]="view === 'card' ? 'bg-white text-[#0861D9] shadow-sm' : 'text-[#6c757d] hover:text-[#0a2440]'"
        class="flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[13px] font-semibold transition-colors"
      >
        <lucide-icon name="layout-grid" [size]="15" [strokeWidth]="2"></lucide-icon>
        Cards
      </button>
      <button
        type="button"
        (click)="select('table')"
        [attr.aria-pressed]="view === 'table'"
        [ngClass]="view === 'table' ? 'bg-white text-[#0861D9] shadow-sm' : 'text-[#6c757d] hover:text-[#0a2440]'"
        class="flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[13px] font-semibold transition-colors"
      >
        <lucide-icon name="list" [size]="15" [strokeWidth]="2"></lucide-icon>
        Table
      </button>
    </div>
  `,
})
export class ViewToggleComponent {
  @Input() view: ViewMode = 'card';
  @Output() viewChange = new EventEmitter<ViewMode>();

  select(mode: ViewMode): void {
    if (mode !== this.view) {
      this.viewChange.emit(mode);
    }
  }
}
