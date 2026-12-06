import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { label, UserRole } from '../core/models';
import { ToastService } from '../core/toast.service';
import { AppIcon } from '../shared/icon';

interface NavItem {
  path: string;
  title: string;
  icon: string;
  group: string;
  roles: UserRole[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV: NavItem[] = [
  { path: '/dashboard', title: 'Poste de contrôle', icon: 'dashboard', group: 'Pilotage', roles: ['ADMIN', 'MANAGER', 'OPERATOR', 'USER'] },
  { path: '/statistics', title: 'Statistiques', icon: 'statistics', group: 'Pilotage', roles: ['ADMIN', 'MANAGER'] },
  { path: '/spaces', title: 'Plan des places', icon: 'parking', group: 'Exploitation', roles: ['ADMIN', 'MANAGER', 'OPERATOR'] },
  { path: '/reservations', title: 'Réservations', icon: 'reservations', group: 'Exploitation', roles: ['ADMIN', 'MANAGER', 'OPERATOR', 'USER'] },
  { path: '/subscriptions', title: 'Abonnements', icon: 'subscription', group: 'Exploitation', roles: ['ADMIN', 'MANAGER', 'OPERATOR', 'USER'] },
  { path: '/entries', title: 'Entrées / sorties', icon: 'entry', group: 'Exploitation', roles: ['ADMIN', 'MANAGER', 'OPERATOR'] },
  { path: '/vehicles', title: 'Véhicules', icon: 'vehicle', group: 'Référentiels', roles: ['ADMIN', 'MANAGER', 'OPERATOR', 'USER'] },
  { path: '/tariffs', title: 'Grille tarifaire', icon: 'tariff', group: 'Référentiels', roles: ['ADMIN', 'MANAGER', 'OPERATOR', 'USER'] },
  { path: '/users', title: 'Utilisateurs', icon: 'users', group: 'Référentiels', roles: ['ADMIN'] },
];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AppIcon, DatePipe],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu</a>

    <div class="app-shell">
      <aside class="sidebar" [class.open]="menuOpen()">
        <a class="brand" routerLink="/dashboard" (click)="menuOpen.set(false)" aria-label="Parikinina, poste de contrôle">
          <span class="brand-mark" aria-hidden="true"><app-icon name="parking" [size]="21" /></span>
          <span class="brand-copy">
            <strong>Parikinina</strong>
            <small>Parking operations</small>
          </span>
          <span class="brand-index">P.01</span>
        </a>

        <div class="side-status">
          <span class="status-led" aria-hidden="true"></span>
          <div><strong>Poste opérationnel</strong><small>{{ today | date: 'EEE d MMM · HH:mm' }}</small></div>
        </div>

        <nav class="nav" aria-label="Navigation principale">
          @for (group of nav(); track group.label) {
            <span class="nav-group-label">{{ group.label }}</span>
            @for (item of group.items; track item.path) {
              <a
                class="nav-link"
                [routerLink]="item.path"
                routerLinkActive="active"
                (click)="menuOpen.set(false)"
              >
                <span class="nav-icon" aria-hidden="true"><app-icon [name]="item.icon" [size]="17" /></span>
                <span class="nav-title">{{ item.title }}</span>
                <span class="nav-tick" aria-hidden="true"></span>
              </a>
            }
          }
        </nav>

        <div class="sidebar-footer">
          <div class="user-mini">
            <span class="avatar">{{ initials() }}</span>
            <div class="user-mini-copy">
              <strong>{{ user()?.fullName }}</strong>
              <small>{{ roleLabel() }}</small>
            </div>
          </div>
          <button type="button" class="logout-link" (click)="logout()">
            <app-icon name="logout" [size]="15" aria-hidden="true" />
            Quitter le poste
          </button>
        </div>
        <span class="side-signature">PARIKININA · CONTROL DESK</span>
      </aside>

      <div class="main">
        <header class="topbar">
          <button
            type="button"
            class="btn ghost sm menu-btn"
            [attr.aria-expanded]="menuOpen()"
            aria-label="Ouvrir la navigation"
            (click)="menuOpen.set(!menuOpen())"
          >
            <app-icon name="menu" [size]="18" />
          </button>
          <div class="topbar-context">
            <span>POSTE DE CONTRÔLE</span>
            <strong>Système de gestion de parking</strong>
          </div>
          <div class="topbar-tools">
            <span class="connection-chip"><i></i> API connectée</span>
            <div class="topbar-user">
              <span class="avatar sm" aria-hidden="true">{{ initials() }}</span>
              <span class="topbar-user-copy">
                <strong>{{ user()?.firstName ?? 'Compte' }}</strong>
                <small>{{ roleLabel() }}</small>
              </span>
            </div>
          </div>
        </header>

        <main class="content" id="main-content">
          <router-outlet />
        </main>
      </div>

      <button
        type="button"
        class="scrim"
        [class.visible]="menuOpen()"
        aria-label="Fermer la navigation"
        (click)="menuOpen.set(false)"
      ></button>

      @if (toast.message(); as message) {
        <div class="toast" [class]="'toast ' + message.kind" role="status">
          <span class="toast-symbol" aria-hidden="true">
            <app-icon [name]="message.kind === 'error' ? 'warning' : message.kind === 'success' ? 'check' : 'bell'" [size]="17" />
          </span>
          <span class="toast-text">{{ message.text }}</span>
          <button type="button" class="toast-close" aria-label="Fermer la notification" (click)="toast.dismiss()">
            <app-icon name="close" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly toast = inject(ToastService);
  readonly menuOpen = signal(false);
  readonly today = new Date();
  readonly user = this.auth.user;
  readonly roleLabel = computed(() => label(this.user()?.role));
  readonly initials = computed(() => {
    const user = this.user();
    return user ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase() : '';
  });
  readonly nav = computed<NavGroup[]>(() => {
    const role = this.user()?.role;
    if (!role) {
      return [];
    }
    const groups: NavGroup[] = [];
    for (const item of NAV) {
      if (!item.roles.includes(role)) {
        continue;
      }
      let group = groups.find((candidate) => candidate.label === item.group);
      if (!group) {
        group = { label: item.group, items: [] };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  });

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
