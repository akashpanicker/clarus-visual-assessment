import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FileUtil } from '@clarus-frontend-package/file-upload';
import { BmFieldDirective, TableComponent, TableUiModel } from '@clarus-frontend-package/ui-table';
import { LangChangeEvent, TranslateModule, TranslateService } from '@ngx-translate/core';
import { IcueService } from '../services/icue.service';

const SEARCH_TABS = [
  { key: 'COMPONENT', label: 'Component Search' },
  { key: 'DOCUMENT', label: 'Document Search' },
];

@Component({
  selector: 'icue-unified-search',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonToggleModule, MatButtonModule, MatIconModule, TableComponent, TranslateModule, BmFieldDirective],
  templateUrl: './icue-unified-search.html',
  styleUrls: ['./icue-unified-search.css'],
})
export class IcueUnifiedSearchComponent implements OnInit {
  SEARCH_TABS = SEARCH_TABS;
  activeTab = 'COMPONENT';

  // Component search
  componentSearchResults: any[] = [];
  mainLevels: any[] = [];
  componentTableUiModel: TableUiModel;
  lang = 'en';
  isLoadingComponents = false;

  // Document search
  documents: any[] = [];
  documentTableUiModel: TableUiModel;
  isLoadingDocuments = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<IcueUnifiedSearchComponent>,
    private translate: TranslateService,
    private icueService: IcueService,
    private fileUtil: FileUtil,
    private httpClient: HttpClient,
  ) {
    this.translate.onLangChange.subscribe((event: LangChangeEvent) => {
      this.lang = event.lang;
    });
  }

  ngOnInit() {
    // Component search table config
    this.componentTableUiModel = new TableUiModel();
    this.componentTableUiModel.setAllProperties(true);
    this.componentTableUiModel.setTableFilter(true);
    this.componentTableUiModel.hideAddButton();

    // Document search table config
    this.documentTableUiModel = new TableUiModel();
    this.documentTableUiModel.setPage('TOP', 50);
    this.documentTableUiModel.setTableSort(true);
    this.documentTableUiModel.setTableFilter(true);
    this.documentTableUiModel.setAllProperties(true);
    this.documentTableUiModel.hideAddButton();

    // Load all components by default
    this.loadAllComponents();
  }

  onTabChange(tabKey: string) {
    this.activeTab = tabKey;
    if (tabKey === 'DOCUMENT' && this.documents.length === 0) {
      this.loadDocuments();
    }
  }

  // ===== Component Search =====
  loadAllComponents() {
    this.isLoadingComponents = true;
    // Search with empty string to get all components
    this.icueService.searchComponent('').subscribe({
      next: (resp: any) => {
        this.componentSearchResults = resp?.List ?? [];
        const allLevels = resp?.Levels ?? [];

        // Filter to show only main levels
        this.mainLevels = this.filterMainLevels(allLevels);
        this.isLoadingComponents = false;
      },
      error: (err) => {
        console.error('Failed to load components:', err);
        this.isLoadingComponents = false;
      },
    });
  }

  private filterMainLevels(allLevels: any[]): any[] {
    const MAIN_LEVEL_IDS = new Set([101, 102, 103, 106]);

    return allLevels.filter((level) => MAIN_LEVEL_IDS.has(level.id));
  }

  onTagClick(item: any) {
    const componentId = item?.component_id;
    if (!componentId) return;

    this.dialogRef.close({
      type: 'component',
      component_id: componentId,
      ref_id: item.level_n_id,
    });
  }

  // ===== Document Search =====
  loadDocuments() {
    this.isLoadingDocuments = true;
    this.httpClient.get('/documents/document-list').subscribe({
      next: (resp: any) => {
        this.documents = resp?.List ?? [];
        this.documents.forEach((doc) => {
          doc.file_icon = this.getFileIcon(doc.name);
        });
        this.isLoadingDocuments = false;
      },
      error: (err) => {
        console.error('Failed to load documents:', err);
        this.isLoadingDocuments = false;
      },
    });
  }

  private getFileIcon(fileName: string): string {
    if (!fileName) return 'description';
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf':
        return 'picture_as_pdf';
      case 'doc':
      case 'docx':
        return 'article';
      case 'xls':
      case 'xlsx':
        return 'table_chart';
      case 'ppt':
      case 'pptx':
        return 'slideshow';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return 'image';
      default:
        return 'description';
    }
  }

  openDocument(doc: any) {
    if (doc.type === 'external_link') {
      window.open(doc.file_path, '_blank');
    } else {
      this.fileUtil.openFile(doc.name, doc.file_path);
    }
  }

  closePopup() {
    this.dialogRef.close();
  }
}
