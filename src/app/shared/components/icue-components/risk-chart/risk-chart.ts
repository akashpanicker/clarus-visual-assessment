import { Component, EventEmitter, Inject, Input, OnInit, Optional, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { ClientRiskConfigModel, ComponentModel, RiskSummaryChartModel, SectionMasterModel } from '@clarus-shared/icue-model';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { TranslateModule } from '@ngx-translate/core';
import { MatMenuModule } from '@angular/material/menu';
import { IcueComponentService } from '../../services/icue-component.service';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { ICueSession, IcueSharedConstants } from '@clarus-frontend-shared/util';

@Component({
  selector: 'icue-risk-chart',
  templateUrl: './risk-chart.html',
  styleUrl: './risk-chart.css',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatGridListModule,
    MatIconModule,
    MatButtonModule,
    MatButtonToggleModule,
    TranslateModule,
    MatFormFieldModule,
    MatOptionModule,
    MatSelectModule,
    MatMenuModule,
    MatTooltipModule,
  ],
})
export class RiskChartComponent implements OnInit {
  chartData: any;
  riskConfig: ClientRiskConfigModel;
  navButtons: string[] = [];
  navIndex = 0;
  sectionMaster: SectionMasterModel;
  @Input() sectionId: number = 0;
  @Output() navigateRbaCallback = new EventEmitter<any>();
  xAxis: any[] = [];
  yAxis: any[] = [];

  colorMap = {};
  markerMap = {};
  markerSelected: any;

  threatColorMap: Record<string, string> = {};

  selectedColor: string[] = [];
  selectedConsequence: string;
  selectedConsequenceLabel: string = '';
  originalConsequenceList: { id: string; name: string }[] = [];
  riskChart: RiskSummaryChartModel[] = [];

  consequenceList: { id: string; name: string }[] = [];
  color: { id: string; name: string; code: string }[] = [];
  xAxisLabel: string;
  yAxisLabel: string;

  selectedThreat: string = '';
  threatList: { name: string }[] = [];

  cellWidth = 160;
  cellHeight = 60;

  xLabelGap = 60;
  xLabelMarginLeft = 25;

  yLabelMarginTop = 25;
  yLabelMarginRight = 20;

  constructor(
    private riskService: IcueComponentService,
    @Optional() private dialogRef: MatDialogRef<RiskChartComponent>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private router: Router,
    private icuesession: ICueSession,
  ) {
    if (data) {
      this.sectionId = data?.sectionId || 0;
      this.selectedColor = data?.selectedColor ? [data.selectedColor] : [];
    }

    this.route.queryParams.subscribe((params) => {
      if (params['section_id']) {
        this.sectionId = Number(params['section_id']);

        if (params['risk_color_id']) {
          this.selectedColor = [params['risk_color_id']];
        }
      }
    });
  }

  ngOnInit(): void {
    this.updateGridSize();
    window.addEventListener('resize', () => {
      this.updateGridSize();
    });
    this.loadChartData();
  }

  updateGridSize() {
    const screenWidth = window.innerWidth;

    // 1200 - 1600
    if (screenWidth >= 1200 && screenWidth < 1600) {
      this.cellWidth = 155;
      this.cellHeight = 60;

      this.xLabelGap = 55;
      this.xLabelMarginLeft = 30;

      this.yLabelMarginTop = 25;
      this.yLabelMarginRight = 20;
    }

    // 1600 - 2100
    else if (screenWidth >= 1600 && screenWidth <= 2100) {
      this.cellWidth = 250;
      this.cellHeight = 100;

      this.xLabelGap = 150;
      this.xLabelMarginLeft = 60;

      this.yLabelMarginTop = 35;
      this.yLabelMarginRight = 30;
    }

    // Default
    else {
      this.cellWidth = 140;
      this.cellHeight = 50;

      this.xLabelGap = 40;
      this.xLabelMarginLeft = 20;

      this.yLabelMarginTop = 20;
      this.yLabelMarginRight = 15;
    }
  }

