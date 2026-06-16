import { Injectable } from "@angular/core";

@Injectable({ providedIn: 'root' })
export class BreadcrumbLabelService {
    getLabel(type: string, id: string): Promise<string> {
        switch (type) {
            case 'node':
                return Promise.resolve(`Node #${id}`);
            case 'user':
                return Promise.resolve(`User ${id}`);
            // Add more cases based on your route types
            default:
                return Promise.resolve(id);
        }
    }
}
