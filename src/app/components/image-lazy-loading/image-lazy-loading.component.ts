import { Component, Input, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-image-lazy-loading',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="image-container" [class.loaded]="isLoaded" [class.error]="hasError">
      <img
        #image
        [src]="placeholderSrc"
        [alt]="alt"
        [class.loaded]="isLoaded"
        (load)="onImageLoad()"
        (error)="onImageError()"
        class="lazy-image"
        [style.background-color]="backgroundColor"
      />
      
      <div class="loading-overlay" *ngIf="!isLoaded && !hasError">
        <div class="loading-spinner">
          <i class="fas fa-spinner fa-spin"></i>
        </div>
      </div>
      
      <div class="error-overlay" *ngIf="hasError">
        <i class="fas fa-image"></i>
        <span>Resim yüklenemedi</span>
      </div>
    </div>
  `,
  styleUrls: ['./image-lazy-loading.component.scss']
})
export class ImageLazyLoadingComponent implements OnInit, AfterViewInit {
  @Input() src: string = '';
  @Input() alt: string = '';
  @Input() placeholderSrc: string = 'assets/images/placeholder.jpg';
  @Input() backgroundColor: string = '#f8f9fa';
  @Input() threshold: number = 0.1;
  
  @ViewChild('image') imageElement!: ElementRef<HTMLImageElement>;
  
  isLoaded = false;
  hasError = false;
  observer: IntersectionObserver | null = null;

  ngOnInit(): void {
    // Component initialization
  }

  ngAfterViewInit(): void {
    this.setupIntersectionObserver();
  }

  private setupIntersectionObserver(): void {
    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              this.loadImage();
              this.observer?.unobserve(entry.target);
            }
          });
        },
        {
          threshold: this.threshold,
          rootMargin: '50px'
        }
      );

      if (this.imageElement?.nativeElement) {
        this.observer.observe(this.imageElement.nativeElement);
      }
    } else {
      // Fallback for browsers without IntersectionObserver
      this.loadImage();
    }
  }

  private loadImage(): void {
    if (this.src && this.imageElement?.nativeElement) {
      this.imageElement.nativeElement.src = this.src;
    }
  }

  onImageLoad(): void {
    this.isLoaded = true;
    this.hasError = false;
  }

  onImageError(): void {
    this.hasError = true;
    this.isLoaded = false;
    
    // Fallback to placeholder
    if (this.imageElement?.nativeElement) {
      this.imageElement.nativeElement.src = this.placeholderSrc;
    }
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}
