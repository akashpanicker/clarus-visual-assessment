import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { MOCK_ACTIONS } from '../mock-data';
import { AlertConfigModalComponent } from './alert-config-modal/alert-config-modal.component';

@Component({
  selector: 'app-action-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    AlertConfigModalComponent
  ],
  templateUrl: './action-detail.component.html',
  host: {
    class: 'block flex-1 min-h-0 h-full w-full'
  }
})
export class ActionDetailComponent implements OnInit {
  actionId: string = '111';
  isDocumentsOpen: boolean = false;

  // Alert State
  isAlertPanelOpen: boolean = false;
  hasAlert: boolean = false;
  isEditingAlert: boolean = false;

  formData: any = {
    source: 'Anode Depletion',
    action: 'Continue CP Survey',
    description: 'Continue to inspect CP during the next planned inspection...',
    comments: '',
    status: 'Open',
    isRecurring: false,
    dateCreated: '2/11/2026',
    targetDueDate: '6/10/2026'
  };

  constructor(private route: ActivatedRoute, private router: Router) { }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');
      if (idParam) {
        this.actionId = idParam;
        this.loadActionData(Number(this.actionId));
      }
    });
  }

  loadActionData(id: number) {
    const actionData = MOCK_ACTIONS.find(a => a.id === id);
    if (actionData) {
      this.formData = { ...actionData };
    }
  }

  goBack() {
    this.router.navigate(['/action']);
  }

  openAlertPanel(isEdit: boolean) {
    this.isEditingAlert = isEdit;
    this.isAlertPanelOpen = true;
  }

  closeAlertPanel() {
    this.isAlertPanelOpen = false;
  }

  showToast: boolean = false;
  toastMessage: string = '';

  saveAlert() {
    this.hasAlert = true;
    this.closeAlertPanel();
    this.toastMessage = 'Alert has been created.';
    this.showToast = true;
    setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }

  removeAlert() {
    this.hasAlert = false;
    this.closeAlertPanel();
  }
}
