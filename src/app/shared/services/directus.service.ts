import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Observable, from } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DirectusService {

  constructor(private apiService: ApiService) { }

  getAssetUrl(id: string, transforms?: string): string {
    return this.apiService.getAssetUrl(id, transforms);
  }

  getItems<T>(collection: string, params: any = {}): Observable<T> {
    return from(this.apiService.requestApi(`/items/${collection}`, 'GET', params));
  }

  getItem<T>(collection: string, id: string, params: any = {}): Observable<T> {
    return from(this.apiService.requestApi(`/items/${collection}/${id}`, 'GET', params));
  }

  createItem<T>(collection: string, data: any): Observable<T> {
    return from(this.apiService.requestApi(`/items/${collection}`, 'POST', data));
  }

  updateItem<T>(collection: string, id: string, data: any): Observable<T> {
    return from(this.apiService.requestApi(`/items/${collection}/${id}`, 'PATCH', data));
  }

  deleteItem(collection: string, id: string): Observable<void> {
    return from(this.apiService.requestApi(`/items/${collection}/${id}`, 'DELETE'));
  }

  async uploadFile(file: File): Promise<any> {
    return this.apiService.uploadFile(file);
  }
}
