export interface Comment {
    id: number;
    status: 'published' | 'draft' | 'archived';
    date_created: string;
    user_created: {
        first_name: string;
        last_name: string;
        avatar: string;
    };
    content: string;
    meme_id: string;
}

export interface CreateCommentData {
    content: string;
    meme_id: string;
    status?: 'published';
}
