import { Component, OnInit, ViewChild, ElementRef, HostListener, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { PhotoViewerService } from '../services/photo-viewer.service';

interface PhotoCardData {
  id: string;
  date: string;
  campaign: string;
  inspector: string;
  imageUrl?: string;
  hasAnomaly?: boolean;
}

@Component({
  selector: 'app-timeline-view',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './timeline-view.component.html',
  host: {
    class: 'flex-1 flex overflow-hidden relative'
  },
  styles: [`
    /* Hide scrollbar for Chrome, Safari and Opera */
    .scrollbar-hide::-webkit-scrollbar {
      display: none;
    }
    /* Hide scrollbar for IE, Edge and Firefox */
    .scrollbar-hide {
      -ms-overflow-style: none;  /* IE and Edge */
      scrollbar-width: none;  /* Firefox */
    }

    @keyframes subtle-pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.3); }
      100% { transform: scale(1); }
    }
    .animate-subtle-pulse {
      animation: subtle-pulse 2s infinite ease-in-out;
    }
    
    @keyframes slide-in {
      from { opacity: 0; transform: translateX(20px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .animate-slide-in {
      animation: slide-in 0.4s ease-out forwards;
      opacity: 0;
    }
  `]
})
export class TimelineViewComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;

  subLocation: string = '';
  selectedPhotos: Set<string> = new Set();
  
  showLeftArrow = false;
  showRightArrow = true;

  // Photos ordered from Newest to Oldest
  photos: PhotoCardData[] = [
    { id: "1", date: "03/15/2026", campaign: "2026 GVI", inspector: "J. Smith", imageUrl: "assets/flowline_lateral_movement.png" },
    { id: "2", date: "09/20/2024", campaign: "2024 GVI", inspector: "A. Costa", imageUrl: "assets/flowline_lateral_movement.png" },
    { id: "3", date: "03/10/2022", campaign: "2022 Subsea Inspection", inspector: "M. Silva", imageUrl: "assets/flowline_lateral_movement.png", hasAnomaly: true },
    { id: "4", date: "09/14/2020", campaign: "2020 GVI", inspector: "R. Oliveira", imageUrl: "assets/flowline_lateral_movement.png" },
    { id: "5", date: "09/14/2018", campaign: "2018 GVI", inspector: "J. Smith", imageUrl: "assets/flowline_lateral_movement.png" },
    { id: "6", date: "09/14/2015", campaign: "2015 GVI", inspector: "P. Santos", imageUrl: "assets/flowline_lateral_movement.png" },
  ];

  constructor(
    private route: ActivatedRoute, 
    private router: Router,
    private photoViewer: PhotoViewerService
  ) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.subLocation = params.get('subLocation') || '';
    });
  }

  private wheelHandler = (e: WheelEvent) => this.onWheel(e);

  ngAfterViewInit() {
    if (this.scrollContainer) {
      // Use passive: false to allow preventDefault
      this.scrollContainer.nativeElement.addEventListener('wheel', this.wheelHandler, { passive: false });
    }
  }

  ngOnDestroy() {
    if (this.scrollContainer) {
      this.scrollContainer.nativeElement.removeEventListener('wheel', this.wheelHandler);
    }
  }

  getYear(dateStr: string): string {
    return dateStr.substring(6); // Extracts year from MM/DD/YYYY
  }

  isLatest(photo: PhotoCardData): boolean {
    return photo === this.photos[0];
  }

  calculateSpacing(index: number): number {
    if (index === 0) return 0; // First item has no left margin
    
    const prevDate = new Date(this.photos[index - 1].date);
    const currDate = new Date(this.photos[index].date);
    const diffTime = Math.abs(currDate.getTime() - prevDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Min gap: 24px (for ~0 days)
    // Max gap: 120px (for ~1095 days, 3 years)
    const minGap = 24;
    const maxGap = 120;
    const maxDays = 1095;
    
    // Calculate proportional gap
    let gap = minGap + (diffDays * ((maxGap - minGap) / maxDays));
    
    return Math.min(Math.max(gap, minGap), maxGap);
  }

  // --- Scroll Navigation ---

  onWheel(event: WheelEvent) {
    // Only translate vertical scrolling into horizontal scrolling
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      
      if (this.scrollContainer) {
        this.scrollContainer.nativeElement.scrollBy({
          left: event.deltaY,
          behavior: 'auto'
        });
      }
    }
  }

  checkArrows() {
    if (!this.scrollContainer) return;
    const el = this.scrollContainer.nativeElement;
    
    this.showLeftArrow = el.scrollLeft > 2;
    this.showRightArrow = el.scrollLeft < (el.scrollWidth - el.clientWidth - 2);
  }

  onScroll() {
    this.checkArrows();
  }

  @HostListener('window:resize')
  onResize() {
    this.checkArrows();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') {
      this.scrollRight();
    } else if (event.key === 'ArrowLeft') {
      this.scrollLeft();
    } else if (event.key === 'Home') {
      this.scrollToOldest();
    } else if (event.key === 'End') {
      this.scrollToLatest();
      event.preventDefault(); // prevent scrolling the whole page down
    }
  }

  scrollLeft() {
    if (!this.scrollContainer) return;
    this.scrollContainer.nativeElement.scrollBy({ left: -384, behavior: 'smooth' });
  }

  scrollRight() {
    if (!this.scrollContainer) return;
    this.scrollContainer.nativeElement.scrollBy({ left: 384, behavior: 'smooth' });
  }

  scrollToOldest() {
    if (!this.scrollContainer) return;
    this.scrollContainer.nativeElement.scrollTo({ left: 0, behavior: 'smooth' });
  }

  scrollToLatest() {
    if (!this.scrollContainer) return;
    const el = this.scrollContainer.nativeElement;
    el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
  }

  // --- General Methods ---

  onBack() {
    this.router.navigate(['/gallery']);
  }

  onCompare() {
    this.router.navigate(['/comparison'], { 
      queryParams: { photos: Array.from(this.selectedPhotos).join(',') } 
    });
  }

  onViewPhoto(photoId: string) {
    this.photoViewer.open(photoId, this.subLocation);
  }

  // --- Selection Methods ---

  toggleSelection(photoId: string) {
    if (this.selectedPhotos.has(photoId)) {
      this.selectedPhotos.delete(photoId);
    } else {
      this.selectedPhotos.add(photoId);
    }
  }

  hasPhotoSelected(photoId: string): boolean {
    return this.selectedPhotos.has(photoId);
  }

  getSelectedPhotosList(): PhotoCardData[] {
    return Array.from(this.selectedPhotos)
      .map(id => this.photos.find(p => p.id === id))
      .filter((p): p is PhotoCardData => p !== undefined);
  }

  clearSelection() {
    this.selectedPhotos.clear();
  }
}
