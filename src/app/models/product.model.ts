export interface Product {
  id: string;
  name: string;
  description: string;
  shortDescription?: string;
  price: number;
  compareAtPrice?: number;
  costPrice: number;
  stock: number;
  minStockLevel: number;
  maxStockLevel?: number;
  sku: string;
  barcode?: string;
  weight?: number;
  dimensions?: ProductDimensions;
  images: ProductImage[];
  category: string;
  tags: string[];
  brand?: string;
  isActive: boolean;
  isFeatured: boolean;
  isOnSale: boolean;
  salePercentage?: number;
  discountPercentage?: number; // İndirim yüzdesi
  rating: number;
  reviewCount: number;
  viewCount: number;
  soldCount: number;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
  variants?: ProductVariant[];
  specifications?: ProductSpecification[];
  categoryName?: string; // Kategori adı (display için)
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  order: number;
  thumbnailUrl?: string;
  createdAt: Date;
}

export interface ProductDimensions {
  length: number;
  width: number;
  height: number;
  unit: 'cm' | 'inch';
}

export interface ProductVariant {
  id: string;
  name: string;
  value: string;
  price?: number;
  stock?: number;
  sku?: string;
  isActive: boolean;
}

export interface ProductSpecification {
  name: string;
  value: string;
  unit?: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  imageUrl?: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductFilter {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  tags?: string[];
  inStock?: boolean;
  onSale?: boolean;
  featured?: boolean;
  rating?: number;
}

export interface ProductSort {
  field: 'name' | 'price' | 'rating' | 'createdAt' | 'soldCount' | 'viewCount';
  direction: 'asc' | 'desc';
}
