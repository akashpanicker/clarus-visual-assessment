import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface UploadModalContext {
  componentId: string;
  subLocation?: string;
  category?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UploadModalService {
  private _isOpen = new Subject<boolean>();
  private _context = new Subject<UploadModalContext | null>();

  isOpen$ = this._isOpen.asObservable();
  context$ = this._context.asObservable();

  constructor() {}

  open(context: UploadModalContext) {
    this._context.next(context);
    this._isOpen.next(true);
  }

  close() {
    this._isOpen.next(false);
    this._context.next(null);
  }
}
