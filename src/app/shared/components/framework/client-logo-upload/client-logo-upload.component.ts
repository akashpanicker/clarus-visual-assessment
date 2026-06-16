import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { FileUtil } from '@clarus-frontend-package/file-upload';
import { FILE_PATH_CONSTANTS } from '@clarus-shared/icue-model';
import { AppUtil } from '@clarus-frontend-shared/util';

interface DialogData {
  currentLogo: string | null;
  saveLogoFileName: (fileName: string) => Promise<boolean>;
}

@Component({
  selector: 'icue-client-logo-upload',
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  templateUrl: './client-logo-upload.component.html',
  styleUrls: ['./client-logo-upload.component.scss'],
})
export class ClientLogoUploadComponent {
  imagePreview: string | null = null;
  selectedFile: File | null = null;
  isSaving = false;
  isDragOver = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: DialogData,
    private dialogRef: MatDialogRef<ClientLogoUploadComponent>,
    private fileUtil: FileUtil,
    private appUtil: AppUtil,
  ) {
    if (data?.currentLogo) {
      this.imagePreview = data.currentLogo;
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.processFile(input.files[0]);
  }

  clearImage() {
    this.imagePreview = null;
    this.selectedFile = null;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processFile(files[0]);
    }
  }

  private processFile(file: File) {
    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      this.appUtil.showMsg('File size must be less than 2MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.appUtil.showMsg('Please select an image file');
      return;
    }

    this.selectedFile = file;

    // Create preview
    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreview = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async saveLogo() {
    if (!this.selectedFile) return;

    this.isSaving = true;

    try {
      const fileName = this.selectedFile.name;

      await this.fileUtil.uploadFile([this.selectedFile], FILE_PATH_CONSTANTS.CLIENT_LOGO, fileName);

      if (this.data?.saveLogoFileName) {
        await this.data.saveLogoFileName(fileName);
      }

      this.appUtil.showMsg('Logo uploaded successfully');
      this.dialogRef.close({ fileName, logoUrl: this.imagePreview });
    } catch (error) {
      console.error('Error saving logo:', error);
      this.appUtil.showMsg('Error uploading logo');
    } finally {
      this.isSaving = false;
    }
  }

  onClose() {
    this.dialogRef.close();
  }
}