  loadChartData() {
    if (!this.sectionId) {
      return;
    }
    this.riskService.getRiskChartData(this.sectionId).subscribe((chartData: any) => {
      if (chartData) {
        this.chartData = chartData;
        this.riskChart = chartData.risk_chart || [];
        this.sectionMaster = chartData.section_master;

        this.riskConfig = chartData.riskConfig;

        this.xAxisLabel = this.riskConfig?.probability || this.xAxisLabel || '';
        this.yAxisLabel = this.riskConfig?.criticality || this.yAxisLabel || '';

        this.navButtons = [
          `${this.riskConfig?.probability || 'Probability'} Vs ${this.riskConfig?.criticality || 'Criticality'}`,
          `${this.riskConfig?.criticality || 'Criticality'} Vs ${this.riskConfig?.probability || 'Probability'}`,
        ];

        this.consequenceList = chartData.consequences.map((item: any) => ({ id: item.id, name: item.name }));
        this.color = chartData.color.map((item: any) => ({ id: item.id, name: item.name, code: item.code }));
        this.threatList = chartData.threat_types.map((t: any) => ({ name: t.name }));

        if (!this.selectedColor) {
          this.selectedColor = [];
        }
        this.consequenceList.push({ id: '100', name: 'Highest Risk Summary' });
        this.selectedConsequence = '100';

        this.updateSelectedConsequenceLabel();
        this.navChange();
      }
    });
  }

  navigateToRBA(comp: ComponentModel) {
    if (!comp) return;

    this.router.navigate([IcueSharedConstants.CLIENT_PATH + '/' + IcueSharedConstants.RISK_PATH], {
      queryParams: {
        section_id: this.sectionId,
        sra_id: comp.risk_assessment_id,
        view: 'Risk RBA',
      },
    });

    if (this.data) {
      this.dialogRef.close();
    }
  }

  navChange() {
    if (!this.chartData) return;

    this.updateSelectedConsequenceLabel();

    const consequenceId = this.selectedConsequence;

    if (this.navIndex === 0) {
      this.xAxis = this.chartData.risk_probabilities;
      this.yAxis = this.chartData.risk_criticalities;
      this.colorMap = this.chartData.criticality_color_map;
      this.markerMap = JSON.parse(JSON.stringify(this.chartData.criticality_marker_map?.[consequenceId]));
    } else {
      this.yAxis = this.chartData.risk_probabilities;
      this.xAxis = this.chartData.risk_criticalities;
      this.colorMap = this.chartData.probability_color_map;
      this.markerMap = JSON.parse(JSON.stringify(this.chartData.probability_marker_map?.[consequenceId]));
    }

    ['criticality_marker_map', 'probability_marker_map'].forEach((mapKey) => {
      const map = this.chartData?.[mapKey];
      if (map) {
        Object.values(map).forEach((consequenceMap: any) => {
          Object.values(consequenceMap).forEach((xCells: any) => {
            Object.values(xCells).forEach((cell: any) => {
              cell?.threat_list?.forEach((marker: any) => {
                if (marker?.threat?.name && marker?.threat?.color) {
                  this.threatColorMap[marker.threat.name] = marker.threat.color;
                }
              });
            });
          });
        });
      }
    });

    this.filterMarkersByConsequence();

    this.fillMissingMapEntries();
  }

  filterMarkersByConsequence() {
    if (!this.selectedConsequence || !Array.isArray(this.riskChart) || this.riskChart.length === 0) {
      return;
    }

    const selectedConsequenceObj = this.consequenceList.find((c) => String(c.id) === String(this.selectedConsequence));
    if (!selectedConsequenceObj) return;

    const consequenceName = selectedConsequenceObj.name;

    if (String(this.selectedConsequence) === '100') {
      const originalMap = this.markerMap;

      return;
    }

    for (const yId in this.markerMap) {
      for (const xId in this.markerMap[yId]) {
        this.markerMap[yId][xId].threat_list = [];
      }
    }

    this.riskChart.forEach((item) => {
      const gradeValue = item.grades?.[consequenceName];
      if (!gradeValue) return;

      let criticality: string, probability: string;
      if (this.navIndex === 0) {
        criticality = gradeValue.charAt(0);
        probability = gradeValue.charAt(1);
      } else {
        probability = gradeValue.charAt(0);
        criticality = gradeValue.charAt(1);
      }

      const yCell = this.yAxis.find((c) => String(c.name) === criticality);
      const xCell = this.xAxis.find((c) => String(c.name) === probability);
      if (!yCell || !xCell) return;

      const yId = yCell.id;
      const xId = xCell.id;

      if (!this.markerMap[yId]) this.markerMap[yId] = {};
      if (!this.markerMap[yId][xId]) this.markerMap[yId][xId] = { threat_list: [] };

      const threatList = this.markerMap[yId][xId].threat_list;
      let existingMarker = threatList.find((m: any) => m.threat.name === item.threat);

      if (existingMarker) {
        existingMarker.components.push(...item.components);
      } else {
        threatList.push({
          threat: { name: item.threat, abbreviation: item.threat_abbr },
          consequence: { id: this.selectedConsequence, name: consequenceName },
          grade: gradeValue,
          components: [...item.components],
        });
      }
    });

    for (const yId in this.markerMap) {
      for (const xId in this.markerMap[yId]) {
        this.markerMap[yId][xId].threat_list?.forEach((m: any) => {
          const savedColor = this.threatColorMap[m.threat.name];
          if (savedColor) m.threat.color = savedColor;
        });
      }
    }
  }

