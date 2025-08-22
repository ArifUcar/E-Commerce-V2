import { Injectable } from '@angular/core';
import { Firestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit, DocumentData, CollectionReference, Timestamp } from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import { Product, ProductFilter, ProductSort, ProductCategory } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private productsCollection: CollectionReference<DocumentData>;
  private categoriesCollection: CollectionReference<DocumentData>;

  constructor(private firestore: Firestore) {
    this.productsCollection = collection(this.firestore, 'products');
    this.categoriesCollection = collection(this.firestore, 'categories');
  }

  // Create a new product
  async createProduct(productData: Partial<Product>): Promise<string> {
    try {
      const productDoc = await addDoc(this.productsCollection, {
        ...productData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        rating: 0,
        reviewCount: 0,
        viewCount: 0,
        soldCount: 0,
        isActive: true,
        isFeatured: false,
        isOnSale: false
      });
      return productDoc.id;
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  // Get product by ID
  async getProductById(productId: string): Promise<Product | null> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      const productSnapshot = await getDoc(productDoc);
      
      if (productSnapshot.exists()) {
        const productData = productSnapshot.data() as any;
        return {
          ...productData,
          id: productSnapshot.id,
          createdAt: productData.createdAt?.toDate() || new Date(),
          updatedAt: productData.updatedAt?.toDate() || new Date(),
          publishedAt: productData.publishedAt?.toDate()
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting product:', error);
      throw error;
    }
  }

  // Get all products with filtering and sorting
  async getProducts(filter?: ProductFilter, sort?: ProductSort, pageSize: number = 20): Promise<Product[]> {
    try {
      let q = query(this.productsCollection, where('isActive', '==', true));

      // Apply filters
      if (filter?.category) {
        q = query(q, where('category', '==', filter.category));
      }
      if (filter?.minPrice !== undefined) {
        q = query(q, where('price', '>=', filter.minPrice));
      }
      if (filter?.maxPrice !== undefined) {
        q = query(q, where('price', '<=', filter.maxPrice));
      }
      if (filter?.brand) {
        q = query(q, where('brand', '==', filter.brand));
      }
      if (filter?.inStock) {
        q = query(q, where('stock', '>', 0));
      }
      if (filter?.onSale) {
        q = query(q, where('isOnSale', '==', true));
      }
      if (filter?.featured) {
        q = query(q, where('isFeatured', '==', true));
      }

      // Geçici olarak orderBy kaldırıldı - index oluşturulana kadar
      // if (sort) {
      //   q = query(q, orderBy(sort.field, sort.direction));
      // } else {
      //   q = query(q, orderBy('createdAt', 'desc'));
      // }

      // Apply pagination
      q = query(q, limit(pageSize));

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          publishedAt: data.publishedAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting products:', error);
      throw error;
    }
  }

  // Get featured products
  async getFeaturedProducts(limitCount: number = 10): Promise<Product[]> {
    try {
      const q = query(
        this.productsCollection,
        where('isActive', '==', true),
        where('isFeatured', '==', true),
        // orderBy('createdAt', 'desc'), // Geçici olarak kaldırıldı
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          publishedAt: data.publishedAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting featured products:', error);
      throw error;
    }
  }

  // Get products on sale
  async getProductsOnSale(limitCount: number = 20): Promise<Product[]> {
    try {
      const q = query(
        this.productsCollection,
        where('isActive', '==', true),
        where('isOnSale', '==', true),
        // orderBy('salePercentage', 'desc'), // Geçici olarak kaldırıldı
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          publishedAt: data.publishedAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting products on sale:', error);
      throw error;
    }
  }

  // Search products
  async searchProducts(searchTerm: string, limitCount: number = 20): Promise<Product[]> {
    try {
      // Note: Firestore doesn't support full-text search natively
      // This is a basic implementation - consider using Algolia or similar for production
      const q = query(
        this.productsCollection,
        where('isActive', '==', true),
        // orderBy('name'), // Geçici olarak kaldırıldı
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      const products = querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          publishedAt: data.publishedAt?.toDate()
        };
      });

      // Filter by search term (client-side filtering)
      return products.filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    } catch (error) {
      console.error('Error searching products:', error);
      throw error;
    }
  }

  // Update product
  async updateProduct(productId: string, updateData: Partial<Product>): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await updateDoc(productDoc, {
        ...updateData,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating product:', error);
      throw error;
    }
  }

  // Delete product
  async deleteProduct(productId: string): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await deleteDoc(productDoc);
    } catch (error) {
      console.error('Error deleting product:', error);
      throw error;
    }
  }

  // Update product stock
  async updateProductStock(productId: string, newStock: number): Promise<void> {
    try {
      await this.updateProduct(productId, { stock: newStock });
    } catch (error) {
      console.error('Error updating product stock:', error);
      throw error;
    }
  }

  // Increment product view count
  async incrementViewCount(productId: string): Promise<void> {
    try {
      const product = await this.getProductById(productId);
      if (product) {
        await this.updateProduct(productId, { viewCount: product.viewCount + 1 });
      }
    } catch (error) {
      console.error('Error incrementing view count:', error);
      throw error;
    }
  }

  // Get product categories
  async getProductCategories(): Promise<ProductCategory[]> {
    try {
      const q = query(
        this.categoriesCollection,
        where('isActive', '==', true),
        orderBy('order', 'asc')
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        };
      });
    } catch (error) {
      console.error('Error getting product categories:', error);
      throw error;
    }
  }
}
