import { Routes } from '@angular/router';
import { ComponentGalleryComponent } from './components/component-gallery.component';
import { TimelineViewComponent } from './components/timeline-view.component';
import { ComparisonViewComponent } from './components/comparison-view.component';

export const routes: Routes = [
  { path: '', redirectTo: 'gallery', pathMatch: 'full' },
  { path: 'gallery', component: ComponentGalleryComponent },
  { path: 'timeline/:subLocation', component: TimelineViewComponent },
  { path: 'comparison', component: ComparisonViewComponent }
];