  updateSelectedConsequenceLabel() {
    const selected = this.consequenceList?.find((c) => c.id === this.selectedConsequence);
    this.selectedConsequenceLabel = selected ? selected.name : '';
  }

  isMarkerVisible(marker: any, cellColor: string): boolean {
    const matchesColor =
      !this.selectedColor?.length ||
      this.selectedColor.some((colorId) => (this.getColorCode(colorId) || '').toLowerCase() === (cellColor || '').toLowerCase());

    const matchesThreat = !this.selectedThreat || marker.threat.name.toLowerCase() === this.selectedThreat.toLowerCase();

    return matchesColor && matchesThreat;
  }

  onThreatChange() {
    this.markerSelected = null;
  }

  getColorCode(colorId: any): string {
    const colorObj = this.color.find((c) => String(c.id) === String(colorId));
    return colorObj ? colorObj.code : '';
  }

  onColorChange() {
    const selected = this.color.filter((c) => this.selectedColor.includes(c.id));
  }

  fillMissingMapEntries() {
    for (const yCell of this.yAxis) {
      if (!this.colorMap[yCell.id]) this.colorMap[yCell.id] = {};
      if (!this.markerMap[yCell.id]) this.markerMap[yCell.id] = {};
      for (const xCell of this.xAxis) {
        if (!this.colorMap[yCell.id][xCell.id]) this.colorMap[yCell.id][xCell.id] = '#fff';
        if (!this.markerMap[yCell.id][xCell.id]) this.markerMap[yCell.id][xCell.id] = { threat_list: [] };
      }
    }
  }

  close() {
    this.dialogRef.close({ isRefresh: false });
  }

  async openThreatLegend() {
    const threatList = this.chartData.threat_types.map((threat) => ({
      name: threat.name,
      abbreviation: threat.abbreviation,
      color: threat.color,
    }));

    const { RiskThreatTypePopupComponent } = await import('../risk-threat-type-popup/risk-threat-type-popup.component');
    this.dialog.open(RiskThreatTypePopupComponent, {
      data: threatList,
      minWidth: '500px',
      height: '90vh',
    });
  }

  downloadAsPDF() {
    const timeZone = this.icuesession.getTimeZone();
    const locale = this.icuesession.getLocale();
    this.riskService
      .downloadChartPdf(this.selectedConsequence, this.sectionId, this.selectedColor.join(','), this.selectedThreat, timeZone, locale)
      .subscribe((blob: Blob) => {
        const objectUrl = URL.createObjectURL(blob);
        window.open(objectUrl, '_blank');
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      });
  }

  navigateToComponent(compInfo: ComponentModel) {
    this.router.navigate([IcueSharedConstants.CLIENT_PATH + '/' + IcueSharedConstants.EQUIPMENT_PATH], {
      queryParams: {
        component_id: compInfo.id,
        ref_id: compInfo.level_n_id,
      },
    });
    if (this.data) {
      this.dialogRef.close({
        component_id: compInfo.id,
        ref_id: compInfo.level_n_id,
        navigation_type: 'EQUIPMENT',
      });
    }
  }

  goToListView() {
    if (!this.sectionId) return;

    const targetView = 'Summary';

    this.router.navigate([IcueSharedConstants.CLIENT_PATH + '/' + IcueSharedConstants.RISK_PATH], {
      queryParams: {
        section_id: this.sectionId,
        view: targetView,
      },
    });

    if (this.data) {
      this.dialogRef.close();
    }
  }
}
