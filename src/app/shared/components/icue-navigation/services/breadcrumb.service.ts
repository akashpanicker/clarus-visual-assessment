import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  HIERARCHY_API = {
    hierarchy_level_master: '/icue-hierarchy/hierarchy-level-master',
  };

  COMPONENT_API = {
    components_by_level_id: '/icue-component/icue-n-level-components-:id',
  };

  constructor(private httpClient: HttpClient) {}

  public fetchEntityMaster() {
    return this.httpClient.get(this.HIERARCHY_API.hierarchy_level_master, { params: { active_only: true } });
  }

  public fetchComponentsByLevelId(levelId: number) {
    let url = this.COMPONENT_API.components_by_level_id;
    url = url.replace(':id', levelId.toString());
    return this.httpClient.get(url);
  }
}
