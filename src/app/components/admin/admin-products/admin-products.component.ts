import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable, Subject, takeUntil, switchMap, forkJoin } from 'rxjs';
import { Product } from '../../../models/product.model';
import { AppState } from '../../../store/app.state';
import { ProductService } from '../../../services/product.service';
import { StorageService } from '../../../services/storage.service';
import * as ProductActions from '../../../store/actions/product.actions';
import { selectProducts, selectProductLoading, selectProductError } from '../../../store/selectors/product.selectors';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="products-management">
      <div class="page-header">
        <h2>Ürün Yönetimi</h2>
        <button class="btn-primary" (click)="openAddProductModal()">
          <span>➕</span>
          Yeni Ürün Ekle
        </button>
      </div>

      <!-- Filters and Search -->
      <div class="filters-section">
        <div class="search-box">
          <input 
            type="text" 
            placeholder="Ürün ara..." 
            class="search-input"
            [(ngModel)]="searchTerm"
            (input)="onSearch()"
          >
          <button class="search-btn">🔍</button>
        </div>
        
        <div class="filter-controls">
          <select class="filter-select" [(ngModel)]="selectedCategory" (change)="onFilterChange()">
            <option value="">Tüm Kategoriler</option>
            <option value="baseball">Baseball Şapkaları</option>
            <option value="trucker">Trucker Şapkaları</option>
            <option value="fitted">Fitted Şapkalar</option>
            <option value="snapback">Snapback Şapkalar</option>
            <option value="bucket">Bucket Şapkalar</option>
          </select>
          
          <select class="filter-select" [(ngModel)]="selectedStatus" (change)="onFilterChange()">
            <option value="">Tüm Durumlar</option>
            <option value="active">Aktif</option>
            <option value="inactive">Pasif</option>
            <option value="out-of-stock">Stokta Yok</option>
          </select>
        </div>
      </div>

      <!-- Loading State -->
      <div class="loading-container" *ngIf="productsLoading$ | async">
        <div class="loading-spinner">
          <i class="fas fa-spinner fa-spin"></i>
          <p>Ürünler yükleniyor...</p>
        </div>
      </div>

      <!-- Error State -->
      <div class="error-container" *ngIf="productsError$ | async as error">
        <div class="error-message">
          <i class="fas fa-exclamation-triangle"></i>
          <h3>Hata Oluştu</h3>
          <p>{{ error }}</p>
          <button class="retry-btn" (click)="loadProducts()">Tekrar Dene</button>
        </div>
      </div>

      <!-- Products Table -->
      <div class="products-table" *ngIf="!(productsLoading$ | async)">
        <table>
          <thead>
            <tr>
              <th>Ürün</th>
              <th>Kategori</th>
              <th>Fiyat</th>
              <th>Stok</th>
              <th>Durum</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of filteredProducts; trackBy: trackByProductId">
              <td class="product-cell">
                <img 
                  [src]="product.images?.[0]?.url || 'assets/images/placeholder.jpg'" 
                  [alt]="product.name" 
                  class="product-image"
                  (error)="$event.target.src = 'assets/images/placeholder.jpg'"
                >
                <div class="product-info">
                  <h4>{{ product.name }}</h4>
                  <p>{{ product.description | slice:0:50 }}{{ product.description.length > 50 ? '...' : '' }}</p>
                </div>
              </td>
              <td>{{ product.category }}</td>
              <td>{{ product.price | currency:'TRY':'symbol':'1.2-2' }}</td>
              <td>{{ product.stock }}</td>
              <td>
                <span class="status-badge" [class]="getStatusClass(product)">
                  {{ getStatusText(product) }}
                </span>
              </td>
              <td class="actions">
                <button class="btn-edit" (click)="editProduct(product)" title="Düzenle">✏️</button>
                <button class="btn-delete" (click)="deleteProduct(product)" title="Sil">🗑️</button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Empty State -->
        <div class="empty-state" *ngIf="filteredProducts.length === 0">
          <div class="empty-icon">
            <i class="fas fa-box-open"></i>
          </div>
          <h3>Ürün Bulunamadı</h3>
          <p>{{ searchTerm || selectedCategory || selectedStatus ? 'Arama kriterlerinize uygun ürün bulunamadı.' : 'Henüz ürün eklenmemiş.' }}</p>
          <button class="btn-primary" (click)="openAddProductModal()" *ngIf="!searchTerm && !selectedCategory && !selectedStatus">
            İlk Ürünü Ekle
          </button>
        </div>
      </div>

      <!-- Pagination -->
      <div class="pagination" *ngIf="filteredProducts.length > 0">
        <button class="btn-page" [disabled]="currentPage === 1" (click)="previousPage()">←</button>
        <button 
          class="btn-page" 
          [class.active]="currentPage === page" 
          *ngFor="let page of getPageNumbers()"
          (click)="goToPage(page)"
        >
          {{ page }}
        </button>
        <button class="btn-page" [disabled]="currentPage === totalPages" (click)="nextPage()">→</button>
      </div>
    </div>

    <!-- Add/Edit Product Modal -->
    <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>{{ editingProduct ? 'Ürün Düzenle' : 'Yeni Ürün Ekle' }}</h3>
          <button class="close-btn" (click)="closeModal()">×</button>
        </div>

        <form [formGroup]="productForm" (ngSubmit)="onSubmit()" class="product-form">
          <div class="form-row">
            <div class="form-group">
              <label for="name">Ürün Adı *</label>
              <input 
                type="text" 
                id="name" 
                formControlName="name" 
                placeholder="Ürün adını girin"
                class="form-input"
              >
              <div class="error-message" *ngIf="productForm.get('name')?.invalid && productForm.get('name')?.touched">
                Ürün adı zorunludur
              </div>
            </div>

            <div class="form-group">
              <label for="category">Kategori *</label>
              <select id="category" formControlName="category" class="form-select">
                <option value="">Kategori seçin</option>
                <option value="baseball">Baseball Şapkaları</option>
                <option value="trucker">Trucker Şapkaları</option>
                <option value="fitted">Fitted Şapkalar</option>
                <option value="snapback">Snapback Şapkalar</option>
                <option value="bucket">Bucket Şapkalar</option>
              </select>
              <div class="error-message" *ngIf="productForm.get('category')?.invalid && productForm.get('category')?.touched">
                Kategori seçimi zorunludur
              </div>
            </div>
          </div>

          <div class="form-group">
            <label for="description">Açıklama</label>
            <textarea 
              id="description" 
              formControlName="description" 
              placeholder="Ürün açıklamasını girin"
              class="form-textarea"
              rows="3"
            ></textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="price">Fiyat (₺) *</label>
              <input 
                type="number" 
                id="price" 
                formControlName="price" 
                placeholder="0.00"
                class="form-input"
                min="0"
                step="0.01"
              >
              <div class="error-message" *ngIf="productForm.get('price')?.invalid && productForm.get('price')?.touched">
                Geçerli bir fiyat girin
              </div>
            </div>

            <div class="form-group">
              <label for="stock">Stok Miktarı *</label>
              <input 
                type="number" 
                id="stock" 
                formControlName="stock" 
                placeholder="0"
                class="form-input"
                min="0"
              >
              <div class="error-message" *ngIf="productForm.get('stock')?.invalid && productForm.get('stock')?.touched">
                Geçerli bir stok miktarı girin
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="sku">SKU</label>
              <input 
                type="text" 
                id="sku" 
                formControlName="sku" 
                placeholder="Stok kodu"
                class="form-input"
              >
            </div>

            <div class="form-group">
              <label for="weight">Ağırlık (g)</label>
              <input 
                type="number" 
                id="weight" 
                formControlName="weight" 
                placeholder="0"
                class="form-input"
                min="0"
              >
            </div>
          </div>

          <div class="form-group">
            <label for="images">Ürün Fotoğrafları</label>
            <div class="image-upload-container">
              <div class="file-upload-area" (click)="fileInput.click()" (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)" (drop)="onDrop($event)">
                <div class="upload-icon">📷</div>
                <p>Fotoğraf yüklemek için tıklayın veya sürükleyin</p>
                <p class="upload-hint">PNG, JPG, JPEG (Max: 5MB)</p>
              </div>
              <input 
                #fileInput
                type="file" 
                multiple 
                accept="image/*" 
                (change)="onFileSelected($event)"
                style="display: none;"
              >
            </div>
            
            <!-- Preview Images -->
            <div class="image-preview-container" *ngIf="selectedImages.length > 0">
              <h4>Seçilen Fotoğraflar:</h4>
              <div class="image-preview-grid">
                <div class="image-preview-item" *ngFor="let image of selectedImages; let i = index">
                  <img [src]="image.preview" [alt]="'Preview ' + (i + 1)" class="preview-image">
                  <button type="button" class="remove-image-btn" (click)="removeImage(i)">×</button>
                </div>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="checkbox-label">
              <input type="checkbox" formControlName="isActive">
              <span class="checkmark"></span>
              Ürün aktif
            </label>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeModal()">İptal</button>
            <button type="submit" class="btn-primary" [disabled]="productForm.invalid || submitting">
              <span *ngIf="submitting" class="loading-spinner"></span>
              {{ editingProduct ? 'Güncelle' : 'Ekle' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .products-management {
      max-width: 1200px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    }

    .page-header h2 {
      color: #2c3e50;
      margin: 0;
      font-size: 28px;
    }

    .btn-primary {
      background: #3498db;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      transition: background 0.3s ease;
    }

    .btn-primary:hover:not(:disabled) {
      background: #2980b9;
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .filters-section {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
    }

    .search-box {
      display: flex;
      align-items: center;
    }

    .search-input {
      padding: 10px 15px;
      border: 1px solid #ddd;
      border-radius: 6px 0 0 6px;
      border-right: none;
      font-size: 14px;
      min-width: 250px;
    }

    .search-btn {
      padding: 10px 15px;
      background: #3498db;
      color: white;
      border: none;
      border-radius: 0 6px 6px 0;
      cursor: pointer;
    }

    .filter-controls {
      display: flex;
      gap: 15px;
    }

    .filter-select {
      padding: 10px 15px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 14px;
      min-width: 150px;
    }

    .loading-container, .error-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 400px;
      text-align: center;
    }

    .loading-spinner {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #3498db;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-right: 10px;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .error-message {
      color: #e74c3c;
      background: #fdf2f2;
      padding: 20px;
      border-radius: 8px;
      border: 1px solid #fecaca;
    }

    .retry-btn {
      background: #3498db;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      cursor: pointer;
      margin-top: 15px;
    }

    .products-table {
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin-bottom: 20px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th {
      background: #f8f9fa;
      padding: 15px;
      text-align: left;
      font-weight: 600;
      color: #2c3e50;
      border-bottom: 1px solid #e9ecef;
    }

    td {
      padding: 15px;
      border-bottom: 1px solid #e9ecef;
      vertical-align: middle;
    }

    .product-cell {
      display: flex;
      align-items: center;
      gap: 15px;
    }

    .product-image {
      width: 50px;
      height: 50px;
      border-radius: 6px;
      object-fit: cover;
    }

    .product-info h4 {
      margin: 0 0 5px 0;
      color: #2c3e50;
      font-size: 16px;
    }

    .product-info p {
      margin: 0;
      color: #7f8c8d;
      font-size: 14px;
    }

    .status-badge {
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
    }

    .status-badge.active {
      background: #d4edda;
      color: #155724;
    }

    .status-badge.inactive {
      background: #f8d7da;
      color: #721c24;
    }

    .status-badge.out-of-stock {
      background: #fff3cd;
      color: #856404;
    }

    .actions {
      display: flex;
      gap: 8px;
    }

    .btn-edit, .btn-delete {
      padding: 8px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 16px;
      transition: all 0.3s ease;
    }

    .btn-edit {
      background: #f39c12;
      color: white;
    }

    .btn-edit:hover {
      background: #e67e22;
    }

    .btn-delete {
      background: #e74c3c;
      color: white;
    }

    .btn-delete:hover {
      background: #c0392b;
    }

    .empty-state {
      text-align: center;
      padding: 60px 20px;
      color: #7f8c8d;
    }

    .empty-icon {
      font-size: 48px;
      margin-bottom: 20px;
      color: #bdc3c7;
    }

    .pagination {
      display: flex;
      justify-content: center;
      gap: 10px;
    }

    .btn-page {
      padding: 10px 15px;
      border: 1px solid #ddd;
      background: white;
      cursor: pointer;
      border-radius: 6px;
      transition: all 0.3s ease;
    }

    .btn-page:hover:not(:disabled) {
      background: #f8f9fa;
    }

    .btn-page.active {
      background: #3498db;
      color: white;
      border-color: #3498db;
    }

    .btn-page:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .modal-content {
      background: white;
      border-radius: 8px;
      width: 90%;
      max-width: 600px;
      max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #e9ecef;
    }

    .modal-header h3 {
      margin: 0;
      color: #2c3e50;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #7f8c8d;
    }

    .product-form {
      padding: 20px;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }

    .form-group {
      margin-bottom: 20px;
    }

    .form-group label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      color: #2c3e50;
    }

    .form-input, .form-select, .form-textarea {
      width: 100%;
      padding: 10px 15px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 14px;
      transition: border-color 0.3s ease;
    }

    .form-input:focus, .form-select:focus, .form-textarea:focus {
      outline: none;
      border-color: #3498db;
    }

    .form-textarea {
      resize: vertical;
      min-height: 80px;
    }

    .form-help {
      display: block;
      margin-top: 5px;
      font-size: 12px;
      color: #7f8c8d;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      cursor: pointer;
      gap: 10px;
    }

    .checkbox-label input[type="checkbox"] {
      width: auto;
      margin: 0;
    }

    .error-message {
      color: #e74c3c;
      font-size: 12px;
      margin-top: 5px;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 15px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e9ecef;
    }

    .btn-secondary {
      background: #95a5a6;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 16px;
    }

    .btn-secondary:hover {
      background: #7f8c8d;
    }

    /* Fotoğraf yükleme stilleri */
    .image-upload-container {
      margin-top: 10px;
    }

    .file-upload-area {
      border: 2px dashed #ddd;
      border-radius: 8px;
      padding: 30px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s ease;
      background: #f8f9fa;
    }

    .file-upload-area:hover {
      border-color: #3498db;
      background: #e3f2fd;
    }

    .file-upload-area.dragover {
      border-color: #3498db;
      background: #e3f2fd;
      transform: scale(1.02);
    }

    .file-upload-area.dragover .upload-icon {
      color: #3498db;
    }

    .upload-icon {
      font-size: 48px;
      margin-bottom: 15px;
      color: #7f8c8d;
    }

    .file-upload-area p {
      margin: 5px 0;
      color: #2c3e50;
    }

    .upload-hint {
      font-size: 12px;
      color: #95a5a6;
      margin-top: 5px;
    }

    .image-preview-container {
      margin-top: 20px;
    }

    .image-preview-container h4 {
      margin-bottom: 15px;
      color: #2c3e50;
    }

    .image-preview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 15px;
    }

    .image-preview-item {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .preview-image {
      width: 100%;
      height: 120px;
      object-fit: cover;
      display: block;
    }

    .remove-image-btn {
      position: absolute;
      top: 5px;
      right: 5px;
      background: #e74c3c;
      color: white;
      border: none;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.3s ease;
    }

    .remove-image-btn:hover {
      background: #c0392b;
    }

    @media (max-width: 768px) {
      .filters-section {
        flex-direction: column;
        align-items: stretch;
      }

      .search-input {
        min-width: auto;
        flex: 1;
      }

      .filter-controls {
        flex-direction: column;
      }

      .products-table {
        overflow-x: auto;
      }

      .product-cell {
        min-width: 200px;
      }

      .form-row {
        grid-template-columns: 1fr;
      }

      .modal-content {
        width: 95%;
        margin: 20px;
      }
    }
  `]
})
export class AdminProductsComponent implements OnInit, OnDestroy {
  products$: Observable<Product[]>;
  productsLoading$: Observable<boolean>;
  productsError$: Observable<string | null>;
  
  searchTerm = '';
  selectedCategory = '';
  selectedStatus = '';
  currentPage = 1;
  pageSize = 10;
  totalPages = 1;
  
  showModal = false;
  editingProduct: Product | null = null;
  submitting = false;
  
  // Fotoğraf yükleme için yeni property'ler
  selectedImages: Array<{ file: File; preview: string }> = [];
  
  productForm: FormGroup;
  
  private destroy$ = new Subject<void>();

  constructor(
    private store: Store<AppState>,
    private productService: ProductService,
    private fb: FormBuilder,
    private storageService: StorageService
  ) {
    this.products$ = this.store.select(selectProducts);
    this.productsLoading$ = this.store.select(selectProductLoading);
    this.productsError$ = this.store.select(selectProductError);
    
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      category: ['', Validators.required],
      description: [''],
      price: [0, [Validators.required, Validators.min(0)]],
      stock: [0, [Validators.required, Validators.min(0)]],
      sku: [''],
      weight: [0],
      imageUrls: [''],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProducts(): void {
    this.store.dispatch(ProductActions.loadProducts({}));
  }

  get filteredProducts(): Product[] {
    let products: Product[] = [];
    
    this.products$.pipe(takeUntil(this.destroy$)).subscribe(p => products = p);
    
    if (this.searchTerm) {
      products = products.filter(p => 
        p.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    if (this.selectedCategory) {
      products = products.filter(p => p.category === this.selectedCategory);
    }
    
    if (this.selectedStatus) {
      if (this.selectedStatus === 'active') {
        products = products.filter(p => p.isActive);
      } else if (this.selectedStatus === 'inactive') {
        products = products.filter(p => !p.isActive);
      } else if (this.selectedStatus === 'out-of-stock') {
        products = products.filter(p => p.stock === 0);
      }
    }
    
    this.totalPages = Math.ceil(products.length / this.pageSize);
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return products.slice(startIndex, startIndex + this.pageSize);
  }

  onSearch(): void {
    this.currentPage = 1;
  }

  onFilterChange(): void {
    this.currentPage = 1;
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  goToPage(page: number): void {
    this.currentPage = page;
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  openAddProductModal(): void {
    this.editingProduct = null;
    this.productForm.reset({
      name: '',
      category: '',
      description: '',
      price: 0,
      stock: 0,
      sku: '',
      weight: 0,
      imageUrls: '',
      isActive: true
    });
    this.showModal = true;
  }

  editProduct(product: Product): void {
    this.editingProduct = product;
    this.productForm.patchValue({
      name: product.name,
      category: product.category,
      description: product.description,
      price: product.price,
      stock: product.stock,
      sku: product.sku,
      weight: product.weight,
      imageUrls: product.images?.map(img => img.url).join('\n') || '',
      isActive: product.isActive
    });
    this.showModal = true;
  }

  deleteProduct(product: Product): void {
    if (confirm(`"${product.name}" ürününü silmek istediğinizden emin misiniz?`)) {
      this.store.dispatch(ProductActions.deleteProduct({ productId: product.id }));
    }
  }

  closeModal(): void {
    this.showModal = false;
    this.editingProduct = null;
    this.submitting = false;
    this.selectedImages = [];
    this.productForm.reset();
  }

  // Fotoğraf yükleme metodları
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement;
    target.classList.add('dragover');
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement;
    target.classList.remove('dragover');
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    
    const target = event.currentTarget as HTMLElement;
    target.classList.remove('dragover');
    
    const files = event.dataTransfer?.files;
    if (files) {
      this.processFiles(Array.from(files));
    }
  }

  onFileSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const files = target.files;
    if (files) {
      this.processFiles(Array.from(files));
    }
  }

  private processFiles(files: File[]): void {
    files.forEach(file => {
      if (file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024) { // 5MB limit
        const reader = new FileReader();
        reader.onload = (e) => {
          const preview = e.target?.result as string;
          this.selectedImages.push({ file, preview });
        };
        reader.readAsDataURL(file);
      } else {
        alert(`${file.name} geçersiz dosya türü veya çok büyük (Max: 5MB)`);
      }
    });
  }

  removeImage(index: number): void {
    this.selectedImages.splice(index, 1);
  }

  onSubmit(): void {
    if (this.productForm.valid) {
      console.log('🔄 Form submit başladı');
      const formValue = this.productForm.value;
      
      // Fotoğrafları işle
      if (this.selectedImages.length > 0) {
        console.log('📸 Fotoğraflar yükleniyor...', this.selectedImages.length);
        this.submitting = true;
        
        const uploadTasks = this.selectedImages.map((image, index) => {
          const fileName = `products/${Date.now()}_${index}_${image.file.name}`;
          console.log(`📤 Fotoğraf yükleniyor: ${fileName}`);
          return this.storageService.uploadFile(image.file, fileName);
        });

        forkJoin(uploadTasks).subscribe({
          next: (urls) => {
            console.log('✅ Fotoğraflar başarıyla yüklendi:', urls);
            this.uploadImagesToProduct(urls);
          },
          error: (error) => {
            console.error('❌ Fotoğraf yükleme hatası:', error);
            let errorMessage = 'Fotoğraflar yüklenirken hata oluştu.';
            
            if (error.code) {
              switch (error.code) {
                case 'storage/unauthorized':
                  errorMessage = 'Firebase Storage erişim hatası. Lütfen yetkileri kontrol edin.';
                  break;
                case 'storage/quota-exceeded':
                  errorMessage = 'Depolama kotası aşıldı. Lütfen daha küçük dosyalar deneyin.';
                  break;
                default:
                  errorMessage = `Firebase hatası: ${error.code}`;
              }
            } else if (error.message) {
              errorMessage = error.message;
            }
            
            alert('❌ Hata: ' + errorMessage);
            this.submitting = false;
          }
        });
      } else if (formValue.imageUrls) {
        // Eski URL'leri kullan (geriye uyumluluk için)
        const imageUrls = formValue.imageUrls.split('\n').filter((url: string) => url.trim());
        console.log('🔗 Mevcut URL\'ler kullanılıyor:', imageUrls);
        this.uploadImagesToProduct(imageUrls);
      } else {
        console.log('📸 Fotoğraf yok, ürün fotoğrafsız oluşturuluyor');
        this.uploadImagesToProduct([]);
      }
    } else {
      console.error('❌ Form geçersiz:', this.productForm.errors);
      alert('❌ Form hatalarını kontrol edin!');
    }
  }

  private uploadImagesToProduct(imageUrls: string[]): void {
    try {
      console.log('🔄 Ürün oluşturuluyor...', { imageUrls: imageUrls.length });
      
      const productData: Partial<Product> = {
        name: this.productForm.value.name,
        category: this.productForm.value.category,
        description: this.productForm.value.description,
        price: this.productForm.value.price,
        stock: this.productForm.value.stock,
        sku: this.productForm.value.sku,
        weight: this.productForm.value.weight,
        isActive: this.productForm.value.isActive,
        images: imageUrls.map((url, index) => ({
          id: `img_${Date.now()}_${index}`,
          url: url,
          alt: `${this.productForm.value.name} - Resim ${index + 1}`,
          isPrimary: index === 0,
          order: index,
          createdAt: new Date()
        }))
      };

      console.log('📦 Ürün verisi hazırlandı:', productData);

      if (this.editingProduct) {
        console.log('✏️ Ürün güncelleniyor:', this.editingProduct.id);
        this.store.dispatch(ProductActions.updateProduct({ 
          productId: this.editingProduct.id, 
          updates: productData 
        }));
      } else {
        console.log('➕ Yeni ürün oluşturuluyor');
        this.store.dispatch(ProductActions.createProduct({ product: productData as Product }));
      }

      // Reset form and close modal after a delay
      setTimeout(() => {
        console.log('✅ İşlem tamamlandı, modal kapatılıyor');
        this.submitting = false;
        this.closeModal();
      }, 1000);
      
    } catch (error) {
      console.error('❌ Ürün oluşturma hatası:', error);
      alert('❌ Ürün oluşturulurken hata oluştu: ' + (error as Error).message);
      this.submitting = false;
    }
  }

  getStatusClass(product: Product): string {
    if (!product.isActive) return 'inactive';
    if (product.stock === 0) return 'out-of-stock';
    return 'active';
  }

  getStatusText(product: Product): string {
    if (!product.isActive) return 'Pasif';
    if (product.stock === 0) return 'Stokta Yok';
    return 'Aktif';
  }

  trackByProductId(index: number, product: Product): string {
    return product.id;
  }
}
