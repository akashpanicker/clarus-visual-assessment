import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PhotoViewerService {
  private _photoId = new BehaviorSubject<string | null>(null);
  private _subLocation = new BehaviorSubject<string>('');
  
  photoId$ = this._photoId.asObservable();
  subLocation$ = this._subLocation.asObservable();

  open(id: string, subLocation: string = '') {
    this._subLocation.next(subLocation);
    this._photoId.next(id);
  }

  close() {
    this._photoId.next(null);
    this._subLocation.next('');
  }
}
