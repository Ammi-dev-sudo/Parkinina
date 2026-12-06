import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import {
  AppUser,
  PageResponse,
  VEHICLE_TYPES,
  Vehicle,
  VehicleType,
  label,
} from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { ToastService } from '../core/toast.service';
import { apiError } from '../core/api-error';
import { Pager } from '../shared/pager';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { AppIcon } from '../shared/icon';
import { Modal } from '../shared/modal';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, Pager, ConfirmDialog, AppIcon, Modal],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">RÉFÉRENTIEL · VÉHICULES</span>
        <h1>Véhicules</h1>
        <p>Gérez le parc de véhicules rattachés aux utilisateurs.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> véhicules</span>
          <span class="meta-chip">Plaques et types</span>
        </div>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" (click)="openCreate()"><app-icon name="plus" [size]="15" /> Nouveau véhicule</button>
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

    <section class="data-panel panel">
      <header class="data-panel-head">
        <div>
          <span class="eyebrow">REGISTRE</span>
          <h2>Parc de véhicules</h2>
          <p>Recherchez par plaque, marque ou propriétaire.</p>
        </div>
        <span class="badge neutral">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-search">
          <app-icon name="search" [size]="16" />
          <input aria-label="Rechercher un véhicule" placeholder="Plaque, marque, modèle…" [(ngModel)]="filters.search" (keyup.enter)="load(0)" />
        </div>
        <div class="toolbar-filters">
          @if (isAdmin()) {
            <div class="field">
              <label for="vehicle-owner">Propriétaire</label>
              <select id="vehicle-owner" [(ngModel)]="filters.ownerId" (change)="load(0)">
                <option value="">Tous</option>
                @for (user of users(); track user.id) { <option [value]="user.id">{{ user.firstName }} {{ user.lastName }}</option> }
              </select>
            </div>
          }
          <div class="field">
            <label for="vehicle-sort">Trier par</label>
            <select id="vehicle-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="licensePlate">Plaque</option>
              <option value="brand">Marque</option>
              <option value="type">Type</option>
            </select>
          </div>
          <button type="button" class="btn ghost" (click)="toggleDir()"><app-icon name="sort" [size]="14" /> {{ filters.sortDir === 'asc' ? 'Asc' : 'Desc' }}</button>
          <button type="button" class="btn ghost" (click)="reset()">Réinitialiser</button>
        </div>
      </div>

      @if (filters.search || filters.ownerId) {
        <div class="filter-summary">
          <span>Filtres actifs</span>
          @if (filters.search) { <span class="filter-chip">Recherche · {{ filters.search }}</span> }
          @if (filters.ownerId) { <span class="filter-chip">Propriétaire sélectionné</span> }
          <span class="result-count">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
        </div>
      }

      @if (page(); as result) {
        @if (result.content.length === 0) {
          <div class="empty-state">
            <span class="state-icon"><app-icon name="vehicle" [size]="20" /></span>
            <strong>Aucun véhicule</strong>
            <span>Aucun véhicule ne correspond à ces filtres.</span>
            <button type="button" class="btn ghost sm" (click)="reset()">Effacer les filtres</button>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Plaque</th><th>Type</th><th>Marque / modèle</th><th>Propriétaire</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (vehicle of result.content; track vehicle.id) {
                  <tr>
                    <td data-label="Plaque"><div class="cell-main"><strong class="mono">{{ vehicle.licensePlate }}</strong><small>Véhicule #{{ vehicle.id }}</small></div></td>
                    <td data-label="Type"><span class="badge neutral">{{ label(vehicle.type) }}</span></td>
                    <td data-label="Marque / modèle">{{ vehicle.brand }} {{ vehicle.model }}</td>
                    <td data-label="Propriétaire">{{ vehicle.ownerName }}</td>
                    <td data-label="Actions">
                      <div class="table-actions">
                        <button type="button" class="btn ghost sm" (click)="openEdit(vehicle)">Modifier</button>
                        @if (isManager()) {
                          <button type="button" class="btn danger sm" (click)="remove(vehicle)">Supprimer</button>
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
        <div class="table-skeleton" aria-label="Chargement des véhicules"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="modalOpen()"
      [title]="editing() ? 'Modifier le véhicule' : 'Nouveau véhicule'"
      eyebrow="RÉFÉRENTIEL"
      [subtitle]="editing() ? 'Mettez à jour les caractéristiques du véhicule.' : 'Rattachez un nouveau véhicule à un usager.'"
      [closable]="!saving()"
      (closed)="close()"
    >
      <form [formGroup]="form" (ngSubmit)="save()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Identification</div>
          <div class="form-grid">
            <div class="field">
              <label for="vehicle-plate">Plaque d’immatriculation <span class="required">*</span></label>
              <input id="vehicle-plate" class="mono" formControlName="licensePlate" [readonly]="editing() !== null" autofocus [attr.aria-invalid]="form.controls.licensePlate.invalid && form.controls.licensePlate.touched ? 'true' : null" />
              @if (form.controls.licensePlate.invalid && form.controls.licensePlate.touched) { <span class="field-message">La plaque est obligatoire.</span> }
            </div>
            <div class="field">
              <label for="vehicle-type">Type de véhicule</label>
              <select id="vehicle-type" formControlName="type">
                @for (type of types; track type) { <option [value]="type">{{ label(type) }}</option> }
              </select>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Caractéristiques</div>
          <div class="form-grid">
            <div class="field">
              <label for="vehicle-brand">Marque <span class="required">*</span></label>
              <input id="vehicle-brand" formControlName="brand" [attr.aria-invalid]="form.controls.brand.invalid && form.controls.brand.touched ? 'true' : null" />
              @if (form.controls.brand.invalid && form.controls.brand.touched) { <span class="field-message">La marque est obligatoire.</span> }
            </div>
            <div class="field">
              <label for="vehicle-model">Modèle</label>
              <input id="vehicle-model" formControlName="model" />
            </div>
            @if (!editing() && isAdmin()) {
              <div class="field span-2">
                <label for="vehicle-owner-form">Propriétaire <span class="required">*</span></label>
                <select id="vehicle-owner-form" formControlName="ownerId">
                  <option [ngValue]="null">Sélectionner</option>
                  @for (user of users(); track user.id) { <option [ngValue]="user.id">{{ user.firstName }} {{ user.lastName }}</option> }
                </select>
              </div>
            }
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="close()">Annuler</button>
          <button type="submit" class="btn" [disabled]="form.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer le véhicule' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class VehiclesPage implements OnInit {
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly types = VEHICLE_TYPES;
  readonly label = label;

  readonly page = signal<PageResponse<Vehicle> | null>(null);
  readonly users = signal<AppUser[]>([]);
  readonly modalOpen = signal(false);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly editing = signal<Vehicle | null>(null);
  readonly confirmOpen = signal(false);
  readonly confirmBusy = signal(false);
  readonly confirmTitle = signal('Supprimer le véhicule');
  readonly confirmMessage = signal('Cette suppression est irréversible.');
  private pendingConfirmation: (() => void) | null = null;

  readonly isAdmin = () => this.auth.hasRole('ADMIN');
  readonly isManager = () => this.auth.hasRole('ADMIN', 'MANAGER');

  filters = {
    search: '',
    ownerId: '',
    sortBy: 'licensePlate',
    sortDir: 'asc',
  };

  readonly form = this.fb.group({
    licensePlate: this.fb.nonNullable.control('', [Validators.required]),
    type: this.fb.nonNullable.control('VOITURE' as VehicleType, [Validators.required]),
    brand: this.fb.nonNullable.control('', [Validators.required]),
    model: this.fb.nonNullable.control(''),
    ownerId: this.fb.control<number | null>(null),
  });

  ngOnInit(): void {
    this.load(0);
    if (this.isAdmin()) {
      this.api.userPageForRole().subscribe({
        next: (result) => this.users.set(result.content),
        error: () => undefined,
      });
    }
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const ownerId = this.isAdmin()
      ? this.filters.ownerId
      : (this.auth.user()?.id ?? '');
    this.api
      .vehicles({
        search: this.filters.search,
        ownerId,
        sortBy: this.filters.sortBy,
        sortDir: this.filters.sortDir,
        page,
        size: 10,
      })
      .subscribe({
        next: (result) => { this.page.set(result); this.loading.set(false); },
        error: (error) => { this.loading.set(false); this.error.set(apiError(error)); this.toast.error(apiError(error)); },
      });
  }

  reset(): void {
    this.filters = { search: '', ownerId: '', sortBy: 'licensePlate', sortDir: 'asc' };
    this.load(0);
  }

  toggleDir(): void {
    this.filters.sortDir = this.filters.sortDir === 'asc' ? 'desc' : 'asc';
    this.load(0);
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.form.reset({
      licensePlate: '',
      type: 'VOITURE',
      brand: '',
      model: '',
      ownerId: null,
    });
    this.modalOpen.set(true);
  }

  openEdit(vehicle: Vehicle): void {
    this.editing.set(vehicle);
    this.formError.set(null);
    this.form.reset({
      licensePlate: vehicle.licensePlate,
      type: vehicle.type,
      brand: vehicle.brand,
      model: vehicle.model,
      ownerId: vehicle.ownerId,
    });
    this.modalOpen.set(true);
  }

  close(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Complétez les champs obligatoires.');
      return;
    }
    this.formError.set(null);
    const value = this.form.getRawValue();
    const current = this.editing();
    this.saving.set(true);

    if (current) {
      this.api
        .updateVehicle(current.id, { type: value.type, brand: value.brand, model: value.model })
        .subscribe({
          next: () => this.saved('Véhicule mis à jour.'),
          error: (error) => this.failed(error),
        });
      return;
    }

    const ownerId = this.isAdmin() ? value.ownerId : this.auth.user()?.id ?? null;
    if (ownerId === null) {
      this.saving.set(false);
      this.toast.error('Sélectionnez un propriétaire.');
      return;
    }

    this.api
      .createVehicle({
        licensePlate: value.licensePlate,
        type: value.type,
        brand: value.brand,
        model: value.model,
        ownerId,
      })
      .subscribe({
        next: () => this.saved('Véhicule créé.'),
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

  remove(vehicle: Vehicle): void {
    this.confirmTitle.set('Supprimer le véhicule');
    this.confirmMessage.set(`Le véhicule ${vehicle.licensePlate} sera supprimé définitivement.`);
    this.pendingConfirmation = () =>
      this.api.deleteVehicle(vehicle.id).subscribe({
        next: () => {
          this.completeConfirmation();
          this.toast.success('Véhicule supprimé.');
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
}
