import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { Subscription } from 'rxjs';
import { UploadModalService, UploadModalContext } from '../services/upload-modal.service';

export interface UploadFile {
  file: File;
  id: string;
  thumbnailUrl: string | null;
  progress: number;
  status: 'waiting' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
}

type ModalState = 'empty' | 'files_added' | 'uploading' | 'complete';

@Component({
  selector: 'app-upload-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './upload-modal.component.html',
  styles: [`
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
  `]
})
export class UploadModalComponent implements OnInit, OnDestroy {
  isOpen = false;
  context: UploadModalContext | null = null;
  
  uploadForm!: FormGroup;
  modalState: ModalState = 'empty';
  
  files: UploadFile[] = [];
  isDragging = false;
  
  // Animation state
  showOverlay = false;
  showModal = false;
  
  // Simulated upload progress
  overallProgress = 0;
  uploadInterval: any;
  
  private subs = new Subscription();

  constructor(
    private uploadModalService: UploadModalService,
    private fb: FormBuilder
  ) {
    this.initForm();
  }

  ngOnInit() {
    this.subs.add(
      this.uploadModalService.isOpen$.subscribe(open => {
        if (open) {
          this.isOpen = true;
          // small delay to trigger CSS animations
          setTimeout(() => {
            this.showOverlay = true;
            this.showModal = true;
          }, 10);
        } else {
          this.showModal = false;
          this.showOverlay = false;
          setTimeout(() => {
            this.isOpen = false;
            this.resetState();
          }, 200);
        }
      })
    );

    this.subs.add(
      this.uploadModalService.context$.subscribe(ctx => {
        this.context = ctx;
        if (ctx) {
          this.uploadForm.patchValue({
            subLocation: ctx.subLocation || '',
            category: ctx.category || 'Feature'
          });
        }
      })
    );
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
    if (this.uploadInterval) clearInterval(this.uploadInterval);
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    
    this.uploadForm = this.fb.group({
      subLocation: ['', Validators.required],
      category: ['Feature', Validators.required],
      campaign: [''],
      dateTaken: [today, Validators.required],
      inspector: [''],
      description: ['']
    });
  }

  close() {
    if (this.modalState === 'uploading') return; // prevent close during upload, or confirm
    this.uploadModalService.close();
  }

  @HostListener('document:keydown.escape', ['$event'])
  onKeydownHandler(event: KeyboardEvent) {
    if (this.isOpen && this.modalState !== 'uploading') {
      this.close();
    }
  }

  // --- Drag and Drop Logic ---

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (this.modalState === 'uploading') return;
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    
    if (this.modalState === 'uploading') return;

    if (event.dataTransfer?.files) {
      this.handleFiles(Array.from(event.dataTransfer.files));
    }
  }

  onFileSelected(event: any) {
    if (event.target.files) {
      this.handleFiles(Array.from(event.target.files));
      event.target.value = null; // reset
    }
  }

  handleFiles(newFiles: File[]) {
    for (const file of newFiles) {
      // Validation
      let error: string | undefined;
      const isImage = file.type === 'image/jpeg' || file.type === 'image/png';
      if (!isImage) {
        error = 'Unsupported format (PNG, JPEG only)';
      } else if (file.size > 25 * 1024 * 1024) { // 25MB
        error = 'File exceeds 25MB limit';
      } else {
        // Check duplicate
        const duplicate = this.files.find(f => f.file.name === file.name && f.file.size === file.size);
        if (duplicate) {
          // just a warning or skip, let's mark as duplicate error for simplicity
          error = 'File already added';
        }
      }

      const uploadFile: UploadFile = {
        file,
        id: Math.random().toString(36).substring(7),
        thumbnailUrl: null,
        progress: 0,
        status: 'waiting',
        errorMessage: error
      };

      this.files.push(uploadFile);

      if (!error && isImage) {
        this.generateThumbnail(uploadFile);
      }
    }
    
    if (this.files.length > 0 && this.modalState === 'empty') {
      this.modalState = 'files_added';
    }
  }

  generateThumbnail(uploadFile: UploadFile) {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      uploadFile.thumbnailUrl = e.target.result;
    };
    reader.readAsDataURL(uploadFile.file);
  }

  removeFile(id: string) {
    this.files = this.files.filter(f => f.id !== id);
    if (this.files.length === 0) {
      this.modalState = 'empty';
    }
  }

  // --- Helpers ---

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  getTotalValidSize(): string {
    const bytes = this.files.filter(f => !f.errorMessage).reduce((acc, curr) => acc + curr.file.size, 0);
    return this.formatSize(bytes);
  }

  getValidFilesCount(): number {
    return this.files.filter(f => !f.errorMessage).length;
  }

  getFailedFilesCount(): number {
    return this.files.filter(f => f.status === 'error').length;
  }

  getUploadedFilesCount(): number {
    return this.files.filter(f => f.status === 'success').length;
  }

  canUpload(): boolean {
    return this.uploadForm.valid && this.getValidFilesCount() > 0 && this.modalState === 'files_added';
  }

  get descriptionLength(): number {
    return this.uploadForm.get('description')?.value?.length || 0;
  }

  // --- Upload Simulation ---

  startUpload() {
    if (!this.canUpload()) return;
    
    this.uploadForm.disable();
    this.modalState = 'uploading';
    this.overallProgress = 0;
    
    // Reset statuses
    this.files.forEach(f => {
      if (!f.errorMessage) {
        f.status = 'waiting';
        f.progress = 0;
      }
    });

    const validFiles = this.files.filter(f => !f.errorMessage);
    let currentIndex = 0;

    const simulateNextFile = () => {
      if (currentIndex >= validFiles.length) {
        // Complete
        setTimeout(() => {
          this.modalState = 'complete';
        }, 500);
        return;
      }

      const file = validFiles[currentIndex];
      file.status = 'uploading';
      file.progress = 0;

      // Make 3rd file fail for demonstration if there are exactly 3 valid files and it's the last one
      const shouldFail = (validFiles.length > 2 && currentIndex === 2);

      this.uploadInterval = setInterval(() => {
        file.progress += Math.floor(Math.random() * 15) + 10;
        
        if (shouldFail && file.progress > 60) {
          clearInterval(this.uploadInterval);
          file.status = 'error';
          file.errorMessage = 'Server error';
          currentIndex++;
          simulateNextFile();
          return;
        }

        if (file.progress >= 100) {
          file.progress = 100;
          file.status = 'success';
          clearInterval(this.uploadInterval);
          currentIndex++;
          simulateNextFile();
        }

        // Update overall progress based on finished files + current file progress
        const totalProgress = (currentIndex * 100) + file.progress;
        this.overallProgress = Math.floor(totalProgress / validFiles.length);

      }, 100);
    };

    simulateNextFile();
  }

  cancelUpload() {
    if (this.uploadInterval) clearInterval(this.uploadInterval);
    this.files.forEach(f => {
      if (f.status === 'uploading' || f.status === 'waiting') {
        f.status = 'error';
        f.errorMessage = 'Upload cancelled';
      }
    });
    this.modalState = 'complete'; // Show partial success / error
  }

  resetState() {
    this.files = [];
    this.modalState = 'empty';
    this.overallProgress = 0;
    this.uploadForm.enable();
    this.initForm(); // Reset to defaults
    if (this.context) {
      this.uploadForm.patchValue({
        subLocation: this.context.subLocation || '',
        category: this.context.category || 'Feature'
      });
    }
  }

  uploadMore() {
    this.resetState();
  }

  done() {
    this.close();
  }
}
