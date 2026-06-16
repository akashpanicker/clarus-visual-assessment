import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-alert-config-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './alert-config-modal.component.html'
})
export class AlertConfigModalComponent implements OnChanges {
  @Input() open: boolean = false;
  @Input() actionId: string = '';
  @Input() actionName: string = '';
  @Input() isEditing: boolean = false;

  @Output() save = new EventEmitter<any>();
  @Output() cancel = new EventEmitter<void>();
  @Output() remove = new EventEmitter<void>();

  isUserDropdownOpen: boolean = false;
  availableUsers: string[] = ['Allen Grimes', 'Cody Johnson', 'A. Costa', 'Sarah Smith'];

  alertConfig: any = this.defaultConfig();

  ngOnChanges(changes: SimpleChanges) {
    // Re-initialize the form each time the modal is opened.
    if (changes['open'] && this.open) {
      this.isUserDropdownOpen = false;
      this.alertConfig = this.defaultConfig();
      if (this.isEditing) {
        this.alertConfig.message = 'Please review before quarterly deadline';
      }
    }
  }

  private defaultConfig() {
    return {
      recipientType: 'user', // 'user' | 'group'
      recipientUsers: ['Allen Grimes'],
      recipientGroup: '',
      triggerType: 'before_due', // 'immediately' | 'specific_date' | 'before_due' | 'overdue' | 'recurring'
      triggerDays: 7,
      triggerDate: '',
      recurring: {
        frequency: 'Weekly',
        day: 'Monday',
        startDate: '',
        endDate: ''
      },
      channelInApp: true,
      channelEmail: true,
      message: ''
    };
  }

  toggleUserSelection(user: string) {
    if (!this.alertConfig.recipientUsers) {
      this.alertConfig.recipientUsers = [];
    }
    const index = this.alertConfig.recipientUsers.indexOf(user);
    if (index > -1) {
      this.alertConfig.recipientUsers.splice(index, 1);
    } else {
      this.alertConfig.recipientUsers.push(user);
    }
  }

  removeUser(user: string, event: Event) {
    event.stopPropagation();
    const index = this.alertConfig.recipientUsers.indexOf(user);
    if (index > -1) {
      this.alertConfig.recipientUsers.splice(index, 1);
    }
  }

  onCancel() {
    this.cancel.emit();
  }

  onSave() {
    this.save.emit(this.alertConfig);
  }

  onRemove() {
    this.remove.emit();
  }
}
