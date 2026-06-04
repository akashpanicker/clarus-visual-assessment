import { Component } from '@angular/core';

@Component({
  selector: 'app-breadcrumb-arrow',
  standalone: true,
  template: `
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="mx-1 shrink-0"
    >
      <path
        d="M6 4L10 8L6 12"
        stroke="#6c757d"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `,
})
export class BreadcrumbArrowComponent {}
