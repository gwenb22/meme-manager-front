import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MemeService } from '../../shared/services/meme.service';
import { DirectusService } from '../../shared/services/directus.service';
import { Tag } from '../../shared/interfaces/tag';

@Component({
    selector: 'app-create-meme',
    templateUrl: './create-meme.component.html',
    styleUrl: './create-meme.component.scss',
    standalone: false
})
export class CreateMemeComponent implements OnInit {
    memeForm!: FormGroup;
    isLoading = false;
    error = '';
    selectedFile: File | null = null;
    availableTags: Tag[] = [];
    selectedTags: Tag[] = [];
    isEditMode = false;
    memeId: string | null = null;
    imagePreview: string | null = null;

    constructor(
        private fb: FormBuilder,
        private memeService: MemeService,
        private directusService: DirectusService,
        private router: Router,
        private route: ActivatedRoute
    ) { }

    ngOnInit(): void {
        this.initForm();
        this.loadTags();

        this.route.params.subscribe(params => {
            if (params['id']) {
                this.isEditMode = true;
                this.memeId = params['id'];
                this.loadMemeForEdit(this.memeId!);
            }
        });
    }

    private initForm(): void {
        this.memeForm = this.fb.group({
            title: ['', [Validators.required, Validators.maxLength(255)]],
            status: ['published', Validators.required]
        });
    }

    private loadTags(): void {
        this.directusService.getItems<{ data: Tag[] }>('tags', { limit: -1, sort: 'name' })
            .subscribe({
                next: (response) => {
                    this.availableTags = response.data;
                },
                error: (error) => {
                    console.error('Erreur chargement tags:', error);
                }
            });
    }

    private loadMemeForEdit(id: string): void {
        this.memeService.getMeme(id).then((meme) => {
            this.memeForm.patchValue({
                title: meme.title,
                status: meme.status
            });

            if (meme.tags) {
                this.selectedTags = meme.tags
                    .map(t => typeof t.tags_id === 'object' ? t.tags_id : null)
                    .filter(t => t !== null) as Tag[];
            }
        })
            .catch((error) => {
                this.error = 'Meme introuvable';
                console.error('Erreur:', error);
            });
    }

    onFileSelected(file: File): void {
        this.selectedFile = file;

        const reader = new FileReader();
        reader.onload = () => {
            this.imagePreview = reader.result as string;
        };
        reader.readAsDataURL(file);
    }

    onFileError(error: string): void {
        this.error = error;
    }

    onTagToggle(tag: Tag): void {
        const index = this.selectedTags.findIndex(t => t.id === tag.id);
        if (index > -1) {
            this.selectedTags.splice(index, 1);
        } else {
            this.selectedTags.push(tag);
        }
    }

    isTagSelected(tag: Tag): boolean {
        return this.selectedTags.some(t => t.id === tag.id);
    }

    async onSubmit(): Promise<void> {
        if (!this.memeForm.valid) return;

        if (!this.isEditMode && !this.selectedFile) {
            this.error = 'Veuillez sélectionner une image';
            return;
        }

        this.isLoading = true;
        this.error = '';

        try {
            const formData = {
                title: this.memeForm.value.title,
                status: this.memeForm.value.status,
                tags: this.selectedTags.map(t => t.id)
            };

            if (this.isEditMode && this.memeId) {
                await this.updateMeme(this.memeId, formData);
            } else {
                const createData = {
                    ...formData,
                    image: this.selectedFile
                };
                await this.createMeme(createData);
            }
        } catch (error: any) {
            console.error('Erreur process submit:', error);
            this.error = error.message || 'Une erreur est survenue';
            this.isLoading = false;
        }
    }

    private createMeme(data: any): Promise<void> {
        return this.memeService.createMeme(data).then((meme) => {
            this.router.navigate(['/meme', meme.id]);
        });
    }

    private updateMeme(id: string, data: any): Promise<void> {
        return this.memeService.updateMeme(id, data).then((meme) => {
            this.router.navigate(['/meme', meme.id]);
        });
    }

    cancel(): void {
        this.router.navigate(['/gallery']);
    }
}
