import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Meme } from '../../interfaces/meme';
import { DirectusService } from '../../services/directus.service';

@Component({
  selector: 'app-meme-card',
  templateUrl: './meme-card.component.html',
  styleUrl: './meme-card.component.scss',
  standalone: false
})
export class MemeCardComponent {
  @Input() meme!: Meme;
  @Input() showActions = true;
  @Output() likeClicked = new EventEmitter<Meme>();
  @Output() memeClicked = new EventEmitter<Meme>();

  constructor(private directusService: DirectusService) { }

  getImageUrl(fileId: string): string {
    return this.directusService.getAssetUrl(fileId, 'fit=cover&width=400&height=400&quality=80');
  }

  onLike(event: Event): void {
    event.stopPropagation();
    this.likeClicked.emit(this.meme);
  }

  onMemeClick(): void {
    this.memeClicked.emit(this.meme);
  }

  getUserName(): string {
    const user = this.meme.user_created;
    // user_created can be string ID or User object depending on fields requested
    if (typeof user === 'object' && user) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Utilisateur anonyme';
    }
    return 'Utilisateur anonyme';
  }

  getUserAvatar(): string | null {
    const user = this.meme.user_created;
    if (typeof user === 'object' && user && user.avatar) {
      return user.avatar;
    }
    return null;
  }

  getRelativeTime(date: string): string {
    const now = new Date();
    const memeDate = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - memeDate.getTime()) / 1000);

    if (diffInSeconds < 60) return 'À l\'instant';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}j`;

    return memeDate.toLocaleDateString('fr-FR');
  }
}
