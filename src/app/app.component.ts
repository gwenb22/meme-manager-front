import { Component } from '@angular/core';
import { AuthService } from './shared/services/auth.service';
import { Router } from '@angular/router';
import { LoadingService } from './shared/services/loading.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'meme-manager-front';

  constructor(
    public authService: AuthService,
    private router: Router,
    public loadingService: LoadingService
  ) { }

  logout() {
    this.authService.logout();
    this.router.navigate(['/gallery']);
  }
}
