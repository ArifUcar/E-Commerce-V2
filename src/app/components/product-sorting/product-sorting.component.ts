import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil } from 'rxjs';

import { ProductSort } from '../../models/product.model';
import * as ProductActions from '../../store/actions/product.actions';
import * as ProductSelectors from '../../store/selectors/product.selectors';

@Component({
  selector: 'app-product-sorting',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Sort Button -->
    <button 
      (click)="openSorting()" 
      class="sort-btn"
      [class.active]="hasActiveSort()"
    >
      <span class="btn-icon">📊</span>
      <span class="btn-text">Sıralama</span>
      <span *ngIf="hasActiveSort()" class="sort-indicator">{{ getCurrentSortText() }}</span>
    </button>

    <!-- Modal Overlay -->
    <div *ngIf="isModalOpen" class="modal-overlay" (click)="closeSorting()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <!-- Modal Header -->
        <div class="modal-header">
          <h3 class="modal-title">Sıralama Seçenekleri</h3>
          <button (click)="closeSorting()" class="close-btn">✕</button>
        </div>

        <!-- Modal Body -->
        <div class="modal-body">
          <div class="sorting-options">
            <!-- Name Sorting -->
            <div class="sort-option">
              <label class="sort-label">İsme Göre</label>
              <div class="sort-buttons">
                <button 
                  (click)="setSort('name', 'asc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('name', 'asc')"
                >
                  A → Z
                </button>
                <button 
                  (click)="setSort('name', 'desc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('name', 'desc')"
                >
                  Z → A
                </button>
              </div>
            </div>

            <!-- Price Sorting -->
            <div class="sort-option">
              <label class="sort-label">Fiyata Göre</label>
              <div class="sort-buttons">
                <button 
                  (click)="setSort('price', 'asc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('price', 'asc')"
                >
                  Düşük → Yüksek
                </button>
                <button 
                  (click)="setSort('price', 'desc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('price', 'desc')"
                >
                  Yüksek → Düşük
                </button>
              </div>
            </div>

            <!-- Date Sorting -->
            <div class="sort-option">
              <label class="sort-label">Tarihe Göre</label>
              <div class="sort-buttons">
                <button 
                  (click)="setSort('createdAt', 'desc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('createdAt', 'desc')"
                >
                  En Yeni
                </button>
                <button 
                  (click)="setSort('createdAt', 'asc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('createdAt', 'asc')"
                >
                  En Eski
                </button>
              </div>
            </div>

            <!-- Rating Sorting -->
            <div class="sort-option">
              <label class="sort-label">Puana Göre</label>
              <div class="sort-buttons">
                <button 
                  (click)="setSort('rating', 'desc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('rating', 'desc')"
                >
                  En Yüksek
                </button>
                <button 
                  (click)="setSort('rating', 'asc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('rating', 'asc')"
                >
                  En Düşük
                </button>
              </div>
            </div>

            <!-- Popularity Sorting -->
            <div class="sort-option">
              <label class="sort-label">Popülerliğe Göre</label>
              <div class="sort-buttons">
                <button 
                  (click)="setSort('popularity', 'desc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('popularity', 'desc')"
                >
                  En Popüler
                </button>
                <button 
                  (click)="setSort('popularity', 'asc')"
                  class="sort-option-btn"
                  [class.active]="isSortActive('popularity', 'asc')"
                >
                  En Az Popüler
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <button (click)="clearSort()" class="clear-btn">
            Temizle
          </button>
          <button (click)="applySorting()" class="apply-btn">
            Uygula
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .sort-btn {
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

    .sort-btn:hover {
      background: #f8fafc;
      border-color: #cbd5e0;
    }

    .sort-btn.active {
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

    .sort-indicator {
      background: #ff6b6b;
      color: white;
      padding: 0.2rem 0.5rem;
      border-radius: 10px;
      font-size: 0.7rem;
      font-weight: 600;
      max-width: 80px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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
      max-width: 450px;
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

    .sorting-options {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .sort-option {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .sort-label {
      font-size: 0.9rem;
      font-weight: 600;
      color: #333;
      margin-bottom: 0.5rem;
    }

    .sort-buttons {
      display: flex;
      gap: 0.5rem;
    }

    .sort-option-btn {
      flex: 1;
      padding: 0.75rem 1rem;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.85rem;
      color: #666;
      transition: all 0.2s;
      text-align: center;
    }

    .sort-option-btn:hover {
      background: #f8fafc;
      border-color: #cbd5e0;
      color: #333;
    }

    .sort-option-btn.active {
      background: #667eea;
      color: white;
      border-color: #667eea;
      font-weight: 600;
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

      .sort-buttons {
        flex-direction: column;
      }
    }
  `]
})
export class ProductSortingComponent implements OnInit, OnDestroy {
  @Output() sortChanged = new EventEmitter<any>();

  private destroy$ = new Subject<void>();
  
  currentSort: { field: string; direction: string } | null = null;
  isModalOpen = false;

  constructor(
    private store: Store
  ) {}

  ngOnInit(): void {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openSorting(): void {
    this.isModalOpen = true;
  }

  closeSorting(): void {
    this.isModalOpen = false;
  }

  setSort(field: string, direction: string): void {
    this.currentSort = { field, direction };
  }

  applySorting(): void {
    if (this.currentSort) {
      this.sortChanged.emit(this.currentSort);
    }
    this.closeSorting();
  }

  clearSort(): void {
    this.currentSort = null;
  }

  isSortActive(field: string, direction: string): boolean {
    return this.currentSort?.field === field && this.currentSort?.direction === direction;
  }

  hasActiveSort(): boolean {
    return this.currentSort !== null;
  }

  getCurrentSortText(): string {
    if (!this.currentSort) return '';
    
    const { field, direction } = this.currentSort;
    
    switch (field) {
      case 'name':
        return direction === 'asc' ? 'A→Z' : 'Z→A';
      case 'price':
        return direction === 'asc' ? 'Düşük→Yüksek' : 'Yüksek→Düşük';
      case 'createdAt':
        return direction === 'desc' ? 'En Yeni' : 'En Eski';
      case 'rating':
        return direction === 'desc' ? 'En Yüksek' : 'En Düşük';
      case 'popularity':
        return direction === 'desc' ? 'En Popüler' : 'En Az Popüler';
      default:
        return 'Sıralandı';
    }
  }
}
