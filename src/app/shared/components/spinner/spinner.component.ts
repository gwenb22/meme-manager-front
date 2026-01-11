import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-spinner',
    templateUrl: './spinner.component.html',
    styleUrl: './spinner.component.scss',
    standalone: false
})
export class SpinnerComponent {
    @Input() size: 'small' | 'medium' | 'large' = 'medium';
    @Input() color: string = 'text-primary-600';

    getSizeClass(): string {
        switch (this.size) {
            case 'small': return 'h-4 w-4';
            case 'large': return 'h-12 w-12';
            default: return 'h-8 w-8';
        }
    }
}
