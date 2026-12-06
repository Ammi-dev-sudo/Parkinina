import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { EntryExit, Occupancy, Reservation, Revenue } from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { apiError } from '../core/api-error';
import { ToastService } from '../core/toast.service';
import { MoneyPipe } from '../shared/money.pipe';
import { AppIcon } from '../shared/icon';

interface CalendarCell {
  key: string;
  date: Date;
  day: number;
  inMonth: boolean;
  today: boolean;
  entries: number;
  reservations: number;
  revenue: number;
}

@Component({
  selector: 'app-statistics',
  standalone: true,
  imports: [MoneyPipe, AppIcon],
  template: `
    <div class="page-head statistics-heading">
      <div>
        <span class="eyebrow">PILOTAGE · ANALYSE D’ACTIVITÉ</span>
        <h1>Statistiques</h1>
        <p>Activité, occupation et revenus du parking, mois par mois.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ monthEntries().length }}</strong> entrées ce mois</span>
          <span class="meta-chip"><strong>{{ monthReservations().length }}</strong> réservations</span>
        </div>
      </div>
      <div class="page-actions">
        <span class="connection-chip"><i></i> Données consolidées</span>
        <button type="button" class="btn ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="15" />
          {{ loading() ? 'Actualisation…' : 'Actualiser' }}
        </button>
      </div>
    </div>

    @if (error()) {
      <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ error() }}</span><button type="button" class="btn ghost sm" (click)="load()">Réessayer</button></div>
    }

    <div class="statistics-kpis">
      <article class="statistics-kpi revenue-kpi">
        <span class="kpi-icon"><app-icon name="money" [size]="15" /></span>
        <div class="stat-label">Revenus du mois</div>
        <div class="stat-value">{{ monthRevenue() | money }}</div>
        <div class="stat-sub">{{ monthLabel() }}</div>
      </article>
      <article class="statistics-kpi">
        <span class="kpi-icon"><app-icon name="entry" [size]="15" /></span>
        <div class="stat-label">Entrées enregistrées</div>
        <div class="stat-value">{{ monthEntries().length }}</div>
        <div class="stat-sub">{{ monthOpenSessions() }} session(s) en cours</div>
      </article>
      <article class="statistics-kpi">
        <span class="kpi-icon"><app-icon name="reservations" [size]="15" /></span>
        <div class="stat-label">Réservations</div>
        <div class="stat-value">{{ monthReservations().length }}</div>
        <div class="stat-sub">sur le mois sélectionné</div>
      </article>
      <article class="statistics-kpi occupancy-kpi">
        <span class="kpi-icon"><app-icon name="parking" [size]="15" /></span>
        <div class="stat-label">Occupation actuelle</div>
        <div class="stat-value">{{ occupancyRate() }}%</div>
        <div class="stat-sub">{{ occupancy()?.occupied ?? 0 }} / {{ occupancy()?.totalSpaces ?? 0 }} places</div>
      </article>
    </div>

    <div class="statistics-layout">
      <section class="panel calendar-card">
        <div class="statistics-card-head">
          <div><span class="eyebrow">CALENDRIER D’ACTIVITÉ</span><h2>{{ monthLabel() }}</h2></div>
          <div class="calendar-controls">
            <button type="button" class="calendar-arrow" aria-label="Mois précédent" (click)="changeMonth(-1)"><app-icon name="arrow-left" [size]="14" /></button>
            <button type="button" class="calendar-arrow" aria-label="Mois suivant" (click)="changeMonth(1)"><app-icon name="chevron" [size]="14" /></button>
            <button type="button" class="calendar-today" (click)="goToToday()">Aujourd’hui</button>
          </div>
        </div>
        <div class="calendar-weekdays">
          @for (weekday of weekdays; track weekday) { <span>{{ weekday }}</span> }
        </div>
        <div class="calendar-grid">
          @for (cell of calendarDays(); track cell.key) {
            <button type="button" class="calendar-day" [class.outside]="!cell.inMonth"
              [class.selected]="cell.key === selectedDate()" [class.today]="cell.today"
              [class.has-activity]="cell.entries + cell.reservations > 0"
              [attr.aria-pressed]="cell.key === selectedDate()" [attr.title]="cell.entries + ' entrée(s), ' + cell.reservations + ' réservation(s)'"
              (click)="selectDay(cell)">
              <span>{{ cell.day }}</span>
              @if (cell.entries + cell.reservations > 0) {
                <i class="calendar-dot"></i>
                <small>{{ cell.entries + cell.reservations }}</small>
              }
            </button>
          }
        </div>
        <div class="calendar-legend"><span><i></i> Activité enregistrée</span><span>Sélectionnez un jour pour voir le détail</span></div>
      </section>

      <section class="panel selected-day-card">
        <span class="eyebrow">JOUR SÉLECTIONNÉ</span>
        <h2>{{ selectedDayLabel() }}</h2>
        <div class="day-total"><strong>{{ selectedDayRevenue() | money }}</strong><span>revenus enregistrés</span></div>
        <div class="day-metrics">
          <div><span>Entrées</span><strong>{{ selectedDayEntries().length }}</strong></div>
          <div><span>Réservations</span><strong>{{ selectedDayReservations().length }}</strong></div>
        </div>
        <div class="day-activity-list">
          @for (entry of selectedDayEntries().slice(0, 8); track entry.id) {
            <div class="day-activity-item">
              <span class="activity-time">{{ time(entry.entryTime) }}</span>
              <span class="activity-description"><strong>{{ entry.licensePlate }}</strong><small>Place {{ entry.spaceNumber }}</small></span>
              <b>{{ entry.amount | money }}</b>
            </div>
          } @empty {
            <div class="day-empty">Aucune entrée enregistrée pour ce jour.</div>
          }
        </div>
      </section>
    </div>

    <section class="panel monthly-chart-card">
      <div class="statistics-card-head">
        <div><span class="eyebrow">TENDANCE DES REVENUS</span><h2>Activité par semaine</h2></div>
        <span class="chart-total">{{ monthRevenue() | money }} <small>ce mois-ci</small></span>
      </div>
      <div class="weekly-chart">
        @for (week of weeklyRevenue(); track week.label; let i = $index) {
          <div class="weekly-column" [style.--column-index]="i">
            <span class="weekly-value">{{ week.revenue | money }}</span>
            <div class="bar-stage"><div class="weekly-bar" [style.height.%]="week.height"></div></div>
            <span class="weekly-label">{{ week.label }}</span>
          </div>
        }
      </div>
    </section>
  `,
})
export class StatisticsPage implements OnInit {
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly entries = signal<EntryExit[]>([]);
  readonly reservations = signal<Reservation[]>([]);
  readonly revenue = signal<Revenue | null>(null);
  readonly occupancy = signal<Occupancy | null>(null);
  readonly month = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  readonly selectedDate = signal(this.dateKey(new Date()));
  readonly weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  readonly monthLabel = computed(() => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(this.month()));
  readonly activeEntries = computed(() => this.entries());
  readonly activeReservations = computed(() => this.reservations());
  readonly monthEntries = computed(() => this.activeEntries().filter((entry) => this.inSelectedMonth(entry.entryTime)));
  readonly monthReservations = computed(() => this.activeReservations().filter((item) => this.inSelectedMonth(item.arrivalTime)));
  readonly monthRevenue = computed(() => this.monthEntries().reduce((sum, item) => sum + (item.amount || 0), 0));
  readonly monthOpenSessions = computed(() => this.monthEntries().filter((entry) => entry.open).length);
  readonly occupancyRate = computed(() => Math.round(this.occupancy()?.occupancyRate ?? 0));

