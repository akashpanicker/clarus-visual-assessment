import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ActionItem } from './action-item.model';
import { OverduePopupComponent } from './overdue-popup/overdue-popup.component';

interface Bar { label: string; value: number; color: string; clickable?: boolean; }
interface RiskGroup { name: string; green: number; yellow: number; red: number; }

@Component({
  selector: 'app-metrics',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, OverduePopupComponent],
  templateUrl: './metrics.component.html',
  host: { class: 'flex-1 flex flex-col overflow-hidden' },
})
export class MetricsComponent {
  showModal = false;

  // Chart 1 — Action By Status
  bars1: Bar[] = [
    { label: 'Upcoming Overdue', value: 2, color: '#F59E0B' },
    { label: 'Overdue', value: 22, color: '#EF4444', clickable: true },
    { label: 'Closed', value: 1.5, color: '#A855F7' },
    { label: 'Open', value: 5, color: '#10B981' },
  ];
  ticks1 = [25, 20, 15, 10, 5, 0];
  max1 = 25;

  // Chart 2 — Anomaly By Priority
  bars2: Bar[] = [
    { label: 'P3', value: 4, color: '#10B981' },
    { label: 'P2', value: 2, color: '#F59E0B' },
    { label: 'P4', value: 2, color: '#3B82F6' },
  ];
  ticks2 = [5, 4, 3, 2, 1, 0];
  max2 = 5;

  // Chart 3 — KPI By Status (pie)
  pieGradient =
    'conic-gradient(#EF4444 0 9.4%, #10B981 9.4% 87.5%, #F59E0B 87.5% 100%)';

  // Chart 4 — Risk Assessment By Equipment
  risk: RiskGroup[] = [
    { name: 'Equip 1', green: 15, yellow: 5, red: 3 },
    { name: 'Equip 2', green: 12, yellow: 8, red: 2 },
    { name: 'Equip 3', green: 110, yellow: 10, red: 5 },
    { name: 'Equip 4', green: 14, yellow: 6, red: 2 },
    { name: 'Equip 5', green: 25, yellow: 12, red: 8 },
    { name: 'Equip 6', green: 13, yellow: 5, red: 4 },
    { name: 'Equip 7', green: 23, yellow: 7, red: 3 },
  ];
  ticks4 = [125, 100, 75, 50, 25, 0];
  max4 = 125;

  rows: ActionItem[] = [
    { id: 136, level: 'Gulf of Mexico', source: 'SO_PLANNING', status: 'Overdue' },
    { id: 132, level: 'Gulf of Mexico', source: 'SO_PLANNING', status: 'Overdue' },
    { id: 133, level: 'Gulf of Mexico', source: 'SO_PLANNING', status: 'Overdue' },
    { id: 131, level: 'Gulf of Mexico', source: 'SO_PLANNING', status: 'Overdue' },
    { id: 122, level: 'Lamina', source: 'Low CP Readings - LA-1-XT-01', status: 'Overdue' },
    { id: 115, level: 'Gulf of Mexico', source: 'Corrosion Monitoring', status: 'Overdue' },
    { id: 114, level: 'Gulf of Mexico', source: 'Corrosion Monitoring', status: 'Overdue' },
  ];

  pct(value: number, max: number): number {
    return (value / max) * 100;
  }
}
