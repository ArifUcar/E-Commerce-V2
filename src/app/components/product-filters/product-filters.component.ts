import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';

import { ProductFilter } from '../../models/product.model';
import * as ProductActions from '../../store/actions/product.actions';
import * as ProductSelectors from '../../store/selectors/product.selectors';

@Component({
  selector: 'app-product-filters',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <!-- Filter Button -->
    <button 
      (click)="openFilters()" 
      class="filter-btn"
      [class.active]="hasActiveFilters()"
    >
      <span class="btn-icon">⚙️</span>
      <span class="btn-text">Filtreler</span>
      <span *ngIf="hasActiveFilters()" class="filter-count">{{ getActiveFilterCount() }}</span>
    </button>

    <!-- Modal Overlay -->
    <div *ngIf="isModalOpen" class="modal-overlay" (click)="closeFilters()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <!-- Modal Header -->
        <div class="modal-header">
          <h3 class="modal-title">Filtreler</h3>
          <button (click)="closeFilters()" class="close-btn">✕</button>
        </div>

        <!-- Modal Body -->
        <div class="modal-body">
          <form [formGroup]="filterForm" class="filters-form">
            <!-- Category Filter -->
            <div class="filter-group">
              <label class="filter-label">Kategori</label>
              <select formControlName="category" class="filter-select">
                <option value="">Tüm Kategoriler</option>
                <option *ngFor="let category of categories$ | async" [value]="category.id">
                  {{ category.name }}
                </option>
              </select>
            </div>

            <!-- Price Range Filter -->
            <div class="filter-group">
              <label class="filter-label">Fiyat Aralığı</label>
              <div class="price-range">
                <input 
                  type="number" 
                  formControlName="minPrice" 
                  placeholder="Min"
                  class="price-input"
                />
                <span class="price-separator">-</span>
                <input 
                  type="number" 
                  formControlName="maxPrice" 
                  placeholder="Max"
                  class="price-input"
                />
              </div>
            </div>

            <!-- Brand Filter -->
            <div class="filter-group">
              <label class="filter-label">Marka</label>
              <select formControlName="brand" class="filter-select">
                <option value="">Tüm Markalar</option>
                <option *ngFor="let brand of availableBrands" [value]="brand">
                  {{ brand }}
                </option>
              </select>
            </div>

            <!-- Tags Filter -->
            <div class="filter-group">
              <label class="filter-label">Etiketler</label>
              <div class="tags-container">
                <label *ngFor="let tag of availableTags" class="tag-checkbox">
                  <input 
                    type="checkbox" 
                    [value]="tag"
                    (change)="onTagChange($event, tag)"
                    [checked]="isTagSelected(tag)"
                  />
                  <span class="tag-text">{{ tag }}</span>
                </label>
              </div>
            </div>
          </form>
        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <button (click)="clearAllFilters()" class="clear-btn">
            Temizle
          </button>
          <button (click)="applyFilters()" class="apply-btn">
            Uygula
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .filter-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      color: #333;
      transition: all 0.2s;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }

    .filter-btn:hover {
      background: #f8fafc;
      border-color: #cbd5e0;
    }

    .filter-btn.active {
      background: #667eea;
      color: white;
      border-color: #667eea;
    }

    .btn-icon {
      font-size: 1rem;
    }

    .btn-text {
      font-weight: 500;
    }

    .filter-count {
      background: #ff6b6b;
      color: white;
      padding: 0.2rem 0.5rem;
      border-radius: 10px;
      font-size: 0.7rem;
      font-weight: 600;
      min-width: 18px;
      text-align: center;
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal-content {
      background: white;
      border-radius: 8px;
      width: 100%;
      max-width: 400px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid #e2e8f0;
    }

    .modal-title {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 600;
      color: #333;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 1.2rem;
      color: #666;
      cursor: pointer;
      padding: 0.25rem;
      border-radius: 4px;
    }

    .close-btn:hover {
      background: #f1f5f9;
      color: #333;
    }

    .modal-body {
      padding: 1.5rem;
    }

    .filters-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .filter-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .filter-label {
      font-size: 0.9rem;
      font-weight: 500;
      color: #333;
    }

    .filter-select {
      padding: 0.5rem;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 0.9rem;
      outline: none;
    }

    .filter-select:focus {
      border-color: #667eea;
    }

    .price-range {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .price-input {
      flex: 1;
      padding: 0.5rem;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      font-size: 0.9rem;
      outline: none;
    }

    .price-input:focus {
      border-color: #667eea;
    }

    .price-separator {
      color: #666;
      font-weight: 500;
    }

    .tags-container {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .tag-checkbox {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
      padding: 0.25rem 0.5rem;
      background: #f8fafc;
      border-radius: 4px;
      font-size: 0.8rem;
      transition: background 0.2s;
    }

    .tag-checkbox:hover {
      background: #e2e8f0;
    }

    .tag-checkbox input[type="checkbox"] {
      margin: 0;
    }

    .tag-text {
      color: #333;
    }

    .modal-footer {
      display: flex;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-top: 1px solid #e2e8f0;
      justify-content: flex-end;
    }

    .clear-btn {
      padding: 0.5rem 1rem;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      color: #666;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s;
    }

    .clear-btn:hover {
      background: #e2e8f0;
      color: #333;
    }

    .apply-btn {
      padding: 0.5rem 1rem;
      background: #667eea;
      border: 1px solid #667eea;
      border-radius: 4px;
      color: white;
      cursor: pointer;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all 0.2s;
    }

    .apply-btn:hover {
      background: #5a67d8;
      border-color: #5a67d8;
    }

    @media (max-width: 768px) {
      .modal-content {
        max-width: 95vw;
        margin: 0.5rem;
      }
      
      .modal-body {
        padding: 1rem;
      }
      
      .modal-footer {
        padding: 1rem;
      }
    }
  `]
})
export class ProductFiltersComponent implements OnInit, OnDestroy {
  @Output() filtersChanged = new EventEmitter<any>();

  private destroy$ = new Subject<void>();
  
  filterForm!: FormGroup;
  categories$: Observable<any[]>;
  availableBrands = ['Nike', 'Adidas', 'Puma', 'Under Armour', 'New Balance'];
  availableTags = ['Spor', 'Günlük', 'Resmi', 'Casual', 'Vintage', 'Modern'];
  selectedTags: string[] = [];
  
  isModalOpen = false;

  constructor(
    private fb: FormBuilder,
    private store: Store
  ) {
    this.categories$ = this.store.select(ProductSelectors.selectCategories);
    this.initForm();
  }

  ngOnInit(): void {
    this.setupFormListeners();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.filterForm = this.fb.group({
      category: [''],
      minPrice: [''],
      maxPrice: [''],
      brand: ['']
    });
  }

  private setupFormListeners(): void {
    this.filterForm.valueChanges.pipe(
      takeUntil(this.destroy$),
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(filters => {
      // Don't emit automatically, wait for apply button
    });
  }

  openFilters(): void {
    this.isModalOpen = true;
  }

  closeFilters(): void {
    this.isModalOpen = false;
  }

  applyFilters(): void {
    const filters = {
      ...this.filterForm.value,
      tags: this.selectedTags
    };
    this.filtersChanged.emit(filters);
    this.closeFilters();
  }

  clearAllFilters(): void {
    this.filterForm.reset();
    this.selectedTags = [];
  }

  onTagChange(event: any, tag: string): void {
    if (event.target.checked) {
      if (!this.selectedTags.includes(tag)) {
        this.selectedTags.push(tag);
      }
    } else {
      this.selectedTags = this.selectedTags.filter(t => t !== tag);
    }
  }

  isTagSelected(tag: string): boolean {
    return this.selectedTags.includes(tag);
  }

  hasActiveFilters(): boolean {
    const formValue = this.filterForm.value;
    return !!(formValue.category || formValue.minPrice || formValue.maxPrice || 
              formValue.brand || this.selectedTags.length > 0);
  }

  getActiveFilterCount(): number {
    let count = 0;
    const formValue = this.filterForm.value;
    
    if (formValue.category) count++;
    if (formValue.minPrice || formValue.maxPrice) count++;
    if (formValue.brand) count++;
    count += this.selectedTags.length;
    
    return count;
  }
}
