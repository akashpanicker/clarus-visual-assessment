import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, X, ZoomIn, ZoomOut, RotateCcw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Download, ExternalLink } from 'lucide-angular';
import { PhotoViewerService } from '../services/photo-viewer.service';

@Component({
  selector: 'app-full-screen-viewer',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './full-screen-viewer.component.html'
})
export class FullScreenViewerComponent implements OnInit {
  metadataCollapsed = false;
  photoId: string | null = null;
  subLocation: string = '';

  constructor(public photoViewer: PhotoViewerService) {}

  ngOnInit() {
    this.photoViewer.photoId$.subscribe(id => {
      this.photoId = id;
    });
    this.photoViewer.subLocation$.subscribe(loc => {
      this.subLocation = loc || 'West Side';
    });
  }

  @HostListener('window:keydown.escape', ['$event'])
  onEscape() {
    this.close();
  }

  close() {
    this.photoViewer.close();
  }

  toggleMetadata() {
    this.metadataCollapsed = !this.metadataCollapsed;
  }
}
