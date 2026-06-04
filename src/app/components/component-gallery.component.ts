import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideAngularModule, ArrowLeft, Upload, MapPin, AlertTriangle, ChevronRight, ZoomIn, Download } from 'lucide-angular';
import { PhotoViewerService } from '../services/photo-viewer.service';
import { UploadModalService } from '../services/upload-modal.service';

interface PhotoCard {
  id: string;
  date: string;
  campaign: string;
  hasAnomaly?: boolean;
  imageUrl?: string;
}

interface SubLocation {
  name: string;
  photos: PhotoCard[];
}

@Component({
  selector: 'app-component-gallery',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './component-gallery.component.html',
  host: {
    class: 'flex-1 flex overflow-hidden'
  }
})
export class ComponentGalleryComponent {
  viewType: 'external' | 'internal' | 'general' = 'external';
  selectedInternalPosition: string = 'All';
  
  isCategoryDropdownOpen = false;
  selectedCategory = 'Category';
  categories = ['All', 'Feature', 'Anomalies'];

  selectCategory(category: string) {
    this.selectedCategory = category;
    this.isCategoryDropdownOpen = false;
  }
  
  selectedPhotoIds: Set<string> = new Set();
  selectedPhotos: PhotoCard[] = [];

  subLocations: SubLocation[] = [
    {
      name: "West Side",
      photos: [
        { id: "1", date: "03/2026", campaign: "GVI", imageUrl: "assets/flowline_lateral_movement.png" },
        { id: "2", date: "09/2024", campaign: "GVI", imageUrl: "assets/flowline_lateral_movement.png" },
        { id: "3", date: "03/2022", campaign: "Subsea", imageUrl: "assets/flowline_lateral_movement.png" },
        { id: "4", date: "09/2020", campaign: "GVI", imageUrl: "assets/flowline_lateral_movement.png" },
      ],
    },
    {
      name: "East Side",
      photos: [
        { id: "5", date: "03/2026", campaign: "GVI", hasAnomaly: true, imageUrl: "assets/subsea_pipeline_anomaly.png" },
        { id: "6", date: "09/2024", campaign: "GVI", imageUrl: "assets/subsea_pipeline_anomaly.png" },
        { id: "7", date: "03/2022", campaign: "Subsea", imageUrl: "assets/subsea_pipeline_anomaly.png" },
        { id: "8", date: "09/2020", campaign: "GVI", imageUrl: "assets/subsea_pipeline_anomaly.png" },
      ],
    },

    {
      name: "North Side",
      photos: [
        { id: "9", date: "03/2026", campaign: "GVI", imageUrl: "assets/subsea_pipeline_baseline.png" },
        { id: "10", date: "09/2024", campaign: "GVI", imageUrl: "assets/subsea_pipeline_baseline.png" },
        { id: "11", date: "03/2022", campaign: "Subsea", imageUrl: "assets/subsea_pipeline_baseline.png" },
        { id: "12", date: "09/2020", campaign: "GVI", imageUrl: "assets/subsea_pipeline_baseline.png" },
      ],
    },
    {
      name: "South Side",
      photos: [
        { id: "13", date: "03/2026", campaign: "GVI", imageUrl: "assets/flowline_lateral_movement.png" },
        { id: "14", date: "09/2024", campaign: "GVI", imageUrl: "assets/flowline_lateral_movement.png" },
        { id: "15", date: "03/2022", campaign: "Subsea", imageUrl: "assets/flowline_lateral_movement.png" },
        { id: "16", date: "09/2020", campaign: "GVI", imageUrl: "assets/flowline_lateral_movement.png" },
      ],
    },
  ];

  internalLocations: SubLocation[] = [
    {
      name: "12 O'Clock Position",
      photos: [
        { id: "17", date: "03/2026", campaign: "GVI", imageUrl: "assets/12 o'clock position.png" },
        { id: "18", date: "09/2024", campaign: "GVI", imageUrl: "assets/12 o'clock position.png" },
      ]
    },
    {
      name: "3 O'Clock Position",
      photos: [
        { id: "19", date: "03/2026", campaign: "GVI", imageUrl: "assets/3 o'clock position.png" },
      ]
    },
    {
      name: "6 O'Clock Position",
      photos: [
        { id: "20", date: "03/2026", campaign: "GVI", imageUrl: "assets/6 o'clock position.png" },
        { id: "21", date: "09/2024", campaign: "GVI", imageUrl: "assets/6 o'clock position.png" },
        { id: "22", date: "03/2022", campaign: "Subsea", imageUrl: "assets/6 o'clock position.png" },
      ]
    },
    {
      name: "9 O'Clock Position",
      photos: [
        { id: "23", date: "03/2026", campaign: "GVI", imageUrl: "assets/3 o'clock position.png" },
        { id: "24", date: "09/2024", campaign: "GVI", imageUrl: "assets/3 o'clock position.png" },
      ]
    }
  ];

  constructor(
    private router: Router, 
    private photoViewer: PhotoViewerService,
    private uploadModalService: UploadModalService
  ) {}

  setViewType(type: 'external' | 'internal' | 'general') {
    this.viewType = type;
  }

  openUploadModal(subLocation?: string) {
    this.uploadModalService.open({
      componentId: 'CA-AWP-01',
      subLocation: subLocation || '',
      category: 'Feature'
    });
  }

  scrollToSection(id: string) {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  getFilteredInternalLocations(): SubLocation[] {
    if (this.selectedInternalPosition === 'All') {
      return this.internalLocations;
    }
    return this.internalLocations.filter(loc => loc.name.startsWith(this.selectedInternalPosition));
  }

  onNavigateToTimeline(subLocation: string) {
    this.router.navigate(['/timeline', subLocation]);
  }

  onViewPhoto(photoId: string, subLocation: string) {
    this.photoViewer.open(photoId, subLocation);
  }

  get hasSelectedPhotos(): boolean {
    return this.selectedPhotoIds.size > 0;
  }

  isPhotoSelected(photoId: string): boolean {
    return this.selectedPhotoIds.has(photoId);
  }

  toggleSelection(event: Event, photo: PhotoCard) {
    event.stopPropagation();
    if (this.selectedPhotoIds.has(photo.id)) {
      this.selectedPhotoIds.delete(photo.id);
      this.selectedPhotos = this.selectedPhotos.filter(p => p.id !== photo.id);
    } else {
      this.selectedPhotoIds.add(photo.id);
      this.selectedPhotos.push(photo);
    }
  }

  clearSelection() {
    this.selectedPhotoIds.clear();
    this.selectedPhotos = [];
  }

  getSelectionCountForLocation(location: SubLocation): number {
    return location.photos.filter(p => this.selectedPhotoIds.has(p.id)).length;
  }

  onCompareSelected() {
    if (this.selectedPhotoIds.size >= 2) {
      this.router.navigate(['/comparison'], { 
        queryParams: { photos: Array.from(this.selectedPhotoIds).join(',') } 
      });
    }
  }
}
