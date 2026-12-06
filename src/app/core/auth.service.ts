import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserSession } from './models';

const TOKEN_KEY = 'parking.basic.token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private token: string | null = localStorage.getItem(TOKEN_KEY);

  readonly user = signal<UserSession | null>(null);
  readonly ready = signal(false);
  readonly restoreError = signal<string | null>(null);

  get basicToken(): string | null {
    return this.token;
  }

  get isAuthenticated(): boolean {
    return this.token !== null && this.user() !== null;
  }

  hasRole(...roles: string[]): boolean {
    const user = this.user();
    return user !== null && roles.includes(user.role);
  }

  async restore(): Promise<void> {
    if (!this.token) {
      this.ready.set(true);
      return;
    }
    try {
      const user = await firstValueFrom(
        this.http.get<UserSession>(`${environment.apiBaseUrl}/api/auth/me`, { headers: this.basicHeader(this.token) }),
      );
      this.user.set(user);
      this.restoreError.set(null);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.clear();
      } else {
        // Ne pas supprimer le jeton sur une panne réseau/5xx : la session peut
        // être restaurée dès que l'API redevient disponible.
        this.restoreError.set(
          'Session non restaurée : le serveur est temporairement indisponible. Votre jeton est conservé, réessayez plus tard.',
        );
      }
    } finally {
      this.ready.set(true);
    }
  }

  async login(email: string, password: string): Promise<UserSession> {
    const token = btoa(`${email}:${password}`);
    const user = await firstValueFrom(
      this.http.get<UserSession>(`${environment.apiBaseUrl}/api/auth/me`, { headers: this.basicHeader(token) }),
    );
    this.token = token;
    localStorage.setItem(TOKEN_KEY, token);
    this.user.set(user);
    this.restoreError.set(null);
    return user;
  }

  logout(): void {
    this.clear();
  }

  private basicHeader(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Basic ${token}` });
  }

  private clear(): void {
    this.token = null;
    localStorage.removeItem(TOKEN_KEY);
    this.user.set(null);
    this.restoreError.set(null);
  }
}
