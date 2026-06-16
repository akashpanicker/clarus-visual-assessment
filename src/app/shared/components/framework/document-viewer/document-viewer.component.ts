import { Component, OnDestroy, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, UrlSegment } from '@angular/router';
import { FileUtil } from '@clarus-frontend-package/file-upload';

type ViewMode = 'embed' | 'image' | 'download' | 'loading' | 'error';

@Component({
  selector: 'icue-document-viewer',
  standalone: true,
  imports: [],
  templateUrl: './document-viewer.component.html',
  styleUrls: ['./document-viewer.component.scss'],
})
export class DocumentViewerComponent implements OnInit, OnDestroy {
  fileName = '';
  filePath = '';
  mode: ViewMode = 'loading';
  errorMessage = '';
  safeUrl: SafeResourceUrl | null = null;
  mimeType = '';

  private objectUrl: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private fileUtil: FileUtil,
    private sanitizer: DomSanitizer,
  ) {}

  ngOnInit(): void {
    this.route.url.subscribe((segments: UrlSegment[]) => {
      if (!segments.length) {
        this.fail('No document specified.');
        return;
      }
      this.fileName = segments[segments.length - 1].path;
      this.filePath = segments
        .slice(0, -1)
        .map((s) => s.path)
        .join('/');
      this.mimeType = this.guessMime(this.fileName);
      this.load();
    });
  }

  ngOnDestroy(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  private async load(): Promise<void> {
    try {
      const blobUrl = await this.fileUtil.getBlobUrl(this.fileName, this.filePath);
      if (!blobUrl) {
        this.fail('Document could not be loaded.');
        return;
      }
      this.objectUrl = blobUrl;
      this.mode = this.pickMode(this.mimeType, this.fileName);
      if (this.mode === 'embed' || this.mode === 'image') {
        this.safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl);
      } else if (this.mode === 'download') {
        this.triggerDownload(this.objectUrl, this.fileName);
      }
    } catch (err: any) {
      this.fail(err?.message || 'Failed to load document.');
    }
  }

  private pickMode(mime: string, name: string): ViewMode {
    const lower = name.toLowerCase();
    if (mime.startsWith('image/')) return 'image';
    if (mime === 'application/pdf' || lower.endsWith('.pdf')) return 'embed';
    if (mime.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.csv')) return 'embed';
    if (mime.startsWith('video/') || mime.startsWith('audio/')) return 'embed';
    return 'download';
  }

  private guessMime(name: string): string {
    const lower = name.toLowerCase();
    if (lower.endsWith('.pdf')) return 'application/pdf';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.gif')) return 'image/gif';
    if (lower.endsWith('.bmp')) return 'image/bmp';
    if (lower.endsWith('.svg')) return 'image/svg+xml';
    if (lower.endsWith('.txt')) return 'text/plain';
    if (lower.endsWith('.csv')) return 'text/csv';
    if (lower.endsWith('.mp4')) return 'video/mp4';
    if (lower.endsWith('.webm')) return 'video/webm';
    if (lower.endsWith('.mp3')) return 'audio/mpeg';
    return 'application/octet-stream';
  }

  private triggerDownload(url: string, name: string): void {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  private fail(message: string): void {
    this.mode = 'error';
    this.errorMessage = message;
  }
}
