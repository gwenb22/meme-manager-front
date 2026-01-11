import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../shared/services/auth.service';
import { MemeService } from '../../shared/services/meme.service';
import { DirectusService } from '../../shared/services/directus.service';
import { User } from '../../shared/interfaces/user';
import { Meme } from '../../shared/interfaces/meme';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
    styleUrl: './profile.component.scss',
    standalone: false
})
export class ProfileComponent implements OnInit {
    currentUser: User | null = null;
    userMemes: Meme[] = [];
    isLoading = true;

    // Make public so template can access common form controls if needed, 
    // though getters are better. For now keeping simple.
    profileForm: FormGroup;
    isEditing = false;
    isSaving = false;
    error: string | null = null;
    selectedAvatarFile: File | null = null;
    avatarPreview: string | null = null;
    emojis = ['😎', '🤓', '👽', '👻', '🤖', '💩', '🐱', '🐶', '🦄', '🦁', '🐵', '🐣', '🍕', '🍔', '🍟', '🍩', '🍺', '🚀', '💻', '🎮', '🏀', '⚽️', '🌍', '🔥', '❤️', '💯', '✨', '💀'];


    constructor(
        private authService: AuthService,
        private memeService: MemeService,
        public directusService: DirectusService,
        private router: Router,
        private route: ActivatedRoute,
        private fb: FormBuilder
    ) {
        this.profileForm = this.fb.group({
            first_name: ['', Validators.required],
            last_name: ['', Validators.required],
            email: ['', [Validators.required, Validators.email]]
        });
    }

    ngOnInit(): void {
        this.loadMyProfile();
    }

    private loadMyProfile(): void {
        this.authService.currentUser$.subscribe(user => {
            this.currentUser = user;
            if (user) {
                this.loadUserMemes(user.id);
            }
        });
        this.authService.refreshUser();
    }

    loadUserMemes(userId: string): void {
        this.isLoading = true;
        this.memeService.getUserMemes(userId)
            .then(memes => {
                this.userMemes = memes;
                this.isLoading = false;
            })
            .catch(error => {
                console.error('Erreur chargement memes:', error);
                this.isLoading = false;
            });
    }

    onMemeClicked(meme: Meme): void {
        this.router.navigate(['/meme', meme.id]);
    }

    toggleEditMode(): void {
        this.isEditing = !this.isEditing;
        this.error = null; // Clear error on toggle
        if (this.isEditing && this.currentUser) {
            this.profileForm.patchValue({
                first_name: this.currentUser.first_name,
                last_name: this.currentUser.last_name,
                email: this.currentUser.email
            });
            this.avatarPreview = null;
            this.selectedAvatarFile = null;
        }
    }

    onFileChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        if (input.files && input.files.length > 0) {
            this.handleFile(input.files[0]);
        }
    }

    handleFile(file: File): void {
        this.selectedAvatarFile = file;

        // Create preview
        const reader = new FileReader();
        reader.onload = () => {
            this.avatarPreview = reader.result as string;
        };
        reader.readAsDataURL(file);
    }

    async onEmojiSelected(emoji: string): Promise<void> {
        this.isLoading = true;
        try {
            const file = await this.generateEmojiFile(emoji);
            this.handleFile(file);
        } catch (error) {
            console.error('Error generating emoji avatar:', error);
        } finally {
            this.isLoading = false; // Note: this might flicker if not careful, but ok for now
        }
    }

    cancelEdit(): void {
        this.isEditing = false;
        this.selectedAvatarFile = null;
        this.avatarPreview = null;
        this.error = null;
    }

    async onSubmit(): Promise<void> {
        console.log('onSubmit called', { formValid: this.profileForm.valid, formValue: this.profileForm.value });
        if (this.profileForm.invalid) return;

        this.isSaving = true;
        this.error = null;

        try {
            const formData = this.profileForm.value;
            let avatarId = this.currentUser?.avatar;

            // Upload new avatar if selected
            if (this.selectedAvatarFile) {
                console.log('Uploading file...', this.selectedAvatarFile.name);
                try {
                    const uploadRes = await this.directusService.uploadFile(this.selectedAvatarFile);
                    console.log('Upload success', uploadRes);
                    avatarId = uploadRes.data.id;
                } catch (uploadError) {
                    console.error('Upload failed', uploadError);
                    throw new Error('Erreur lors de l\'upload de l\'image.');
                }
            } else {
                console.log('No new file selected, keeping existing avatar:', avatarId);
            }

            // Update user profile
            console.log('Updating profile with:', { ...formData, avatar: avatarId });
            await this.authService.updateProfile({
                ...formData,
                avatar: avatarId
            });

            // Force full refresh to be sure
            await this.authService.refreshUser();

            console.log('Profile updated successfully');

            this.isEditing = false;
            this.isSaving = false;
        } catch (error: any) {
            console.error('Error updating profile:', error);
            this.error = error.message || 'Une erreur est survenue lors de la sauvegarde.';
            this.isSaving = false;
        }
    }

    async onDeleteAccount(): Promise<void> {
        if (!this.currentUser) return;

        if (confirm('Êtes-vous sûr de vouloir supprimer votre compte DÉFINITIVEMENT ? Cette action est irréversible et supprimera toutes vos données.')) {
            if (confirm('Vraiment sûr ? 😱')) {
                this.isLoading = true;
                try {
                    await this.authService.deleteAccount(this.currentUser.id);
                    // Redirect is handled in authService.logout() but good to be sure
                    this.router.navigate(['/login']);
                } catch (error: any) {
                    console.error('Error deleting account:', error);
                    this.error = 'Erreur lors de la suppression du compte. Veuillez réessayer.';
                    this.isLoading = false;
                }
            }
        }
    }



    private generateEmojiFile(emoji: string): Promise<File> {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                reject(new Error('Cannot get canvas context'));
                return;
            }

            // Background
            ctx.fillStyle = '#f0f0f0'; // Light gray or use specific color
            ctx.fillRect(0, 0, 256, 256);

            // Emoji
            ctx.font = '160px Arial'; // Default font usually supports emojis
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(emoji, 128, 140); // Slightly adjusted center

            canvas.toBlob((blob) => {
                if (blob) {
                    const file = new File([blob], 'emoji-avatar.png', { type: 'image/png' });
                    resolve(file);
                } else {
                    reject(new Error('Canvas to Blob failed'));
                }
            }, 'image/png');
        });
    }

    getAvatarUrl(avatarId: string): string {
        return this.directusService.getAssetUrl(avatarId);
    }
}
