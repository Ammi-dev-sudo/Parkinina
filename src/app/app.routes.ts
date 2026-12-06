import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login').then((m) => m.LoginPage),
  },
  {
    path: '',
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage),
      },
      {
        path: 'statistics',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'MANAGER'] },
        loadComponent: () => import('./pages/statistics').then((m) => m.StatisticsPage),
      },
      {
        path: 'spaces',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'MANAGER', 'OPERATOR'] },
        loadComponent: () => import('./pages/spaces').then((m) => m.SpacesPage),
      },
      {
        path: 'reservations',
        loadComponent: () => import('./pages/reservations').then((m) => m.ReservationsPage),
      },
      {
        path: 'subscriptions',
        loadComponent: () => import('./pages/subscriptions').then((m) => m.SubscriptionsPage),
      },
      {
        path: 'entries',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'MANAGER', 'OPERATOR'] },
        loadComponent: () => import('./pages/entries').then((m) => m.EntriesPage),
      },
      {
        path: 'vehicles',
        loadComponent: () => import('./pages/vehicles').then((m) => m.VehiclesPage),
      },
      {
        path: 'tariffs',
        loadComponent: () => import('./pages/tariffs').then((m) => m.TariffsPage),
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./pages/users').then((m) => m.UsersPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
