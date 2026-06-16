import { Route } from '@angular/router';

export const DOCUMENT_VIEWER_ROUTES: Route[] = [
  {
    path: '**',
    loadComponent: () =>
      import('./document-viewer.component').then((m) => m.DocumentViewerComponent),
  },
];
