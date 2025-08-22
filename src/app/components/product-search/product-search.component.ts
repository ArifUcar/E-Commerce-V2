import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { map } from 'rxjs/operators';

import * as ProductActions from '../../store/actions/product.actions';
import * as ProductSelectors from '../../store/selectors/product.selectors';

@Component({
  selector: 'app-product-search',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="search-container">
      <!-- Compact Search Input -->
      <div class="search-input-wrapper">
        <input 
          type="text" 
          formControlName="searchQuery"
          placeholder="Ürün ara..."
          class="search-input"
        />
        <button 
          type="button"
          (click)="clearSearch()" 
          class="clear-btn"
          *ngIf="hasSearchQuery()"
        >
          ✕
        </button>
      </div>

      <!-- Compact Suggestions -->
      <div *ngIf="showSuggestions && (suggestions$ | async) && (suggestions$ | async)!.length > 0" class="suggestions">
        <div 
          *ngFor="let suggestion of (suggestions$ | async) || []; trackBy: trackBySuggestion" 
          class="suggestion"
          (click)="selectSuggestion(suggestion)"
        >
          {{ suggestion }}
        </div>
      </div>

      <!-- Compact Recent Searches -->
      <div *ngIf="recentSearches.length > 0 && !hasSearchQuery()" class="recent">
        <div class="recent-title">Son aramalar:</div>
        <div class="recent-tags">
          <span 
            *ngFor="let search of recentSearches; trackBy: trackBySearch" 
            class="tag"
            (click)="selectRecentSearch(search)"
          >
            {{ search }}
          </span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .search-container {
      background: white;
      border-radius: 8px;
      padding: 1rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      margin-bottom: 1rem;
    }

    .search-input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .search-input {
      width: 100%;
      padding: 0.75rem 2.5rem 0.75rem 1rem;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      font-size: 0.9rem;
      outline: none;
      transition: border-color 0.2s;
    }

    .search-input:focus {
      border-color: #667eea;
    }

    .clear-btn {
      position: absolute;
      right: 0.5rem;
      background: none;
      border: none;
      color: #999;
      cursor: pointer;
      padding: 0.25rem;
      font-size: 0.8rem;
      border-radius: 3px;
    }

    .clear-btn:hover {
      background: #f1f5f9;
      color: #666;
    }

    .suggestions {
      margin-top: 0.5rem;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: white;
      max-height: 150px;
      overflow-y: auto;
    }

    .suggestion {
      padding: 0.5rem 1rem;
      cursor: pointer;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.85rem;
      transition: background 0.2s;
    }

    .suggestion:hover {
      background: #f8fafc;
    }

    .suggestion:last-child {
      border-bottom: none;
    }

    .recent {
      margin-top: 0.75rem;
      padding-top: 0.75rem;
      border-top: 1px solid #f1f5f9;
    }

    .recent-title {
      font-size: 0.8rem;
      color: #666;
      margin-bottom: 0.5rem;
      font-weight: 500;
    }

    .recent-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .tag {
      padding: 0.25rem 0.5rem;
      background: #f1f5f9;
      border-radius: 4px;
      font-size: 0.75rem;
      color: #666;
      cursor: pointer;
      transition: background 0.2s;
    }

    .tag:hover {
      background: #e2e8f0;
      color: #333;
    }

    @media (max-width: 768px) {
      .search-container {
        padding: 0.75rem;
      }
      
      .search-input {
        padding: 0.6rem 2rem 0.6rem 0.75rem;
        font-size: 0.85rem;
      }
    }
  `]
})
export class ProductSearchComponent implements OnInit, OnDestroy {
  @Output() searchChanged = new EventEmitter<string>();

  private destroy$ = new Subject<void>();
  
  searchForm!: FormGroup;
  loading$: Observable<boolean>;
  searchError$: Observable<string | null>;
  searchResults$: Observable<any[]>;
  currentQuery$: Observable<number>;
  suggestions$: Observable<string[]>;
  
  showSuggestions = false;
  recentSearches: string[] = [];
  popularSearches = ['Şapka', 'Kasket', 'Bere', 'Spor', 'Günlük', 'Resmi'];

  constructor(
    private fb: FormBuilder,
    private store: Store
  ) {
    this.loading$ = this.store.select(ProductSelectors.selectSearchLoading);
    this.searchError$ = this.store.select(ProductSelectors.selectSearchError);
    this.searchResults$ = this.store.select(ProductSelectors.selectSearchResults);
    this.currentQuery$ = this.store.select(ProductSelectors.selectCurrentPage);
    this.suggestions$ = this.store.select(ProductSelectors.selectSearchResults).pipe(
      map(results => results?.map(r => r.name).slice(0, 5) || [])
    );
    
    this.initForm();
  }

  ngOnInit(): void {
    this.setupFormListeners();
    this.loadRecentSearches();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.searchForm = this.fb.group({
      searchQuery: ['']
    });
  }

  private setupFormListeners(): void {
    this.searchForm.get('searchQuery')?.valueChanges.pipe(
      takeUntil(this.destroy$),
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      if (query && query.length >= 2) {
        this.showSuggestions = true;
        this.performSearch(query);
      } else {
        this.showSuggestions = false;
        this.clearSearchResults();
      }
    });
  }

  private performSearch(query: string): void {
    this.store.dispatch(ProductActions.searchProducts({ query }));
    this.searchChanged.emit(query);
    this.addToRecentSearches(query);
  }

  private clearSearchResults(): void {
    // Clear search results when query is empty
  }

  private addToRecentSearches(query: string): void {
    if (!this.recentSearches.includes(query)) {
      this.recentSearches.unshift(query);
      this.recentSearches = this.recentSearches.slice(0, 5);
      this.saveRecentSearches();
    }
  }

  private loadRecentSearches(): void {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      this.recentSearches = JSON.parse(saved);
    }
  }

  private saveRecentSearches(): void {
    localStorage.setItem('recentSearches', JSON.stringify(this.recentSearches));
  }

  trackBySuggestion(index: number, suggestion: string): string {
    return suggestion;
  }

  trackBySearch(index: number, search: string): string {
    return search;
  }

  selectSuggestion(suggestion: string): void {
    this.searchForm.patchValue({ searchQuery: suggestion });
    this.showSuggestions = false;
    this.performSearch(suggestion);
  }

  selectRecentSearch(search: string): void {
    this.searchForm.patchValue({ searchQuery: search });
    this.performSearch(search);
  }

  selectPopularSearch(search: string): void {
    this.searchForm.patchValue({ searchQuery: search });
    this.performSearch(search);
  }

  clearSearch(): void {
    this.searchForm.reset();
    this.showSuggestions = false;
    this.clearSearchResults();
    this.searchChanged.emit('');
  }

  hasSearchQuery(): boolean {
    return !!(this.searchForm.get('searchQuery')?.value);
  }

  hasSearchResults(): boolean {
    let hasResults = false;
    this.searchResults$.pipe(takeUntil(this.destroy$)).subscribe(results => {
      hasResults = results && results.length > 0;
    });
    return hasResults;
  }

  retrySearch(): void {
    const query = this.searchForm.get('searchQuery')?.value;
    if (query) {
      this.performSearch(query);
    }
  }
}
