import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ComponentModel, LevelDetailModel } from '@clarus-shared/icue-model';
import { TranslateModule } from '@ngx-translate/core';
import { ComponentTreeComponent } from '../comp-tree/comp-tree';
import { MatTreeModule } from '@angular/material/tree';

@Component({
  selector: 'icue-level-tree',
  imports: [
    CommonModule,
    FormsModule,
    MatInputModule,
    MatFormFieldModule,
    MatTreeModule,
    MatButtonModule,
    MatSelectModule,
    TranslateModule,
    MatCheckboxModule,
    ComponentTreeComponent,
  ],
  templateUrl: './level-tree.html',
})
export class LevelTreeComponent {
  @Input() levelTree: LevelDetailModel[];
  @Input() isEdit: boolean;
  @Input() level: number;
  @Output() navigateCallback = new EventEmitter<any>();
  @Input() isExpandOnSelect: boolean = false;

  constructor() {}
  ngOnInit() {
    // If Nth Level is cloned then it needs to be selected by default, as it doesn't have no children levels.
    if (this.level === 0 && this.levelTree[0]?.components && this.levelTree[0]?.components.length > 0) {
      this.levelTree[0].is_selected = true;
    }
  }

  reset() {}
}
