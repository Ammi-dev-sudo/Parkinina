import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import {
  EntryExit,
  Occupancy,
  PlanSpace,
  Reservation,
  Revenue,
  Space,
  label,
  statusClass,
} from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { ToastService } from '../core/toast.service';
import { apiError } from '../core/api-error';
import { MoneyPipe } from '../shared/money.pipe';
import { SpaceBoard } from '../shared/space-board';
import { AppIcon } from '../shared/icon';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, MoneyPipe, RouterLink, SpaceBoard, AppIcon],
  template: `
    <div class="page-head dashboard-heading">
      <div>
        <span class="eyebrow">POSTE DE CONTRÔLE · {{ today | date: 'EEEE d MMMM' }}</span>
        <h1>Vue d’exploitation</h1>
        <p>
          Bonjour {{ auth.user()?.firstName }}. Voici la situation du parc
          {{ isManager() ? 'et les indicateurs financiers du poste.' : 'et vos prochaines échéances.' }}
        </p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ totalCount() }}</strong> places supervisées</span>
          <span class="meta-chip"><strong>{{ zonesCount() }}</strong> zones actives</span>
          <span class="meta-chip">Synchronisation API</span>
        </div>
      </div>
      <div class="page-actions">
        <span class="connection-chip"><i></i> Données en direct</span>
        <button type="button" class="btn ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="15" aria-hidden="true" />
          {{ loading() ? 'Actualisation…' : 'Actualiser' }}
        </button>
      </div>
    </div>

    @if (error()) {
      <div class="auth-error" role="alert">
        <app-icon name="warning" [size]="16" />
        <span>{{ error() }}</span>
        <button type="button" class="btn ghost sm" (click)="load()">Réessayer</button>
      </div>
    }
    @if (managerError()) {
      <div class="notice" role="status">{{ managerError() }}</div>
    }

    <section class="dashboard-hero">
      <div class="hero-copy">
        <span class="hero-status"><i></i> Poste opérationnel · {{ lastSyncLabel() }}</span>
        <h2>Le parc est à <em>{{ occupancyRate() }}%</em> d’occupation.</h2>
        <p>
          {{ availableCount() }} places restent disponibles sur {{ totalCount() }}.
          {{ openSessions() }} session(s) ouverte(s), {{ activeReservations() }} réservation(s) active(s)
          et {{ statusRows()[3].count }} place(s) hors service à traiter.
        </p>
        <div class="hero-actions">
          @if (isOperator()) {
            <a class="btn" routerLink="/spaces"><app-icon name="parking" [size]="15" /> Ouvrir le plan</a>
            <a class="btn ghost" routerLink="/entries"><app-icon name="entry" [size]="15" /> Gérer les passages</a>
          } @else {
            <a class="btn" routerLink="/reservations"><app-icon name="reservations" [size]="15" /> Mes réservations</a>
            <a class="btn ghost" routerLink="/vehicles"><app-icon name="vehicle" [size]="15" /> Mes véhicules</a>
          }
        </div>
      </div>
      <div class="hero-dial-wrap">
        <div class="hero-dial" [style.--rate]="occupancyRate() + '%'">
          <div class="hero-dial-value"><strong>{{ occupancyRate() }}%</strong><span>occupation</span></div>
        </div>
        <span class="hero-dial-caption">{{ occupiedCount() }} places occupées<br />{{ availableCount() }} disponibles</span>
      </div>
    </section>

    <div class="metric-rail">
      <article class="ops-metric">
        <span class="metric-icon success"><app-icon name="parking" [size]="16" /></span>
        <div class="metric-value">{{ availableCount() }}</div>
        <div class="metric-label">Places disponibles</div>
        <div class="metric-note">sur {{ totalCount() }} emplacements supervisés</div>
      </article>
      <article class="ops-metric">
        <span class="metric-icon info"><app-icon name="vehicle" [size]="16" /></span>
        <div class="metric-value">{{ occupiedCount() }}</div>
        <div class="metric-label">Véhicules stationnés</div>
        <div class="metric-note">{{ openSessions() }} session(s) ouverte(s) à cet instant</div>
      </article>
      <article class="ops-metric">
        <span class="metric-icon warning"><app-icon name="reservations" [size]="16" /></span>
        <div class="metric-value">{{ activeReservations() }}</div>
        <div class="metric-label">Réservations actives</div>
        <div class="metric-note">{{ reservationTotal() }} réservation(s) suivie(s)</div>
      </article>
      @if (isManager()) {
        <article class="ops-metric">
          <span class="metric-icon"><app-icon name="money" [size]="16" /></span>
          <div class="metric-value">{{ revenue()?.todayRevenue | money }}</div>
          <div class="metric-label">Recettes du jour</div>
          <div class="metric-note">cumul de {{ revenue()?.totalRevenue | money }}</div>
        </article>
      } @else {
        <article class="ops-metric">
          <span class="metric-icon"><app-icon name="entry" [size]="16" /></span>
          <div class="metric-value">{{ openSessions() }}</div>
          <div class="metric-label">Sessions ouvertes</div>
          <div class="metric-note">véhicules actuellement dans le parc</div>
        </article>
      }
    </div>

    <div class="dashboard-grid">
      <div class="plan-column">
        <app-space-board [spaces]="planSpaces()" />
      </div>
      <aside class="dashboard-side">
        <section class="panel">
          <header class="panel-head">
            <div><span class="eyebrow">DIAGNOSTIC</span><h2>Répartition du parc</h2></div>
            <span class="badge neutral">{{ totalCount() }} places</span>
          </header>
          <div class="panel-body">
            <div class="distribution-list">
              @for (row of statusRows(); track row.status) {
                <div class="distribution-row">
                  <div class="distribution-top">
                    <span><i [class]="'distribution-mark ' + row.status"></i>{{ row.label }}</span>
                    <b>{{ row.count }} · {{ row.percent }}%</b>
                  </div>
                  <div class="distribution-track"><span [style.width.%]="row.percent"></span></div>
                </div>
              } @empty {
                <p class="muted small">Aucune donnée de place disponible pour votre profil.</p>
              }
            </div>
          </div>
        </section>

        <section class="panel">
          <header class="panel-head">
            <div><span class="eyebrow">SURVEILLANCE</span><h2>Points d’attention</h2></div>
            <span class="badge warning">{{ attentionCount() }}</span>
          </header>
          <div class="panel-body">
            <div class="attention-list">
              <div class="attention-item">
                <span class="attention-marker">{{ statusRows()[3].count }}</span>
                <span class="attention-copy"><strong>Places hors service</strong><small>Emplacements à remettre en exploitation</small></span>
                @if (isOperator()) { <a class="btn row-action sm" routerLink="/spaces">Traiter</a> }
              </div>
              <div class="attention-item">
                <span class="attention-marker">{{ statusRows()[1].count }}</span>
                <span class="attention-copy"><strong>Places réservées</strong><small>Arrivées à confirmer ou libérer</small></span>
                <a class="btn row-action sm" routerLink="/reservations">Voir</a>
              </div>
              <div class="attention-item">
                <span class="attention-marker">{{ expiringSoon() }}</span>
                <span class="attention-copy"><strong>Abonnements à surveiller</strong><small>Échéances et renouvellements proches</small></span>
                <a class="btn row-action sm" routerLink="/subscriptions">Suivre</a>
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>

    <div class="activity-grid">
      <section class="panel">
        <header class="panel-head">
          <div><span class="eyebrow">AGENDA</span><h2>Prochaines réservations</h2></div>
          <a class="btn ghost sm" routerLink="/reservations">Tout voir <app-icon name="arrow-right" [size]="13" /></a>
        </header>
        <div class="panel-body">
          @if (loading() && reservations().length === 0) {
            <div class="table-skeleton" aria-label="Chargement des réservations"><span></span><span></span><span></span></div>
          } @else if (upcomingReservations().length === 0) {
            <div class="empty-state">
              <span class="state-icon"><app-icon name="reservations" [size]="19" /></span>
              <strong>Aucune réservation à venir</strong>
              <span>Les prochaines arrivées apparaîtront ici.</span>
            </div>
          } @else {
            <div class="agenda-list">
              @for (reservation of upcomingReservations().slice(0, 6); track reservation.id) {
                <div class="agenda-item">
                  <span class="agenda-date">
                    <strong>{{ reservation.arrivalTime | date: 'dd' }}</strong>
                    <span>{{ reservation.arrivalTime | date: 'MMM' }}</span>
                  </span>
                  <span class="agenda-copy">
                    <strong>{{ reservation.spaceNumber }} · {{ reservation.licensePlate }}</strong>
                    <small>{{ reservation.arrivalTime | date: 'HH:mm' }} → {{ reservation.departureTime | date: 'HH:mm' }}</small>
                  </span>
                  <span class="badge" [class]="'badge ' + statusClass(reservation.status)">{{ label(reservation.status) }}</span>
                </div>
              }
            </div>
          }
        </div>
      </section>

      <section class="panel">
        <header class="panel-head">
          <div><span class="eyebrow">{{ isManager() ? 'REGISTRE' : 'RACCOURCIS' }}</span><h2>{{ isManager() ? 'Dernières entrées' : 'Accès rapides' }}</h2></div>
          @if (isManager()) { <span class="badge neutral">{{ recentEntries().length }} sessions</span> }
        </header>
        <div class="panel-body">
          @if (isManager()) {
            @if (recentEntries().length === 0) {
              <div class="empty-state"><span class="state-icon"><app-icon name="entry" [size]="19" /></span><strong>Aucune entrée</strong><span>Les passages récents s’afficheront ici.</span></div>
            } @else {
              <div class="flow-list">
                @for (entry of recentEntries(); track entry.id) {
                  <div class="flow-item">
                    <span class="attention-marker">{{ entry.licensePlate.slice(0, 2) }}</span>
                    <span class="flow-copy"><strong class="mono">{{ entry.licensePlate }} · {{ entry.spaceNumber }}</strong><small>{{ entry.entryTime | date: 'dd/MM/yyyy HH:mm' }} · {{ label(entry.paymentStatus) }}</small></span>
                    <b class="mono">{{ entry.amount | money }}</b>
                  </div>
                }
              </div>
            }
          } @else {
            <div class="attention-list">
              <a class="attention-item" routerLink="/reservations">
                <span class="attention-marker"><app-icon name="reservations" [size]="15" /></span>
                <span class="attention-copy"><strong>Réserver une place</strong><small>Consulter les disponibilités et créer une réservation</small></span>
                <app-icon name="arrow-right" [size]="14" />
              </a>
              <a class="attention-item" routerLink="/subscriptions">
                <span class="attention-marker"><app-icon name="subscription" [size]="15" /></span>
                <span class="attention-copy"><strong>Gérer mon abonnement</strong><small>Suivre la validité et les échéances</small></span>
                <app-icon name="arrow-right" [size]="14" />
              </a>
              <a class="attention-item" routerLink="/vehicles">
                <span class="attention-marker"><app-icon name="vehicle" [size]="15" /></span>
                <span class="attention-copy"><strong>Mes véhicules</strong><small>Mettre à jour les plaques et modèles</small></span>
                <app-icon name="arrow-right" [size]="14" />
              </a>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class DashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly managerError = signal<string | null>(null);
  readonly occupancy = signal<Occupancy | null>(null);
  readonly revenue = signal<Revenue | null>(null);
  readonly recentEntries = signal<EntryExit[]>([]);
  readonly reservations = signal<Reservation[]>([]);
  readonly reservationTotal = signal(0);
  readonly spaces = signal<PlanSpace[]>([]);
  readonly availableSpaces = signal<Space[]>([]);
  readonly expiring = signal(0);
  readonly lastUpdated = signal<Date | null>(null);
  readonly today = new Date();

  readonly label = label;
  readonly statusClass = statusClass;

  readonly isManager = computed(() => this.auth.hasRole('ADMIN', 'MANAGER'));
  readonly isOperator = computed(() => this.auth.hasRole('ADMIN', 'MANAGER', 'OPERATOR'));

  readonly planSpaces = computed<Space[]>(() =>
    this.isOperator() ? this.spaces() : this.availableSpaces(),
  );

  readonly totalCount = computed(() => {
    const occupancy = this.occupancy();
    return occupancy ? occupancy.totalSpaces : this.spaces().length;
  });
  readonly availableCount = computed(() => {
    const occupancy = this.occupancy();
    if (occupancy) {
      return occupancy.available;
    }
    if (this.spaces().length > 0) {
      return this.spaces().filter((space) => space.status === 'LIBRE').length;
    }
    return this.availableSpaces().length;
  });
  readonly occupiedCount = computed(() => {
    const occupancy = this.occupancy();
    return occupancy ? occupancy.occupied : this.spaces().filter((s) => s.status === 'OCCUPEE').length;
  });
  readonly occupancyRate = computed(() => {
    const occupancy = this.occupancy();
    if (occupancy) {
      return Math.round(occupancy.occupancyRate);
    }
    const total = this.spaces().length;
    return total === 0 ? 0 : Math.round((this.occupiedCount() / total) * 100);
  });
  readonly activeReservations = computed(
    () => this.reservations().filter((r) => r.status === 'CONFIRMEE' || r.status === 'EN_COURS').length,
  );
  readonly upcomingReservations = computed(() => {
    const now = Date.now();
    return this.reservations()
      .filter(
        (r) =>
          (r.status === 'CONFIRMEE' || r.status === 'EN_ATTENTE') &&
          new Date(r.arrivalTime).getTime() >= now,
      )
      .sort((a, b) => new Date(a.arrivalTime).getTime() - new Date(b.arrivalTime).getTime());
  });
  readonly openFromPlan = computed(
    () => this.spaces().filter((space) => space.status === 'OCCUPEE').length,
  );
  readonly openSessions = computed(() => this.revenue()?.openSessions ?? this.openFromPlan());
  readonly zonesCount = computed(() => new Set(this.spaces().map((space) => space.zone)).size);
  readonly attentionCount = computed(() => this.statusRows()[3].count + this.statusRows()[1].count + this.expiring());
  lastSyncLabel(): string { return this.lastUpdated() ? `Synchronisé à ${this.lastUpdated()!.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'Synchronisation initiale'; }
  expiringSoon(): number { return this.expiring(); }
  readonly statusRows = computed(() => {
    const all = this.spaces();
    const total = all.length || 1;
    const statuses = ['LIBRE', 'RESERVEE', 'OCCUPEE', 'HORS_SERVICE'] as const;
    return statuses.map((status) => {
      const count = all.filter((space) => space.status === status).length;
      return {
        status,
        label: label(status),
        count,
        percent: Math.round((count / total) * 100),
      };
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.managerError.set(null);
    this.api.expiringSoon(7).subscribe({ next: (items) => this.expiring.set(items.length), error: () => undefined });

    this.api.allReservations().subscribe({
      next: (reservations) => {
        this.reservations.set(reservations);
        this.reservationTotal.set(reservations.length);
        this.lastUpdated.set(new Date());
      },
      error: (error) => {
        this.error.set(apiError(error));
        this.toast.error(apiError(error));
      },
    });

    if (this.isManager()) {
      this.api.occupancy().subscribe({
        next: (value) => this.occupancy.set(value),
        error: (error) => this.managerError.set(`Occupation indisponible : ${apiError(error)}`),
      });
      this.api.revenue().subscribe({
        next: (value) => this.revenue.set(value),
        error: (error) => this.managerError.set(`Recettes indisponibles : ${apiError(error)}`),
      });
      this.api.recentEntries(8).subscribe({
        next: (value) => this.recentEntries.set(value),
        error: (error) => this.managerError.set(`Entrées récentes indisponibles : ${apiError(error)}`),
      });
    }

    if (this.isOperator()) {
      this.api.allPlanSpaces().subscribe({
        next: (spaces) => {
          this.spaces.set(spaces);
          this.lastUpdated.set(new Date());
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.error.set(apiError(error));
          this.toast.error(apiError(error));
        },
      });
    } else {
      this.api.availableSpaces().subscribe({
        next: (value) => {
          this.availableSpaces.set(value);
          this.lastUpdated.set(new Date());
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.error.set(apiError(error));
          this.toast.error(apiError(error));
        },
      });
    }
  }
}
