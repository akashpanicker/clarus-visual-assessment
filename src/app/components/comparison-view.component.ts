import { Component, OnInit, ViewChildren, QueryList, ElementRef } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { LucideAngularModule, ArrowLeft, Plus, Columns, Layers, SplitSquareHorizontal, ZoomIn, ZoomOut, Maximize2, Calendar, Download, ExternalLink } from 'lucide-angular';
import { PhotoViewerService } from '../services/photo-viewer.service';

type ViewMode = "side-by-side" | "overlay" | "slider";

interface PhotoDetails {
  id: string;
  date: string;
  campaign: string;
  inspector: string;
  imageUrl: string;
}

@Component({
  selector: 'app-comparison-view',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './comparison-view.component.html',
  host: {
    class: 'flex-1 flex flex-col overflow-hidden bg-[#f8f9fa]'
  }
})
export class ComparisonViewComponent implements OnInit {
  viewMode: ViewMode = "side-by-side";
  syncZoom: boolean = true;
  sliderPosition: number = 50;
  overlayOpacity: number = 50;
  
  photos: PhotoDetails[] = [];

  zoomLevels: { [id: string]: number } = {};

  @ViewChildren('scrollContainer') scrollContainers!: QueryList<ElementRef>;

  constructor(
    private location: Location,
    private route: ActivatedRoute,
    private photoViewer: PhotoViewerService
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['photos']) {
        const ids = params['photos'].split(',');
        this.photos = ids.map((id: string) => this.getMockPhotoDetails(id));
        this.photos.forEach(p => this.zoomLevels[p.id] = 1);
        
        if (this.photos.length > 2 && (this.viewMode === 'slider' || this.viewMode === 'overlay')) {
          this.viewMode = 'side-by-side';
        }
      }
    });
  }

  getMockPhotoDetails(id: string): PhotoDetails {
    let imageUrl = 'assets/flowline_lateral_movement.png';
    const numId = parseInt(id, 10);
    
    if (numId >= 5 && numId <= 8) {
      imageUrl = 'assets/subsea_pipeline_anomaly.png';
    } else if (numId >= 9 && numId <= 12) {
      imageUrl = 'assets/subsea_pipeline_baseline.png';
    } else if (numId === 17 || numId === 18) {
      imageUrl = "assets/12 o'clock position.png";
    } else if (numId === 19 || numId === 23 || numId === 24) {
      imageUrl = "assets/3 o'clock position.png";
    } else if (numId === 20 || numId === 21 || numId === 22) {
      imageUrl = "assets/6 o'clock position.png";
    }

    let year = '2026';
    let month = '03';
    let campaign = 'GVI';
    
    if (numId % 4 === 2) { year = '2024'; month = '09'; }
    else if (numId % 4 === 3) { year = '2022'; month = '03'; campaign = 'Subsea'; }
    else if (numId % 4 === 0) { year = '2020'; month = '09'; }

    return {
      id,
      date: `${month}/${year}`,
      campaign,
      inspector: numId % 2 === 0 ? 'A. Costa' : 'J. Smith',
      imageUrl
    };
  }

  setViewMode(mode: ViewMode) {
    if ((mode === 'slider' || mode === 'overlay') && this.photos.length !== 2) {
      return;
    }
    this.viewMode = mode;
  }

  toggleSyncZoom() {
    this.syncZoom = !this.syncZoom;
  }

  onZoomIn(event: Event, id: string, container: HTMLElement) {
    event.stopPropagation();
    this.applyZoom(id, 0.25, container, undefined);
  }

  onZoomOut(event: Event, id: string, container: HTMLElement) {
    event.stopPropagation();
    this.applyZoom(id, -0.25, container, undefined);
  }

  onWheel(event: WheelEvent, id: string, container: HTMLElement) {
    // Zoom on wheel scroll
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    this.applyZoom(id, delta, container, event);
  }

  private applyZoom(id: string, delta: number, container: HTMLElement, event?: WheelEvent) {
    const oldScale = this.zoomLevels[id] || 1;
    const newScale = Math.max(Math.min(oldScale + delta, 4), 1);
    
    if (oldScale === newScale) return;

    // Calculate mouse position relative to container
    const rect = container.getBoundingClientRect();
    const mouseX = event ? event.clientX - rect.left : container.clientWidth / 2;
    const mouseY = event ? event.clientY - rect.top : container.clientHeight / 2;

    // Find the unscaled image point under the mouse
    const imageX = (container.scrollLeft + mouseX) / oldScale;
    const imageY = (container.scrollTop + mouseY) / oldScale;

    // Function to set the new scroll position
    const adjustScroll = (target: HTMLElement) => {
      target.scrollLeft = (imageX * newScale) - mouseX;
      target.scrollTop = (imageY * newScale) - mouseY;
    };

    if (this.syncZoom) {
      Object.keys(this.zoomLevels).forEach(key => {
        this.zoomLevels[key] = newScale;
      });
      // Wait for layout update, then adjust scroll for all tracked containers
      setTimeout(() => {
        this.scrollContainers.forEach(ref => adjustScroll(ref.nativeElement));
      });
    } else {
      this.zoomLevels[id] = newScale;
      setTimeout(() => adjustScroll(container));
    }
  }

  getPhotoStyle(id: string) {
    const scale = this.zoomLevels[id] || 1;
    return {
      'width': `${scale * 100}%`,
      'height': `${scale * 100}%`,
      'max-width': 'none',
      'object-fit': 'cover',
      'transform-origin': '0 0',
      'transition': 'width 0.1s ease-out, height 0.1s ease-out'
    };
  }

  onBack() {
    this.location.back();
  }

  onViewPhoto(photoId: string) {
    this.photoViewer.open(photoId);
  }
  
  onSliderChange(event: Event) {
    this.sliderPosition = +(event.target as HTMLInputElement).value;
  }
  
  onOpacityChange(event: Event) {
    this.overlayOpacity = +(event.target as HTMLInputElement).value;
  }
}
