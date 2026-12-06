import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import {
  AppUser,
  PageResponse,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_TYPES,
  Space,
  Subscription,
  SubscriptionStatus,
  SubscriptionType,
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

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [DatePipe, FormsModule, ReactiveFormsModule, MoneyPipe, Pager, SpaceBoard, ConfirmDialog, AppIcon, Modal],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">EXPLOITATION · ABONNEMENTS</span>
        <h1>Abonnements</h1>
        <p>Gérez les formules journalières, hebdomadaires, mensuelles et annuelles.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> abonnements</span>
          <span class="meta-chip"><strong>{{ expiring().length }}</strong> échéances proches</span>
        </div>
      </div>
      <div class="page-actions">
        @if (isStaff()) {
          <button type="button" class="btn ghost" (click)="expireDue()"><app-icon name="refresh" [size]="14" /> Expirer les échus</button>
        }
        <button type="button" class="btn" (click)="openCreate()"><app-icon name="plus" [size]="15" /> Nouvel abonnement</button>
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

    @if (expiring().length > 0) {
      <section class="panel">
        <header class="panel-head">
          <div><span class="eyebrow">SURVEILLANCE</span><h2>Expirent bientôt</h2></div>
          <span class="badge warning">{{ expiring().length }}</span>
        </header>
        <div class="panel-body">
          <div class="tag-list">
            @for (subscription of expiring(); track subscription.id) {
              <span class="badge warning">{{ subscription.licensePlate }} — {{ subscription.endDate | date: 'dd/MM/yyyy' }}</span>
            }
          </div>
        </div>
      </section>
    }

    <section class="data-panel panel">
      <header class="data-panel-head">
        <div>
          <span class="eyebrow">REGISTRE</span>
          <h2>Portefeuille d’abonnements</h2>
          <p>Recherchez un abonné ou filtrez par état de validité.</p>
        </div>
        <span class="badge neutral">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-search">
          <app-icon name="search" [size]="16" />
          <input aria-label="Rechercher un abonnement" placeholder="Utilisateur, plaque…" [(ngModel)]="filters.search" (keyup.enter)="load(0)" />
        </div>
        <div class="toolbar-filters">
          <div class="field">
            <label for="subscription-status">Statut</label>
            <select id="subscription-status" [(ngModel)]="filters.status" (change)="load(0)">
              <option value="">Tous</option>
              @for (status of statuses; track status) { <option [value]="status">{{ label(status) }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="subscription-sort">Trier par</label>
            <select id="subscription-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="startDate">Début</option>
              <option value="endDate">Fin</option>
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
            <span class="state-icon"><app-icon name="subscription" [size]="20" /></span>
            <strong>Aucun abonnement</strong>
            <span>Aucun abonnement ne correspond à ces filtres.</span>
            <button type="button" class="btn ghost sm" (click)="reset()">Effacer les filtres</button>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Abonné</th><th>Véhicule</th><th>Place</th><th>Formule</th><th>Période</th><th>Prix</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (subscription of result.content; track subscription.id) {
                  <tr>
                    <td data-label="Abonné"><div class="cell-main"><strong>{{ subscription.userName }}</strong><small>Abonnement #{{ subscription.id }}</small></div></td>
                    <td data-label="Véhicule"><span class="mono">{{ subscription.licensePlate }}</span></td>
                    <td data-label="Place">{{ subscription.spaceNumber ?? '—' }}</td>
                    <td data-label="Formule"><span class="badge neutral">{{ label(subscription.type) }}</span></td>
                    <td data-label="Période">{{ subscription.startDate | date: 'dd/MM/yyyy' }} → {{ subscription.endDate | date: 'dd/MM/yyyy' }}</td>
                    <td data-label="Prix"><span class="cell-amount">{{ subscription.price | money }}</span></td>
                    <td data-label="Statut">
                      <span class="badge" [class]="'badge ' + statusClass(subscription.status)">{{ label(subscription.status) }}</span>
                      @if (subscription.valid) { <span class="badge success">Valide</span> }
                    </td>
                    <td data-label="Actions">
                      <div class="table-actions">
                        @if (subscription.status === 'ACTIF') {
                          <button type="button" class="btn warn sm" (click)="cancel(subscription)">Annuler</button>
                        }
                        <button type="button" class="btn ghost sm" (click)="renew(subscription)">Renouveler</button>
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
        <div class="table-skeleton" aria-label="Chargement des abonnements"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="modalOpen()"
      title="Nouvel abonnement"
      eyebrow="CONTRAT D’ABONNEMENT"
      subtitle="Rattachez un véhicule à une place pour la période choisie."
      size="wide"
      [closable]="!saving()"
      (closed)="close()"
    >
      <form [formGroup]="form" (ngSubmit)="save()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Abonné et véhicule</div>
          <div class="form-grid">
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
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Formule et période</div>
          <div class="form-grid">
            <div class="field">
              <label for="subscription-type">Type de formule</label>
              <select id="subscription-type" formControlName="type">
                @for (type of types; track type) { <option [value]="type">{{ label(type) }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="subscription-start">Date de début <span class="required">*</span></label>
              <input id="subscription-start" type="date" formControlName="startDate" [attr.aria-invalid]="form.controls.startDate.invalid && form.controls.startDate.touched ? 'true' : null" />
              @if (form.controls.startDate.invalid && form.controls.startDate.touched) { <span class="field-message">La date de début est obligatoire.</span> }
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Place attribuée</div>
          <div class="form-grid">
            <div class="field span-2">
              <label>Place <span class="required">*</span></label>
              <select formControlName="spaceId" [attr.aria-invalid]="form.controls.spaceId.invalid && form.controls.spaceId.touched ? 'true' : null">
                <option [ngValue]="null">Sélectionner</option>
                @for (space of spaces(); track space.id) { <option [ngValue]="space.id">{{ space.number }} — {{ label(space.type) }}</option> }
              </select>
              @if (form.controls.spaceId.invalid && form.controls.spaceId.touched) { <span class="field-message">Sélectionnez une place sur le plan ou dans la liste.</span> }
            </div>
          </div>
          <app-space-board [spaces]="spaces()" [selectable]="true" [selectedId]="form.controls.spaceId.value" (spaceSelected)="selectSpace($event)" />
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="close()">Annuler</button>
          <button type="submit" class="btn" [disabled]="form.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Créer l’abonnement' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class SubscriptionsPage implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly types = SUBSCRIPTION_TYPES;
  readonly statuses = SUBSCRIPTION_STATUSES;
  readonly label = label;
  readonly statusClass = statusClass;

  readonly page = signal<PageResponse<Subscription> | null>(null);
  readonly expiring = signal<Subscription[]>([]);
  readonly users = signal<AppUser[]>([]);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly spaces = signal<Space[]>([]);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly lookupError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly modalOpen = signal(false);
  readonly confirmOpen = signal(false);
  readonly confirmBusy = signal(false);
  readonly confirmTitle = signal('Annuler l’abonnement');
  readonly confirmMessage = signal('L’abonnement sera annulé selon les règles du serveur.');
  private pendingConfirmation: (() => void) | null = null;

  readonly isAdmin = () => this.auth.hasRole('ADMIN');
  readonly isStaff = () => this.auth.hasRole('ADMIN', 'MANAGER', 'OPERATOR');

  filters = {
    search: '',
    status: '' as SubscriptionStatus | '',
    sortBy: 'startDate',
    sortDir: 'desc',
  };

  readonly form = this.fb.group({
    userId: this.fb.control<number | null>(null),
    vehicleId: this.fb.control<number | null>(null, [Validators.required]),
    spaceId: this.fb.control<number | null>(null, [Validators.required]),
    type: this.fb.nonNullable.control('MENSUEL' as SubscriptionType, [Validators.required]),
    startDate: this.fb.nonNullable.control(this.today(), [Validators.required]),
  });

  ngOnInit(): void {
    this.load(0);
    this.loadExpiring();
    this.loadLookups();
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .subscriptions({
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

  loadExpiring(): void {
    this.api.expiringSoon(7).subscribe({
      next: (result) => this.expiring.set(result),
      error: (error) => {
        const message = `Abonnements expirant bientôt indisponibles : ${apiError(error)}`;
        this.lookupError.update((current) => (current ? `${current} · ${message}` : message));
      },
    });
  }

  loadLookups(): void {
    this.lookupError.set(null);
    const fail = (label: string, error: unknown) => {
      const message = `${label} indisponible(s) : ${apiError(error)}`;
      this.lookupError.update((current) => (current ? `${current} · ${message}` : message));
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
    } else {
      const user = this.auth.user();
      if (user) {
        this.api.vehiclesByOwner(user.id).subscribe({
          next: (result) => this.vehicles.set(result),
          error: (error) => fail('Véhicules', error),
        });
      }
    }

    if (this.isStaff()) {
      this.api.allSpaces().subscribe({
        next: (result) => this.spaces.set(result.content),
        error: (error) => fail('Places', error),
      });
    } else {
      this.api.availableSpaces().subscribe({
        next: (result) => this.spaces.set(result),
        error: (error) => fail('Places', error),
      });
    }
  }

  selectSpace(space: Space): void { this.form.controls.spaceId.setValue(space.id); }

  vehiclesForSelectedUser(): Vehicle[] {
    if (!this.isAdmin()) {
      return this.vehicles();
    }
    const userId = this.form.controls.userId.value;
    if (userId === null) {
      return [];
    }
    return this.vehicles().filter((vehicle) => vehicle.ownerId === userId);
  }

  onUserChange(): void {
    this.form.controls.vehicleId.setValue(null);
  }

  reset(): void {
    this.filters = { search: '', status: '', sortBy: 'startDate', sortDir: 'desc' };
    this.load(0);
  }

  toggleDir(): void {
    this.filters.sortDir = this.filters.sortDir === 'asc' ? 'desc' : 'asc';
    this.load(0);
  }

  openCreate(): void {
    this.formError.set(null);
    this.form.reset({
      userId: this.isAdmin() ? null : this.auth.user()?.id ?? null,
      vehicleId: null,
      spaceId: null,
      type: 'MENSUEL',
      startDate: this.today(),
    });
    this.modalOpen.set(true);
  }

  close(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Complétez les champs obligatoires avant d’enregistrer.');
      return;
    }
    this.formError.set(null);
    const value = this.form.getRawValue();
    const userId = this.isAdmin() ? value.userId : this.auth.user()?.id ?? null;
    if (userId === null || value.vehicleId === null || value.spaceId === null) {
      this.formError.set('Complétez tous les champs obligatoires.');
      this.toast.error('Complétez tous les champs obligatoires.');
      return;
    }

    this.saving.set(true);
    this.api
      .createSubscription({
        userId,
        vehicleId: value.vehicleId,
        spaceId: value.spaceId,
        type: value.type,
        startDate: value.startDate,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('Abonnement créé.');
          this.close();
          this.load(this.page()?.page ?? 0);
          this.loadExpiring();
        },
        error: (error) => {
          this.saving.set(false);
          this.formError.set(apiError(error));
          this.toast.error(apiError(error));
        },
      });
  }

  cancel(subscription: Subscription): void {
    this.confirmTitle.set('Annuler l’abonnement');
    this.confirmMessage.set(`L’abonnement de ${subscription.licensePlate} sera annulé.`);
    this.pendingConfirmation = () =>
      this.api.cancelSubscription(subscription.id).subscribe({
        next: () => {
          this.completeConfirmation();
          this.toast.success('Abonnement annulé.');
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

  renew(subscription: Subscription): void {
    this.api.renewSubscription(subscription.id).subscribe({
      next: () => {
        this.toast.success('Abonnement renouvelé.');
        this.load(this.page()?.page ?? 0);
      },
      error: (error) => this.toast.error(apiError(error)),
    });
  }

  expireDue(): void {
    this.api.expireDueSubscriptions().subscribe({
      next: (count) => {
        this.toast.success(`${count} abonnement(s) expiré(s).`);
        this.load(0);
        this.loadExpiring();
      },
      error: (error) => this.toast.error(apiError(error)),
    });
  }

  private today(): string {
    const date = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
}
