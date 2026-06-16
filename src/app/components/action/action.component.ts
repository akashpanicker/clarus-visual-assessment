import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { Router } from '@angular/router';

@Component({
  selector: 'app-action',
  standalone: true,
  imports: [
    CommonModule, 
    LucideAngularModule
  ],
  templateUrl: './action.component.html'
})
export class ActionComponent {
  mockActions = [
  {
    id: 111,
    source: 'Anode Depletion',
    action: 'Continue CP Survey',
    description: 'Continue to inspect CP during the next planned inspection to ensure integrity.',
    comments: 'Survey team notified.',
    dateCreated: '11-Feb-26 02:05 AM',
    targetDueDate: '',
    status: 'Open',
    dateCompleted: '-',
    isRecurring: false,
    userAlert: 'Yes',
    userList: 'John Doe',
    userGroup: 'Inspectors',
    reminder: '1 Week Before'
  },
  {
    id: 124,
    source: 'action4',
    action: 'action4',
    description: 'action4 description text here',
    comments: 'Reviewed by admin.',
    dateCreated: '14-Apr-26 11:00 PM',
    targetDueDate: '20-May-26 05:00 PM',
    status: 'Open',
    dateCompleted: '-',
    isRecurring: true,
    userAlert: 'No',
    userList: 'Jane Smith',
    userGroup: 'Engineers',
    reminder: 'None'
  },
  {
    id: 123,
    source: 'Lamina Manifold Anode Wastage',
    action: 'Request original CP Design report',
    description: 'Check CP design report for original CP calculations on anode mass requirements and current output',
    comments: '',
    dateCreated: '24-Feb-26 09:46 PM',
    targetDueDate: '',
    status: 'Open',
    dateCompleted: '-',
    isRecurring: false,
    userAlert: 'Yes',
    userList: '',
    userGroup: 'Management',
    reminder: ''
  },
  {
    id: 112,
    source: 'Electrical Discontinuity',
    action: 'Electrical continuity clamp installation',
    description: 'It is recommended that an electrical continuity between the tree and the choke guide funnel be established through electrical jumper continuity clamp at the earliest opportunity to ensure adequate cathodic protection for the remaining service life.',
    comments: 'Awaiting parts shipment.',
    dateCreated: '11-Feb-26 02:15 AM',
    targetDueDate: '',
    status: 'Open',
    dateCompleted: '-',
    isRecurring: false,
    userAlert: 'Yes',
    userList: 'Mike Johnson',
    userGroup: 'Maintenance',
    reminder: 'Daily'
  },
  {
    id: 110,
    source: 'Flowlines Lateral Movement',
    action: 'Monitoring',
    description: 'Continue to monitor flowline lateral movement during the next planned inspection to ensure flowline integrity.',
    comments: '',
    dateCreated: '11-Feb-26 01:42 AM',
    targetDueDate: '10-Feb-27 04:00 PM',
    status: 'Open',
    dateCompleted: '-',
    isRecurring: true,
    userAlert: 'No',
    userList: '',
    userGroup: 'Inspectors',
    reminder: '1 Month Before'
  },
  {
    id: 136,
    source: 'SO_PLANNING',
    action: 'SO PRIO-0014-26 - Required Documents (TP/TRA)',
    description: 'Missing required documents for SO PRIO-0014-26: \u2022 TRA Document \u2022 1 document still outstanding.',
    comments: 'Escalated to planning lead.',
    dateCreated: '08-Jun-26 04:25 PM',
    targetDueDate: '08-Jun-26 04:25 PM',
    status: 'Overdue',
    dateCompleted: '-',
    isRecurring: false,
    userAlert: 'Yes',
    userList: 'Sarah Connor',
    userGroup: 'Planning',
    reminder: 'Immediate'
  },
  {
    id: 140,
    source: 'Corrosion Inhibitor Injection',
    action: 'Verify pump rate',
    description: 'Verify the injection rate of the corrosion inhibitor at the wellhead manifold to match the updated chemical program.',
    comments: 'Completed during morning shift.',
    dateCreated: '10-Jun-26 08:00 AM',
    targetDueDate: '10-Jun-26 12:00 PM',
    status: 'Closed',
    dateCompleted: '10-Jun-26 11:30 AM',
    isRecurring: false,
    userAlert: 'No',
    userList: 'Tech Ops',
    userGroup: 'Operations',
    reminder: ''
  },
  {
    id: 145,
    source: 'Pipeline Coating Defect',
    action: 'Schedule ROV inspection',
    description: 'Schedule a detailed ROV inspection for the suspected coating defect identified at KP 12.5.',
    comments: '',
    dateCreated: '15-Jun-26 09:15 AM',
    targetDueDate: '30-Jun-26 05:00 PM',
    status: 'Open',
    dateCompleted: '-',
    isRecurring: false,
    userAlert: 'Yes',
    userList: '',
    userGroup: 'Subsea',
    reminder: '2 Weeks Before'
  }
];

  constructor(private router: Router) {}

  navigateToActionDetail(id: number) {
    this.router.navigate(['/action-detail', id]);
  }
}
