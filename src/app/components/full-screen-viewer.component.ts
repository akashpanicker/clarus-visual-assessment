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

  // Zoom & Pan State
  zoomScale = 1;
  translateX = 0;
  translateY = 0;
  isDragging = false;
  private startX = 0;
  private startY = 0;

  constructor(public photoViewer: PhotoViewerService) {}

  ngOnInit() {
    this.photoViewer.photoId$.subscribe(id => {
      this.photoId = id;
      this.resetZoom();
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

  zoomIn() {
    this.zoomScale = Math.min(this.zoomScale + 0.25, 4);
  }

  zoomOut() {
    this.zoomScale = Math.max(this.zoomScale - 0.25, 1);
    if (this.zoomScale === 1) {
      this.resetZoom();
    }
  }

  resetZoom() {
    this.zoomScale = 1;
    this.translateX = 0;
    this.translateY = 0;
    this.isDragging = false;
  }

  startPan(event: MouseEvent) {
    if (this.zoomScale > 1) {
      event.preventDefault();
      this.isDragging = true;
      this.startX = event.clientX - this.translateX;
      this.startY = event.clientY - this.translateY;
    }
  }

  pan(event: MouseEvent) {
    if (this.isDragging) {
      event.preventDefault();
      this.translateX = event.clientX - this.startX;
      this.translateY = event.clientY - this.startY;
    }
  }

  endPan() {
    this.isDragging = false;
  }

  handleWheel(event: WheelEvent) {
    event.preventDefault();
    const zoomFactor = 0.1;
    if (event.deltaY < 0) {
      this.zoomScale = Math.min(this.zoomScale + zoomFactor, 4);
    } else {
      this.zoomScale = Math.max(this.zoomScale - zoomFactor, 1);
      if (this.zoomScale === 1) {
        this.resetZoom();
      }
    }
  }
}
