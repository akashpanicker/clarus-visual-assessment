import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { IcueSharedConstants } from '@clarus-frontend-shared/util';
import { IcueUnifiedSearchComponent } from '../icue-unified-search/icue-unified-search';

@Component({
  selector: 'icue-search',
  imports: [CommonModule, MatTooltipModule, MatButtonModule, MatIconModule],
  templateUrl: './icue-search.html',
  styleUrls: ['./icue-search.css'],
})
export class IcueSearchComponent {
  constructor(
    private dialog: MatDialog,
    private router: Router,
  ) {}

  openSearchDialog(): void {
    const dialogRef = this.dialog.open(IcueUnifiedSearchComponent, {
      minWidth: '85vw',
      height: '85vh',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result && result.type === 'component' && result.component_id) {
        this.router.navigate([IcueSharedConstants.CLIENT_PATH + '/' + IcueSharedConstants.EQUIPMENT_PATH], {
          queryParams: { component_id: result.component_id, ref_id: result.ref_id, action: 'SEARCH' },
        });
      }
    });
  }
}
