import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { ActivatedRoute, Router } from '@angular/router';
import { IcueService } from '../services/icue.service';
import { AppUtil, ICueSession } from '@clarus-frontend-shared/util';

@Component({
  selector: 'icue-bookmark-popup',
  imports: [CommonModule, FormsModule, MatButtonToggleModule, MatButtonModule, MatMenuModule, MatInputModule, MatFormFieldModule],
  templateUrl: './icue-bookmark-popup.html',
})
export class IcueBookmarkPopupComponent {
  bookmarkName: string = '';

  constructor(
    private route: ActivatedRoute,
    private dialogRef: MatDialogRef<IcueBookmarkPopupComponent>,
    private icueService: IcueService,
    private icueSession:ICueSession,
    private appUtil: AppUtil,
    private router: Router,
  ) {}

  ngOnInit() {}

  bookMarkScreen() {
    const queryParams = this.route.snapshot.queryParams;
    const baseUrl = this.router.url.split('?')[0];

    const segments = baseUrl.split('/').filter((s) => s);
    this.bookmarkName;
    if (!this.bookmarkName) {
      this.bookmarkName = segments[segments.length - 1];
    }

    const moduleName = segments.length > 1 ? segments[segments.length - 2].toUpperCase() : segments[0].toUpperCase();
    const modules = this.icueSession.getModules();

    const module = modules.find((mod)=> mod.module === moduleName);

    const bookmark = {
      bookmark_name: this.bookmarkName,
      bookmarks: {
        queryParams: queryParams,
      },
      module_id: module.id,
      is_active: true,
    };

    this.icueService.saveBookmark(bookmark).subscribe((resp: any) => {
      if (resp) {
        this.dialogRef.close({ isRefresh: true });
        this.appUtil.showMsg('Bookmark saved successfully');
      } else {
        this.appUtil.showMsg('Error saving data');
      }
    });
  }

  closePopup() {
    this.dialogRef.close();
  }
}
