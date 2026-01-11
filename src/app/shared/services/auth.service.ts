import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Router } from '@angular/router';
import { ApiService } from './api.service';
import { User, AuthResponse, LoginData, RegisterData } from '../interfaces/user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  public currentUser$ = this.currentUserSubject.asObservable();
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {
    this.checkAuthState();
  }

  private checkAuthState(): void {
    const token = this.getToken();
    const user = this.getCurrentUser();

    if (token && user) {
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
    }
  }

  async login(credentials: LoginData): Promise<AuthResponse> {
    try {
      const response = await this.apiService.requestApi('/auth/login', 'POST', credentials);
      this.handleAuthSuccess(response.data); // Corrected: Directus returns data wrapper
      return response;
    } catch (error) {
      console.error('Erreur de connexion:', error);
      throw error;
    }
  }

  async register(userData: RegisterData): Promise<AuthResponse> {
    try {
      const response = await this.apiService.requestApi('/register', 'POST', userData);
      // NOTE: Registering returns the User ID string.
      return response;
    } catch (error) {
      console.error('Erreur d\'inscription:', error);
      throw error;
    }
  }

  logout(): void {
    localStorage.removeItem('directus_token');
    localStorage.removeItem('directus_refresh_token');
    localStorage.removeItem('directus_user');

    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);

    this.router.navigate(['/login']);
  }

  async refreshToken(): Promise<AuthResponse | null> {
    const refreshToken = localStorage.getItem('directus_refresh_token');

    if (!refreshToken) {
      this.logout();
      return null;
    }

    try {
      const response = await this.apiService.requestApi('/auth/refresh', 'POST', {
        refresh_token: refreshToken
      });
      this.handleAuthSuccess(response.data);
      return response;
    } catch (error) {
      console.error('Erreur de rafraîchissement:', error);
      this.logout();
      throw error;
    }
  }

  private async handleAuthSuccess(response: AuthResponse): Promise<void> {
    // Directus auth response layout typically: { data: { access_token, refresh_token, ... } }
    // But we need user info too. /auth/login returns tokens.
    // We often need to fetch the user separately or rely on what's returned.
    // Assuming 'response' here passed is the inner data object containing tokens.

    if (response.access_token) {
      localStorage.setItem('directus_token', response.access_token);
      localStorage.setItem('directus_refresh_token', response.refresh_token);

      await this.refreshUser();
    }
  }

  async refreshUser(): Promise<User | null> {
    try {
      // Ensure we get all fields including avatar
      const userResp = await this.apiService.requestApi('/users/me?fields=*', 'GET');
      const user = userResp.data;
      localStorage.setItem('directus_user', JSON.stringify(user));
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
      return user;
    } catch (error) {
      console.error('Erreur lors de la récupération du profil utilisateur:', error);
      // Don't logout here as it might be a temporary network issue, 
      // but if 403/401 it will be handled by ApiService interceptor (if exists) or caller
      return null;
    }
  }

  getToken(): string | null {
    return localStorage.getItem('directus_token');
  }

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('directus_user');
    return userStr ? JSON.parse(userStr) : null;
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    try {
      const response = await this.apiService.requestApi('/users/me', 'PATCH', data);
      const updatedUser = response.data;

      // Update local storage and subject
      localStorage.setItem('directus_user', JSON.stringify(updatedUser));
      this.currentUserSubject.next(updatedUser);

      return updatedUser;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du profil:', error);
      throw error;
    }
  }

  async deleteAccount(userId: string): Promise<void> {
    try {
      await this.apiService.requestApi(`/users/${userId}`, 'DELETE');
      this.logout();
    } catch (error) {
      console.error('Erreur lors de la suppression du compte:', error);
      throw error;
    }
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }


}
