import { Routes } from '@angular/router';
import { ComponentGalleryComponent } from './components/component-gallery.component';
import { TimelineViewComponent } from './components/timeline-view.component';
import { ComparisonViewComponent } from './components/comparison-view.component';
import { AlertCenterComponent } from './components/alert-center/alert-center.component';
import { ActionComponent } from './components/action/action.component';
import { ActionDetailComponent } from './components/action-detail/action-detail.component';
import { MetricsComponent } from './components/metrics/metrics.component';

export const routes: Routes = [
  { path: '', redirectTo: 'gallery', pathMatch: 'full' },
  { path: 'gallery', component: ComponentGalleryComponent },
  { path: 'timeline/:subLocation', component: TimelineViewComponent },
  { path: 'comparison', component: ComparisonViewComponent },
  { path: 'alerts', component: AlertCenterComponent },
  { path: 'action', component: ActionComponent },
  { path: 'action-detail/:id', component: ActionDetailComponent },
  { path: 'metrics', component: MetricsComponent }
];
