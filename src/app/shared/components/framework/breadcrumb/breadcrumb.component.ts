import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { BreadcrumbLabelService } from '../services/breadcrumb.service';


import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from "@angular/material/toolbar";
import { TranslateModule } from '@ngx-translate/core';

interface Breadcrumb {
    label: string;
    url: string;
    icon?: string;
}

@Component({
    selector: 'icue-breadcrumb',
    imports: [TranslateModule, MatToolbarModule, MatButtonModule, RouterModule],
    templateUrl: './breadcrumb.component.html',
    styleUrls: ['./breadcrumb.component.css'] // Optional: for any custom styling
})
export class BreadcrumbComponent implements OnInit {
    breadcrumbs: Breadcrumb[] = [];

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private labelService: BreadcrumbLabelService
    ) {}

    ngOnInit() {
        this.router.events
            .pipe(filter(event => event instanceof NavigationEnd))
            .subscribe(() => {
                this.breadcrumbs = [];
                this.buildBreadcrumbs(this.route.root, '');
            });
    }

    private async buildBreadcrumbs(route: ActivatedRoute, currentUrl: string): Promise<void> {
        for (const child of route.children) {
            const snapshot = child.snapshot;
            const routePath = snapshot.url.map(seg => seg.path).join('/');
            const fullPath = routePath ? `${currentUrl}/${routePath}` : currentUrl;

            const breadcrumbData = snapshot.data['breadcrumb'];

            if (breadcrumbData && fullPath) {
                const fullPaths = fullPath.split('/');
                let label = fullPaths[fullPaths.length - 1];
                const icon = breadcrumbData.icon;

                // // Handle dynamic label fetching
                // if (breadcrumbData.dynamic && breadcrumbData.param && breadcrumbData.type) {
                //     const id = snapshot.params[breadcrumbData.param];
                //     label = await this.labelService.getLabel(breadcrumbData.type, id);
                // }

                this.breadcrumbs.push({ label, url: fullPath, icon });
            }


            await this.buildBreadcrumbs(child, fullPath);
        }
    }
}
