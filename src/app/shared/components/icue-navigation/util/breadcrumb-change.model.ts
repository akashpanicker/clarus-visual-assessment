import { ComponentModel, LevelDetailModel } from '@clarus-shared/icue-model';

export interface BreadcrumbChangeEvent {
  type: 'level' | 'component';
  levelId?: number;
  componentId?: number;
  levelDetail?: LevelDetailModel;
  component?: ComponentModel;
  timestamp: number;
}
