import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { Router } from '@angular/router';
import { IcueService } from '../services/icue.service';
import { ICueSession, IcueSharedConstants } from '@clarus-frontend-shared/util';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { IcueBookmarkModel, ModuleModel } from '@clarus-shared/icue-model';

@Component({
  selector: 'icue-bookmark',
  imports: [CommonModule, FormsModule, MatButtonToggleModule, MatButtonModule, MatMenuModule, MatInputModule, MatSelectModule],
  templateUrl: './icue-bookmark.html',
  styleUrls: ['./icue-bookmark.css'],
})
export class IcueBookmarkComponent {
  constructor(
    private dialog: MatDialog,
    private icueService: IcueService,
    private router: Router,
    private icueSession: ICueSession,
  ) {}
  bookmarks: IcueBookmarkModel[] = [];
  modules: ModuleModel[] = [];
  ngOnInit() {
    this.loadBookmarks();
  }

  async bookMarkScreen() {
    const { IcueBookmarkPopupComponent } = await import('../icue-bookmark-popup/icue-bookmark-popup');

    const dialogRef = this.dialog.open(IcueBookmarkPopupComponent, {
      minWidth: '25vw',
      minHeight: '30vh',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.isRefresh) {
        this.loadBookmarks();
      }
    });
  }

  async loadBookmarks() {
    const resp = await this.icueService.getBookmarks();
    if (resp && resp.List) {
      this.bookmarks = resp.List;
      this.modules = this.icueSession.getModules();
    }
  }

  openBookmark(bm: IcueBookmarkModel) {
    const moduleId = bm.module_id;

    let baseUrl = IcueSharedConstants.CLIENT_PATH;

    // Based On Module setting the BaseURL
    const module = this.modules.find((module) => module.id === moduleId);
    if (module) {
      baseUrl = baseUrl + '/' + IcueSharedConstants[`${module.module}_PATH`];
    }

    const queryParams = bm.bookmarks.queryParams || {};
    this.router.navigate([baseUrl], { queryParams });
  }

  removeBookmark(bmId: number) {
    this.icueService.removeBookmark(bmId).subscribe((result) => {
      if (result?.Success) {
        this.loadBookmarks();
      }
    });
  }
}
