import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Comment, CreateCommentData } from '../interfaces/comment';

@Injectable({
    providedIn: 'root'
})
export class CommentService {

    constructor(private apiService: ApiService) { }

    async getComments(memeId: string): Promise<Comment[]> {
        const params = {
            'filter[meme_id][_eq]': memeId,
            'filter[status][_eq]': 'published',
            fields: ['*', 'user_created.first_name', 'user_created.last_name', 'user_created.avatar'].join(','),
            sort: '-date_created'
        };

        const response = await this.apiService.requestApi('/items/comments', 'GET', params);
        return response.data;
    }

    async addComment(data: CreateCommentData): Promise<Comment> {
        const payload = {
            ...data,
            status: 'published'
        };
        const response = await this.apiService.requestApi('/items/comments', 'POST', payload);
        return response.data;
    }
}
