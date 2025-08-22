import { Injectable } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject, listAll } from '@angular/fire/storage';
import { Observable, from, map, switchMap, forkJoin } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class StorageService {

  constructor(private storage: Storage) { }

  // Dosya yükleme
  uploadFile(file: File, path: string): Observable<string> {
    try {
      console.log('📤 StorageService: Dosya yükleniyor', { fileName: file.name, path });
      
      const storageRef = ref(this.storage, path);
      const uploadTask = uploadBytes(storageRef, file);
      
      return from(uploadTask).pipe(
        switchMap(() => {
          console.log('📤 StorageService: Upload tamamlandı, URL alınıyor');
          return from(getDownloadURL(storageRef));
        }),
        map(url => {
          console.log('✅ StorageService: URL alındı', url);
          return url;
        })
      );
    } catch (error) {
      console.error('❌ StorageService: Dosya yükleme hatası', error);
      throw error;
    }
  }

  // Çoklu dosya yükleme
  uploadMultipleFiles(files: File[], basePath: string): Observable<string[]> {
    const uploadTasks = files.map((file, index) => {
      const fileName = `${Date.now()}_${index}_${file.name}`;
      const filePath = `${basePath}/${fileName}`;
      return this.uploadFile(file, filePath);
    });

    return forkJoin(uploadTasks);
  }

  // Dosya silme
  deleteFile(path: string): Observable<void> {
    const storageRef = ref(this.storage, path);
    return from(deleteObject(storageRef));
  }

  // Klasördeki tüm dosyaları listele
  listFiles(path: string): Observable<string[]> {
    const storageRef = ref(this.storage, path);
    return from(listAll(storageRef)).pipe(
      map(result => result.items.map(item => item.fullPath))
    );
  }

  // URL'den dosya yolu çıkarma
  getFilePathFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/');
      const storageIndex = pathParts.findIndex(part => part === 'o');
      if (storageIndex !== -1 && storageIndex + 1 < pathParts.length) {
        return decodeURIComponent(pathParts[storageIndex + 1]);
      }
    } catch (error) {
      console.error('URL parsing error:', error);
    }
    return '';
  }
}
