import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../core/auth.service';
import {
  AppUser,
  PageResponse,
  RESERVATION_STATUSES,
  Reservation,
  ReservationStatus,
  Space,
  Vehicle,
  label,
  statusClass,
} from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { ToastService } from '../core/toast.service';
import { apiError } from '../core/api-error';
import { MoneyPipe } from '../shared/money.pipe';
import { Pager } from '../shared/pager';
import { SpaceBoard } from '../shared/space-board';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { AppIcon } from '../shared/icon';
import { Modal } from '../shared/modal';

function reservationSchedule(
  allowPastArrival: () => boolean,
): (group: AbstractControl) => Record<string, boolean> | null {
  return (group) => {
    const arrival = group.get('arrivalTime')?.value;
    const departure = group.get('departureTime')?.value;
    if (!arrival || !departure) {
      return null;
    }
    const arrivalDate = new Date(arrival);
    const departureDate = new Date(departure);
    if (Number.isNaN(arrivalDate.getTime()) || Number.isNaN(departureDate.getTime())) {
      return null;
    }
    const errors: Record<string, boolean> = {};
    if (!allowPastArrival() && arrivalDate.getTime() <= Date.now()) {
      errors['arrivalNotFuture'] = true;
    }
    if (departureDate.getTime() <= arrivalDate.getTime()) {
      errors['departureBeforeArrival'] = true;
    }
    return Object.keys(errors).length > 0 ? errors : null;
  };
}

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [DatePipe, FormsModule, ReactiveFormsModule, MoneyPipe, Pager, SpaceBoard, ConfirmDialog, AppIcon, Modal],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">EXPLOITATION · RÉSERVATIONS</span>
        <h1>Réservations</h1>
        <p>Réservez une place, suivez le cycle de vie des créneaux et gérez les affectations.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> réservations</span>
          <span class="meta-chip">Créneaux horodatés</span>
        </div>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" (click)="openCreate()"><app-icon name="plus" [size]="15" /> Nouvelle réservation</button>
      </div>
    </div>

    <app-confirm-dialog
      [open]="confirmOpen()"
      [title]="confirmTitle()"
      [message]="confirmMessage()"
      [busy]="confirmBusy()"
      [danger]="true"
      (confirmed)="confirmAction()"
      (cancelled)="cancelConfirmation()"
    />

    @if (error()) {
      <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ error() }}</span><button type="button" class="btn ghost sm" (click)="load(page()?.page ?? 0)">Réessayer</button></div>
    }
    @if (lookupError()) {
      <div class="notice" role="status">{{ lookupError() }}</div>
    }

    <app-space-board [spaces]="spaces()" />

    <section class="data-panel panel">
      <header class="data-panel-head">
        <div>
          <span class="eyebrow">REGISTRE</span>
          <h2>Planning des réservations</h2>
          <p>Filtrez par statut ou recherchez une plaque, une place ou un usager.</p>
        </div>
        <span class="badge neutral">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-search">
          <app-icon name="search" [size]="16" />
          <input aria-label="Rechercher une réservation" placeholder="Place, plaque, utilisateur…" [(ngModel)]="filters.search" (keyup.enter)="load(0)" />
        </div>
        <div class="toolbar-filters">
          <div class="field">
            <label for="reservation-status">Statut</label>
            <select id="reservation-status" [(ngModel)]="filters.status" (change)="load(0)">
              <option value="">Tous</option>
              @for (status of statuses; track status) { <option [value]="status">{{ label(status) }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="reservation-sort">Trier par</label>
            <select id="reservation-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="arrivalTime">Arrivée</option>
              <option value="departureTime">Départ</option>
              <option value="price">Prix</option>
              <option value="status">Statut</option>
            </select>
          </div>
          <button type="button" class="btn ghost" (click)="toggleDir()"><app-icon name="sort" [size]="14" /> {{ filters.sortDir === 'asc' ? 'Asc' : 'Desc' }}</button>
          <button type="button" class="btn ghost" (click)="reset()">Réinitialiser</button>
        </div>
      </div>

      @if (filters.search || filters.status) {
        <div class="filter-summary">
          <span>Filtres actifs</span>
          @if (filters.search) { <span class="filter-chip">Recherche · {{ filters.search }}</span> }
          @if (filters.status) { <span class="filter-chip">Statut · {{ label(filters.status) }}</span> }
          <span class="result-count">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
        </div>
      }

      @if (page(); as result) {
        @if (result.content.length === 0) {
          <div class="empty-state">
            <span class="state-icon"><app-icon name="reservations" [size]="20" /></span>
            <strong>Aucune réservation</strong>
            <span>Aucun créneau ne correspond à ces filtres.</span>
            <button type="button" class="btn ghost sm" (click)="reset()">Effacer les filtres</button>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Place</th><th>Véhicule</th><th>Arrivée prévue</th><th>Départ prévu</th><th>Prix</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (reservation of result.content; track reservation.id) {
                  <tr [class.row-updated]="updatedId() === reservation.id">
                    <td data-label="Place"><div class="cell-main"><strong class="cell-code">{{ reservation.spaceNumber }}</strong><small>Place attribuée</small></div></td>
                    <td data-label="Véhicule"><span class="mono">{{ reservation.licensePlate }}</span></td>
                    <td data-label="Arrivée">{{ reservation.arrivalTime | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td data-label="Départ">{{ reservation.departureTime | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td data-label="Prix"><span class="cell-amount">{{ reservation.price | money }}</span></td>
                    <td data-label="Statut"><span class="badge" [class]="'badge ' + statusClass(reservation.status)">{{ label(reservation.status) }}</span></td>
                    <td data-label="Actions">
                      <div class="table-actions">
                        @if (isStaff() && reservation.status === 'CONFIRMEE') {
                          <button type="button" class="btn success sm" (click)="action(reservation, 'start')">Démarrer</button>
                        }
                        @if (isStaff() && reservation.status === 'EN_COURS') {
                          <button type="button" class="btn success sm" (click)="action(reservation, 'complete')">Terminer</button>
                        }
                        @if (reservation.status !== 'ANNULEE' && reservation.status !== 'TERMINEE') {
                          <button type="button" class="btn warn sm" (click)="action(reservation, 'cancel')">Annuler</button>
                        }
                        @if (isStaff()) {
                          <button type="button" class="btn ghost sm" (click)="openEdit(reservation)">Modifier</button>
                        }
                        @if (isManager()) {
                          <button type="button" class="btn danger sm" (click)="remove(reservation)">Supprimer</button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="result.page" [totalPages]="result.totalPages" [totalElements]="result.totalElements" (pageChange)="load($event)" />
        }
      } @else if (loading()) {
        <div class="table-skeleton" aria-label="Chargement des réservations"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="modalOpen()"
      [title]="editing() ? 'Modifier la réservation' : 'Nouvelle réservation'"
      eyebrow="PLANNING"
      [subtitle]="editing() ? 'Ajustez le créneau ou réaffectez la place.' : 'Choisissez un véhicule, un créneau et une place.'"
      size="wide"
      [closable]="!saving()"
      (closed)="close()"
    >
      <form [formGroup]="form" (ngSubmit)="save()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Usager et véhicule</div>
          <div class="form-grid">
            @if (!editing()) {
              <div class="field">
                <label>Utilisateur</label>
                @if (isAdmin()) {
                  <select formControlName="userId" (change)="onUserChange()">
                    <option [ngValue]="null">Sélectionner</option>
                    @for (user of users(); track user.id) { <option [ngValue]="user.id">{{ user.firstName }} {{ user.lastName }}</option> }
                  </select>
                } @else {
                  <input [value]="auth.user()?.fullName" readonly />
                }
              </div>
              <div class="field">
                <label>Véhicule <span class="required">*</span></label>
                <select formControlName="vehicleId" [attr.aria-invalid]="form.controls.vehicleId.invalid && form.controls.vehicleId.touched ? 'true' : null">
                  <option [ngValue]="null">Sélectionner</option>
                  @for (vehicle of vehiclesForSelectedUser(); track vehicle.id) {
                    <option [ngValue]="vehicle.id">{{ vehicle.licensePlate }} — {{ vehicle.brand }} {{ vehicle.model }}</option>
                  }
                </select>
                @if (form.controls.vehicleId.invalid && form.controls.vehicleId.touched) { <span class="field-message">Sélectionnez un véhicule.</span> }
              </div>
            } @else {
              <div class="field"><label>Véhicule</label><input [value]="editing()?.licensePlate" readonly /></div>
              <div class="field"><label>Place actuelle</label><input [value]="editing()?.spaceNumber" readonly /></div>
            }
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Créneau de stationnement</div>
          <div class="form-grid">
            <div class="field">
              <label for="reservation-arrival">Arrivée prévue <span class="required">*</span></label>
              <input id="reservation-arrival" type="datetime-local" formControlName="arrivalTime" [attr.aria-invalid]="form.hasError('arrivalNotFuture') ? 'true' : null" />
              @if (form.hasError('arrivalNotFuture')) { <span class="field-message">La date d’arrivée doit être dans le futur.</span> }
            </div>
            <div class="field">
              <label for="reservation-departure">Départ prévu <span class="required">*</span></label>
              <input id="reservation-departure" type="datetime-local" formControlName="departureTime" [attr.aria-invalid]="form.hasError('departureBeforeArrival') ? 'true' : null" />
              @if (form.hasError('departureBeforeArrival')) { <span class="field-message">La date de départ doit être après la date d’arrivée.</span> }
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Affectation de la place</div>
          <div class="form-grid">
            <div class="field span-2">
              <label>Place {{ editing() ? '(nouvelle place)' : '(optionnelle)' }}</label>
              @if (isStaff()) {
                <select formControlName="spaceId">
                  <option [ngValue]="null">Attribution automatique</option>
                  @for (space of spaces(); track space.id) {
                    <option [ngValue]="space.id">{{ space.number }} — {{ label(space.type) }} ({{ label(space.status) }})</option>
                  }
                </select>
              } @else {
                <input [value]="editing()?.spaceNumber + ' (attribution automatique si vide)'" readonly />
              }
              <span class="field-hint">Sélectionnez une place sur le plan ci-dessous ou laissez le système attribuer la première place compatible.</span>
            </div>
          </div>
          @if (isStaff()) {
            <app-space-board [spaces]="spaces()" [selectable]="true" [selectedId]="form.controls.spaceId.value" (spaceSelected)="selectSpace($event)" />
          }
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="close()">Annuler</button>
          <button type="submit" class="btn" [disabled]="form.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer la réservation' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class ReservationsPage implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly statuses = RESERVATION_STATUSES;
  readonly label = label;
  readonly statusClass = statusClass;

  readonly page = signal<PageResponse<Reservation> | null>(null);
  readonly updatedId = signal<number | null>(null);
  private updatedTimer: ReturnType<typeof setTimeout> | null = null;
  readonly users = signal<AppUser[]>([]);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly spaces = signal<Space[]>([]);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly lookupError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly modalOpen = signal(false);
  readonly editing = signal<Reservation | null>(null);
  readonly confirmOpen = signal(false);
  readonly confirmBusy = signal(false);
  readonly confirmTitle = signal('Supprimer la réservation');
  readonly confirmMessage = signal('Cette suppression est irréversible.');
  private pendingConfirmation: (() => void) | null = null;

  readonly isAdmin = () => this.auth.hasRole('ADMIN');
  readonly isStaff = () => this.auth.hasRole('ADMIN', 'MANAGER', 'OPERATOR');
  readonly isManager = () => this.auth.hasRole('ADMIN', 'MANAGER');

  filters = {
    search: '',
    status: '' as ReservationStatus | '',
    sortBy: 'arrivalTime',
    sortDir: 'desc',
  };

  readonly form = this.fb.group(
    {
      userId: this.fb.control<number | null>(null),
      vehicleId: this.fb.control<number | null>(null, [Validators.required]),
      arrivalTime: this.fb.nonNullable.control('', [Validators.required]),
      departureTime: this.fb.nonNullable.control('', [Validators.required]),
      spaceId: this.fb.control<number | null>(null),
    },
    { validators: reservationSchedule(() => this.editing() !== null) },
  );

  ngOnInit(): void {
    this.load(0);
    this.loadLookups();
  }

  ngOnDestroy(): void {
    if (this.updatedTimer) {
      clearTimeout(this.updatedTimer);
    }
  }

  private pulse(id: number): void {
    this.updatedId.set(id);
    if (this.updatedTimer) {
      clearTimeout(this.updatedTimer);
    }
    this.updatedTimer = setTimeout(() => this.updatedId.set(null), 1100);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .reservations({
        search: this.filters.search,
        status: this.filters.status,
        sortBy: this.filters.sortBy,
        sortDir: this.filters.sortDir,
        page,
        size: 10,
      })
      .subscribe({
        next: (result) => {
          this.page.set(result);
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.error.set(apiError(error));
          this.toast.error(apiError(error));
        },
      });
  }

  loadLookups(): void {
    this.lookupError.set(null);
    const fail = (label: string, error: unknown) => {
      const message = `${label} indisponible(s) : ${apiError(error)}`;
      this.lookupError.update((current) => (current ? `${current} · ${message}` : message));
      this.toast.error(message);
    };
    if (this.isAdmin()) {
      this.api.userPageForRole().subscribe({
        next: (result) => this.users.set(result.content),
        error: (error) => fail('Utilisateurs', error),
      });
      this.api.allVehicles().subscribe({
        next: (result) => this.vehicles.set(result.content),
        error: (error) => fail('Véhicules', error),
      });
      this.api.allSpaces().subscribe({
        next: (result) => this.spaces.set(result.content),
        error: (error) => fail('Places', error),
      });
    } else {
      const user = this.auth.user();
      if (user) {
        this.api.vehiclesByOwner(user.id).subscribe({
          next: (result) => this.vehicles.set(result),
          error: (error) => fail('Véhicules', error),
        });
        this.api.availableSpaces().subscribe({
          next: (result) => this.spaces.set(result),
          error: (error) => fail('Places', error),
        });
      }
      if (this.isStaff()) {
        this.api.allSpaces().subscribe({
          next: (result) => this.spaces.set(result.content),
          error: (error) => fail('Places', error),
        });
      }
    }
  }

  vehiclesForSelectedUser(): Vehicle[] {
    const userId = this.form.controls.userId.value;
    if (!this.isAdmin() || userId === null) {
      return this.isAdmin() ? this.vehicles() : this.vehicles();
    }
    return this.vehicles().filter((vehicle) => vehicle.ownerId === userId);
  }

  onUserChange(): void {
    this.form.controls.vehicleId.setValue(null);
  }

  selectSpace(space: Space): void { this.form.controls.spaceId.setValue(space.id); }

  reset(): void {
    this.filters = { search: '', status: '', sortBy: 'arrivalTime', sortDir: 'desc' };
    this.load(0);
  }

  toggleDir(): void {
    this.filters.sortDir = this.filters.sortDir === 'asc' ? 'desc' : 'asc';
    this.load(0);
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    const arrival = this.toInput(new Date(Date.now() + 60 * 60 * 1000));
    const departure = this.toInput(new Date(Date.now() + 3 * 60 * 60 * 1000));
    this.form.reset({
      userId: this.isAdmin() ? null : this.auth.user()?.id ?? null,
      vehicleId: null,
      arrivalTime: arrival,
      departureTime: departure,
      spaceId: null,
    });
    this.modalOpen.set(true);
  }

  openEdit(reservation: Reservation): void {
    this.editing.set(reservation);
    this.formError.set(null);
    this.form.reset({
      userId: reservation.userId,
      vehicleId: reservation.vehicleId,
      arrivalTime: reservation.arrivalTime.slice(0, 16),
      departureTime: reservation.departureTime.slice(0, 16),
      spaceId: reservation.spaceId,
    });
    this.modalOpen.set(true);
  }

  close(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set(
        this.form.hasError('arrivalNotFuture')
          ? 'La date d’arrivée doit être dans le futur.'
          : this.form.hasError('departureBeforeArrival')
            ? 'La date de départ doit être après la date d’arrivée.'
            : 'Complétez les champs obligatoires avant d’enregistrer.',
      );
      return;
    }
    this.formError.set(null);
    const value = this.form.getRawValue();
    const current = this.editing();
    this.saving.set(true);

    if (current) {
      this.api
        .updateReservation(current.id, {
          arrivalTime: value.arrivalTime,
          departureTime: value.departureTime,
          spaceId: value.spaceId ?? current.spaceId,
        })
        .subscribe({
          next: () => {
            this.pulse(current.id);
            this.saved('Réservation mise à jour.');
          },
          error: (error) => this.failed(error),
        });
      return;
    }

    const userId = this.isAdmin() ? value.userId : this.auth.user()?.id ?? null;
    if (userId === null) {
      this.saving.set(false);
      this.toast.error('Sélectionnez un utilisateur.');
      return;
    }

    this.api
      .createReservation({
        userId,
        vehicleId: value.vehicleId ?? 0,
        arrivalTime: value.arrivalTime,
        departureTime: value.departureTime,
        spaceId: value.spaceId,
      })
      .subscribe({
        next: () => this.saved('Réservation créée.'),
        error: (error) => this.failed(error),
      });
  }

  private saved(message: string): void {
    this.saving.set(false);
    this.toast.success(message);
    this.close();
    this.load(this.page()?.page ?? 0);
  }

  private failed(error: unknown): void {
    this.saving.set(false);
    this.formError.set(apiError(error));
    this.toast.error(apiError(error));
  }

  action(reservation: Reservation, action: 'start' | 'complete' | 'cancel'): void {
    this.api.reservationAction(reservation.id, action).subscribe({
      next: () => {
        this.pulse(reservation.id);
        this.toast.success('Statut de la réservation mis à jour.');
        this.load(this.page()?.page ?? 0);
      },
      error: (error) => this.toast.error(apiError(error)),
    });
  }

  remove(reservation: Reservation): void {
    this.confirmTitle.set('Supprimer la réservation');
    this.confirmMessage.set(`La réservation de ${reservation.licensePlate} sera supprimée définitivement.`);
    this.pendingConfirmation = () =>
      this.api.deleteReservation(reservation.id).subscribe({
        next: () => {
          this.completeConfirmation();
          this.toast.success('Réservation supprimée.');
          this.load(this.page()?.page ?? 0);
        },
        error: (error) => {
          this.completeConfirmation();
          this.toast.error(apiError(error));
        },
      });
    this.confirmOpen.set(true);
  }

  confirmAction(): void {
    if (this.pendingConfirmation) {
      this.confirmBusy.set(true);
      this.pendingConfirmation();
    }
  }

  cancelConfirmation(): void {
    this.pendingConfirmation = null;
    this.confirmOpen.set(false);
  }

  private completeConfirmation(): void {
    this.pendingConfirmation = null;
    this.confirmBusy.set(false);
    this.confirmOpen.set(false);
  }

  private toInput(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}
