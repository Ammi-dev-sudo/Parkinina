import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../core/auth.service';
import { AppIcon } from '../shared/icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, AppIcon],
  template: `
    <div class="auth-page">
      <section class="auth-visual">
        <header class="auth-brand-row">
          <div class="brand auth-brand">
            <span class="brand-mark" aria-hidden="true"><app-icon name="parking" [size]="21" /></span>
            <span class="brand-copy"><strong>Parikinina</strong><small>Parking operations</small></span>
          </div>
          <span class="auth-edition">CONTROL DESK · 01</span>
        </header>

        <div class="auth-message">
          <span class="eyebrow">SUPERVISION DU PARC</span>
          <h1>Chaque place.<br />Chaque passage.<br /><em>Sous contrôle.</em></h1>
          <p>
            Le poste de conduite de votre parking : occupation, réservations, abonnements,
            passages et encaissements réunis dans une vue opérationnelle.
          </p>

          <div class="auth-flow" aria-hidden="true">
            <div class="auth-flow-head">
              <span>Trame de circulation</span>
              <span>Parikinina · P.01</span>
            </div>
            <svg class="auth-flow-art" viewBox="0 0 560 240" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
              <defs>
                <linearGradient id="auth-flow-line" x1="40" y1="210" x2="430" y2="24" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#ff4d5f" stop-opacity=".18" />
                  <stop offset=".46" stop-color="#ff7f8c" />
                  <stop offset="1" stop-color="#ffe3e5" stop-opacity=".78" />
                </linearGradient>
                <filter id="auth-flow-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
              </defs>

              <g class="auth-flow-guides" stroke="#ffe2e4" stroke-width="1">
                <path d="M84 0V240" opacity=".12" />
                <path d="M476 0V240" opacity=".12" />
                <path d="M0 44H560" opacity=".07" />
                <path d="M0 196H560" opacity=".07" />
              </g>

              <g class="auth-flow-lanes" stroke="#ffe2e4" stroke-width="1.2" opacity=".17">
                <path d="M40 194H250C296 194 296 134 250 134H150C104 134 104 74 150 74H410C456 74 456 14 410 14H300" />
                <path d="M40 226H250C324 226 324 166 250 166H150C76 166 76 106 150 106H410C484 106 484 46 410 46H300" />
              </g>

              <path class="auth-flow-marking" pathLength="1" d="M40 210H250C310 210 310 150 250 150H150C90 150 90 90 150 90H410C470 90 470 30 410 30H300" stroke="#ffe2e4" stroke-width="1" stroke-dasharray=".006 .018" opacity=".48" />
              <path class="auth-flow-route" pathLength="1" d="M40 210H250C310 210 310 150 250 150H150C90 150 90 90 150 90H410C470 90 470 30 410 30H300" stroke="url(#auth-flow-line)" stroke-width="2.6" stroke-linecap="round" filter="url(#auth-flow-glow)" />
              <path class="auth-flow-pulse" pathLength="1" d="M40 210H250C310 210 310 150 250 150H150C90 150 90 90 150 90H410C470 90 470 30 410 30H300" stroke="#ffe3e5" stroke-width="3.2" stroke-linecap="round" stroke-dasharray=".055 .945" />
              <path class="auth-flow-arrow" d="M312 21L300 30L312 39" stroke="#ffe3e5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

              <g class="auth-flow-node auth-flow-node-start" transform="translate(40 210)">
                <circle r="10" stroke="#ff9aa4" stroke-opacity=".35" />
                <circle r="3.5" fill="#ffe3e5" />
              </g>
              <g class="auth-flow-node auth-flow-node-end" transform="translate(300 30)">
                <circle class="auth-flow-ring" r="12" stroke="#ff9aa4" stroke-opacity=".4" />
                <circle r="4" fill="#ff8a95" />
              </g>
            </svg>
            <div class="auth-flow-foot">
              <span class="auth-flow-live"><i></i> Flux continu</span>
              <span>Architecture · Signalétique</span>
            </div>
          </div>
        </div>

        <footer class="auth-foot">
          <span>TPE · Framework Java</span>
          <span>Accès sécurisé</span>
          <span>v2.0</span>
        </footer>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          <div class="auth-card-head">
            <span class="eyebrow">ACCÈS AU POSTE</span>
            <h2>Identification</h2>
            <p>Utilisez vos identifiants professionnels pour ouvrir la session.</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (error() || auth.restoreError()) {
              <div class="auth-error" role="alert">
                <app-icon name="warning" [size]="16" />
                <span>{{ error() ?? auth.restoreError() }}</span>
              </div>
            }

            <div class="field">
              <label for="email">Identifiant / email <span class="required">*</span></label>
              <div class="input-with-icon">
                <app-icon name="mail" [size]="17" />
                <input id="email" type="email" formControlName="email" autocomplete="username"
                  [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched ? 'true' : null" />
              </div>
              @if (form.controls.email.invalid && form.controls.email.touched) {
                <span class="field-message">Saisissez une adresse email valide.</span>
              }
            </div>

            <div class="field">
              <label for="password">Mot de passe <span class="required">*</span></label>
              <div class="input-with-icon">
                <app-icon name="lock" [size]="17" />
                <input id="password" type="password" formControlName="password" autocomplete="current-password"
                  [attr.aria-invalid]="form.controls.password.invalid && form.controls.password.touched ? 'true' : null" />
              </div>
              @if (form.controls.password.invalid && form.controls.password.touched) {
                <span class="field-message">Le mot de passe est obligatoire.</span>
              }
            </div>

            <button class="btn full auth-submit" type="submit" [disabled]="loading() || form.invalid">
              <span>{{ loading() ? 'Ouverture du poste…' : 'Ouvrir la session' }}</span>
              <app-icon name="arrow-right" [size]="17" />
            </button>
          </form>

          <div class="demo-accounts">
            <div class="demo-title"><span>Accès de démonstration</span><i></i></div>
            <div class="demo-grid">
              @for (account of accounts; track account.email; let index = $index) {
                <button type="button" class="demo-account" (click)="fill(account.email, account.password)">
                  <span class="demo-index">{{ (index + 1).toString().padStart(2, '0') }}</span>
                  <span><strong>{{ account.label }}</strong><small>{{ account.email }}</small></span>
                </button>
              }
            </div>
          </div>

          <p class="auth-help"><app-icon name="lock" [size]="13" /> Session protégée par authentification HTTP Basic.</p>
        </div>
      </section>
    </div>
  `,
})
export class LoginPage {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly accounts = [
    { label: 'Administrateur', email: 'admin@parking.com', password: 'admin' },
    { label: 'Manager', email: 'manager@parking.com', password: 'manager' },
    { label: 'Opérateur', email: 'operator@parking.com', password: 'operator' },
    { label: 'Utilisateur', email: 'user@parking.com', password: 'user' },
  ];

  readonly form = this.fb.nonNullable.group({
    email: ['admin@parking.com', [Validators.required, Validators.email]],
    password: ['admin', [Validators.required]],
  });

  fill(email: string, password: string): void {
    this.form.setValue({ email, password });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.login(email, password);
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.error.set('Email ou mot de passe incorrect.');
      } else {
        this.error.set('Connexion impossible. Vérifiez que le backend est démarré (port 8081).');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
