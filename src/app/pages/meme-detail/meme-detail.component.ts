import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MemeService } from '../../shared/services/meme.service';
import { LikeService } from '../../shared/services/like.service';
import { AuthService } from '../../shared/services/auth.service';
import { DirectusService } from '../../shared/services/directus.service';
import { WebsocketService } from '../../shared/services/websocket.service';
import { Meme, MemeTag } from '../../shared/interfaces/meme';
import { Tag } from '../../shared/interfaces/tag';
import { User } from '../../shared/interfaces/user';

@Component({
  selector: 'app-meme-detail',
  templateUrl: './meme-detail.component.html',
  styleUrl: './meme-detail.component.scss',
  standalone: false
})
export class MemeDetailComponent implements OnInit {

  getTagFromMemeTag(memeTag: MemeTag): Tag {
    if (typeof memeTag.tags_id === 'object' && memeTag.tags_id) {
      return memeTag.tags_id;
    }
    return {
      id: memeTag.tags_id as string,
      name: 'tag',
      date_created: ''
    };
  }

  meme: Meme | null = null;
  isLoading = true;
  error = '';
  currentUser: User | null = null;
  isLiked = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private memeService: MemeService,
    private likeService: LikeService,
    private authService: AuthService,
    public directusService: DirectusService,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    this.route.params.subscribe(params => {
      const memeId = params['id'];
      if (memeId) {
        this.loadMeme(memeId);
        this.incrementViews(memeId);
        if (this.currentUser) {
          this.checkIfLiked(memeId);

          // WebSocket Setup
          const token = this.authService.getToken();
          if (token) {
            this.websocketService.connect(token);

            // Wait for connection then subscribe
            this.websocketService.isConnected$.subscribe(connected => {
              if (connected) {
                this.websocketService.subscribeToEvent('like_notification');
              }
            });

            // Listen for like events
            this.websocketService.onEvent('like_notification').subscribe(event => {
              console.log('Realtime Event:', event);
              if (event.meme && event.meme.id === this.meme?.id) {
                // Update current meme stats
                if (this.meme) {
                  this.meme.likes = event.meme.likes;
                  // If it's me who triggered it from another device, update isLiked
                  // (For now just updating the count is sufficient and safe)
                }
              }
            });
          }
        }
      }
    });
  }

  private loadMeme(id: string): void {
    this.isLoading = true;
    this.error = '';

    this.memeService.getMeme(id).then((meme) => {
      this.meme = meme;
      this.isLoading = false;
    })
      .catch((error) => {
        this.error = 'Meme introuvable';
        this.isLoading = false;
        console.error('Erreur:', error);
      });
  }

  private incrementViews(memeId: string): void {
    this.memeService.incrementViews(memeId).then(() => {
      if (this.meme) {
        this.meme.views++;
      }
    })
      .catch((error) => console.error('Erreur vues:', error));
  }

  private checkIfLiked(memeId: string): void {
    this.likeService.isLiked(memeId).subscribe({
      next: (liked) => this.isLiked = liked,
      error: (error) => console.error('Erreur check like:', error)
    });
  }

  getImageUrl(fileId: string): string {
    return this.directusService.getAssetUrl(fileId, 'fit=contain&width=800&quality=90');
  }

  getUserName(): string {
    if (!this.meme) return '';
    const user = this.meme.user_created;
    if (typeof user === 'object' && user) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Utilisateur anonyme';
    }
    return 'Utilisateur anonyme';
  }

  getUserAvatar(): string | null {
    if (!this.meme) return null;
    const user = this.meme.user_created;
    if (typeof user === 'object' && user && user.avatar) {
      return this.directusService.getAssetUrl(user.avatar, 'fit=cover&width=40&height=40');
    }
    return null;
  }

  onLike(): void {
    if (!this.meme || !this.currentUser) return;

    this.likeService.toggleLike(this.meme.id).subscribe({
      next: (liked) => {
        this.isLiked = liked;
        if (this.meme) {
          this.meme.likes = liked ? this.meme.likes + 1 : this.meme.likes - 1;
        }
      },
      error: (error) => {
        console.error('Erreur lors du like:', error);
      }
    });
  }

  canEditMeme(): boolean {
    if (!this.meme || !this.currentUser) {
      console.log('canEditMeme false: meme or user missing', { meme: !!this.meme, user: !!this.currentUser });
      return false;
    }
    const creatorId = typeof this.meme.user_created === 'string'
      ? this.meme.user_created
      : this.meme.user_created?.id;

    console.log('canEditMeme check:', {
      creatorId,
      currentUserId: this.currentUser?.id,
      match: creatorId === this.currentUser?.id,
      // Log formatted objects to avoid "Object" output
      debugMemeUser: JSON.stringify(this.meme.user_created),
      debugCurrentUser: JSON.stringify(this.currentUser)
    });

    return creatorId === this.currentUser.id;
  }

  onEdit(): void {
    if (this.meme) {
      this.router.navigate(['/edit-meme', this.meme.id]);
    }
  }

  onDelete(): void {
    if (!this.meme) return;

    if (confirm('Êtes-vous sûr de vouloir supprimer ce meme ?')) {
      this.memeService.deleteMeme(this.meme.id).then(() => {
        this.router.navigate(['/gallery']);
      })
        .catch((error) => {
          console.error('Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression du meme');
        });
    }
  }

  getRelativeTime(date: string): string {
    const now = new Date();
    const memeDate = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - memeDate.getTime()) / 1000);

    if (diffInSeconds < 60) return 'À l\'instant';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minute(s)`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} heure(s)`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} jour(s)`;

    return memeDate.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  goBack(): void {
    this.router.navigate(['/gallery']);
  }

  shareUrl(): void {
    if (navigator.share) {
      navigator.share({
        title: this.meme?.title,
        url: window.location.href
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(window.location.href)
        .then(() => alert('Lien copié dans le presse-papier !'))
        .catch(console.error);
    }
  }
}