import { Injectable } from '@angular/core';
import { Observable, from } from 'rxjs';
import { map } from 'rxjs/operators';
import { DirectusService } from './directus.service';
import { AuthService } from './auth.service';
import { ApiService } from './api.service';

@Injectable({
    providedIn: 'root'
})
export class LikeService {

    constructor(
        private directusService: DirectusService,
        private authService: AuthService,
        private apiService: ApiService
    ) { }

    toggleLike(memeId: string): Observable<boolean> {
        const currentUser = this.authService.getCurrentUser();
        if (!currentUser) {
            throw new Error('Utilisateur non connecté');
        }

        // Use custom endpoint for full atomic handling
        return from(this.apiService.requestApi('/like-manager/toggle', 'POST', { meme_id: memeId }))
            .pipe(map((response: any) => {
                return response.data.user_has_liked;
            }));
    }

    isLiked(memeId: string): Observable<boolean> {
        // Use custom endpoint for status
        return from(this.apiService.requestApi(`/like-manager/status/${memeId}`, 'GET'))
            .pipe(map((response: any) => response.user_has_liked));
    }
}
