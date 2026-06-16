import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormGroup } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { TextEditorComponent } from '@clarus-frontend-package/text-editor';
import { DateTimePickerComponent } from '@clarus-frontend-package/ui-components';

@Component({
  selector: 'icue-dynamic-fields',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatRadioModule,
    TextEditorComponent, DateTimePickerComponent,
  ],
  templateUrl: './icue-dynamic-fields.component.html',
  styleUrl: './icue-dynamic-fields.component.scss',
})
export class IcueDynamicFieldsComponent implements OnInit, OnChanges {
  @Input() moduleCode: string = '';
  @Input() tabKey: string = '';
  @Input() attributes: any[] = [];
  @Input() sections: any[] = [];
  @Input() attributeValues: any[] = [];
  @Input() isEdit: boolean = false;
  @Input() lang: string = 'en';
  @Input() formGroup?: FormGroup;
  @Input() excludeKeys: string[] = [];
  @Input() onlyCustomAttributes: boolean = false;
  @Input() showErrors: boolean = false;
  @Output() valueChanged = new EventEmitter<any>();

  filteredSections: any[] = [];
  sectionAttributeMap: Map<number, any[]> = new Map();

  // Editor attributes separated — each renders as its own section
  sectionEditorMap: Map<number, any[]> = new Map();
  // Non-editor attributes — grouped under the section heading
  sectionFieldMap: Map<number, any[]> = new Map();

  ngOnInit(): void {
    this.buildSectionMap();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['attributes'] || changes['sections'] || changes['tabKey']) {
      this.buildSectionMap();
    }
  }

  buildSectionMap(): void {
    this.filteredSections = (this.sections || [])
      .filter(s => s.tab_key === this.tabKey && s.is_active)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    this.sectionAttributeMap = new Map();
    this.sectionEditorMap = new Map();
    this.sectionFieldMap = new Map();

    for (const section of this.filteredSections) {
      const sectionAttrs = (this.attributes || [])
        .filter(a => {
          if (a.section_id !== section.id || !a.is_active) return false;
          if (this.excludeKeys.includes(a.attribute_key)) return false;
          if (this.onlyCustomAttributes && a.attribute_type === 'DEFAULT') return false;
          return true;
        })
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

      if (sectionAttrs.length > 0) {
        this.sectionAttributeMap.set(section.id, sectionAttrs);
        this.sectionEditorMap.set(section.id, sectionAttrs.filter(a => a.field_type === 'editor'));
        this.sectionFieldMap.set(section.id, sectionAttrs.filter(a => a.field_type !== 'editor'));
      }
    }
  }

  getLabel(attr: any): string {
    return attr[`lang_attribute_label_${this.lang}`] || attr.attribute_key?.replace(/_/g, ' ') || '';
  }

  getSectionLabel(section: any): string {
    return section[`lang_section_label_${this.lang}`] || '';
  }

  getValueObject(attributeId: number): any | undefined {
    return this.attributeValues?.find((v: any) => v.attribute_id === attributeId);
  }

  getWidthClass(attr: any): string {
    return `bm-flx-${attr.field_width || '25'}`;
  }

  isDefaultWithFormControl(attr: any): boolean {
    return attr.attribute_type === 'DEFAULT' && !!this.formGroup?.get(attr.attribute_key);
  }

  onValueChange(valueObj: any): void {
    this.valueChanged.emit(valueObj);
  }
}
