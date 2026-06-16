import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ComponentModel } from '@clarus-shared/icue-model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'icue-component-tree',
  imports: [CommonModule, FormsModule, MatInputModule, MatFormFieldModule, MatButtonModule, MatSelectModule, TranslateModule, MatCheckboxModule],
  templateUrl: './comp-tree.html',
})
export class ComponentTreeComponent {
  @Input() components: ComponentModel[];
  @Input() isEdit: boolean;
  @Input() level: number;
  @Output() navigateCallback = new EventEmitter<any>();
  @Input() isExpandOnSelect: boolean = false;

  constructor() {}
  ngOnInit() {}

  reset() {}

  navigateToComponent(item: ComponentModel) {
    if (this.navigateCallback) {
      this.navigateCallback.emit(item);
    }
  }
}