  readonly selectedDayEntries = computed(() => this.activeEntries().filter((entry) => this.dateKey(new Date(entry.entryTime)) === this.selectedDate()));
  readonly selectedDayReservations = computed(() => this.activeReservations().filter((item) => this.dateKey(new Date(item.arrivalTime)) === this.selectedDate()));
  readonly selectedDayRevenue = computed(() => this.selectedDayEntries().reduce((sum, item) => sum + (item.amount || 0), 0));
  readonly selectedDayLabel = computed(() => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${this.selectedDate()}T12:00:00`)));

  readonly calendarDays = computed<CalendarCell[]>(() => {
    const month = this.month();
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const start = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1 - offset);
    const today = this.dateKey(new Date());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const key = this.dateKey(date);
      const entries = this.activeEntries().filter((item) => this.dateKey(new Date(item.entryTime)) === key);
      const reservations = this.activeReservations().filter((item) => this.dateKey(new Date(item.arrivalTime)) === key);
      return { key, date, day: date.getDate(), inMonth: date.getMonth() === month.getMonth(), today: key === today,
        entries: entries.length, reservations: reservations.length, revenue: entries.reduce((sum, item) => sum + (item.amount || 0), 0) };
    });
  });

  readonly weeklyRevenue = computed(() => {
    const days = this.calendarDays();
    const weeks = Array.from({ length: 6 }, (_, index) => {
      const visible = days.slice(index * 7, index * 7 + 7).filter((day) => day.inMonth);
      const revenue = visible.reduce((sum, day) => sum + day.revenue, 0);
      return { label: `Sem. ${index + 1}`, revenue };
    });
    const max = Math.max(...weeks.map((week) => week.revenue), 1);
    return weeks.map((week) => ({ ...week, height: Math.max(4, (week.revenue / max) * 100) }));
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ entries: this.api.allEntries(), reservations: this.api.allReservations(), revenue: this.api.revenue(), occupancy: this.api.occupancy() }).subscribe({
      next: (result) => {
        this.entries.set(result.entries);
        this.reservations.set(result.reservations);
        this.revenue.set(result.revenue);
        this.occupancy.set(result.occupancy);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error));
        this.toast.error('Impossible de charger les statistiques. Vérifiez que le service de parking est disponible.');
      },
    });
  }

  changeMonth(offset: number): void {
    const month = this.month();
    this.month.set(new Date(month.getFullYear(), month.getMonth() + offset, 1));
  }

  goToToday(): void {
    const today = new Date();
    this.month.set(new Date(today.getFullYear(), today.getMonth(), 1));
    this.selectedDate.set(this.dateKey(today));
  }

  selectDay(cell: CalendarCell): void {
    if (!cell.inMonth) this.month.set(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
    this.selectedDate.set(cell.key);
  }

  time(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }

  private inSelectedMonth(value: string): boolean {
    const date = new Date(value);
    return date.getFullYear() === this.month().getFullYear() && date.getMonth() === this.month().getMonth();
  }

  private dateKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

}
