import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import {
  PageResponse,
  SPACE_TYPES,
  Tariff,
  USER_TYPES,
  UserType,
  VEHICLE_TYPES,
  VehicleType,
  SpaceType,
  label,
} from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { ToastService } from '../core/toast.service';
import { apiError } from '../core/api-error';
import { MoneyPipe } from '../shared/money.pipe';
import { Pager } from '../shared/pager';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { AppIcon } from '../shared/icon';
import { Modal } from '../shared/modal';

@Component({
  selector: 'app-tariffs',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, MoneyPipe, Pager, ConfirmDialog, AppIcon, Modal],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">RÉFÉRENTIEL · TARIFICATION</span>
        <h1>Grille tarifaire</h1>
        <p>Configurez les prix horaires, plafonds et majorations par type de place et de véhicule.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> règles tarifaires</span>
          <span class="meta-chip">{{ canEdit() ? 'Modification autorisée' : 'Lecture seule' }}</span>
        </div>
      </div>
      @if (canEdit()) {
        <div class="page-actions">
          <button type="button" class="btn" (click)="openCreate()"><app-icon name="plus" [size]="15" /> Nouveau tarif</button>
        </div>
      }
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
          <span class="eyebrow">RÈGLES DE CALCUL</span>
          <h2>Tarifs applicables</h2>
          <p>Chaque règle combine un type de place, un type de véhicule et une zone.</p>
        </div>
        <span class="badge neutral">{{ page()?.totalElements ?? 0 }} tarif(s)</span>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-filters">
          <div class="field">
            <label for="tariff-sort">Trier par</label>
            <select id="tariff-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="name">Nom</option>
              <option value="pricePerHour">Prix horaire</option>
              <option value="spaceType">Type de place</option>
              <option value="vehicleType">Type de véhicule</option>
            </select>
          </div>
          <button type="button" class="btn ghost" (click)="toggleDir()"><app-icon name="sort" [size]="14" /> {{ filters.sortDir === 'asc' ? 'Asc' : 'Desc' }}</button>
          <button type="button" class="btn ghost" (click)="load(0)"><app-icon name="refresh" [size]="14" /> Actualiser</button>
        </div>
      </div>

      @if (page(); as result) {
        @if (result.content.length === 0) {
          <div class="empty-state"><span class="state-icon"><app-icon name="tariff" [size]="20" /></span><strong>Aucun tarif</strong><span>Ajoutez une règle tarifaire pour commencer.</span></div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Nom</th><th>Place</th><th>Véhicule</th><th>Zone</th><th>Prix / h</th><th>Minimum</th><th>Plafond</th><th>Réduction</th><th>Majoration</th><th>État</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (tariff of result.content; track tariff.id) {
                  <tr>
                    <td data-label="Nom"><div class="cell-main"><strong>{{ tariff.name }}</strong><small>Tarif #{{ tariff.id }}</small></div></td>
                    <td data-label="Place">{{ label(tariff.spaceType) }}</td>
                    <td data-label="Véhicule">{{ label(tariff.vehicleType) }}</td>
                    <td data-label="Zone">{{ tariff.zone ?? 'Toutes' }}</td>
                    <td data-label="Prix / h"><span class="cell-amount">{{ tariff.pricePerHour | money }}</span></td>
                    <td data-label="Minimum"><span class="cell-amount">{{ tariff.minimumPrice | money }}</span></td>
                    <td data-label="Plafond"><span class="cell-amount">{{ tariff.dailyCap | money }}</span></td>
                    <td data-label="Réduction">{{ tariff.subscriberDiscountPercent }} %</td>
                    <td data-label="Majoration">{{ tariff.overtimeSurchargePercent }} %</td>
                    <td data-label="État"><span class="badge" [class]="'badge ' + (tariff.active ? 'success' : 'neutral')">{{ tariff.active ? 'Actif' : 'Inactif' }}</span></td>
                    <td data-label="Actions">
                      @if (canEdit()) {
                        <div class="table-actions">
                          <button type="button" class="btn ghost sm" (click)="openEdit(tariff)">Modifier</button>
                          <button type="button" class="btn ghost sm" (click)="toggle(tariff)">{{ tariff.active ? 'Désactiver' : 'Activer' }}</button>
                          <button type="button" class="btn danger sm" (click)="remove(tariff)">Supprimer</button>
                        </div>
                      } @else {
                        <span class="muted small">Lecture seule</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="result.page" [totalPages]="result.totalPages" [totalElements]="result.totalElements" (pageChange)="load($event)" />
        }
      } @else if (loading()) {
        <div class="table-skeleton" aria-label="Chargement des tarifs"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="modalOpen()"
      [title]="editing() ? 'Modifier le tarif' : 'Nouveau tarif'"
      eyebrow="RÈGLE TARIFAIRE"
      subtitle="Définissez le périmètre d’application et les paramètres de calcul."
      size="xl"
      [closable]="!saving()"
      (closed)="close()"
    >
      <form [formGroup]="form" (ngSubmit)="save()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Périmètre d’application</div>
          <div class="form-grid">
            <div class="field span-2">
              <label for="tariff-name">Nom de la règle <span class="required">*</span></label>
              <input id="tariff-name" formControlName="name" autofocus [attr.aria-invalid]="form.controls.name.invalid && form.controls.name.touched ? 'true' : null" />
              @if (form.controls.name.invalid && form.controls.name.touched) { <span class="field-message">Le nom est obligatoire.</span> }
            </div>
            <div class="field">
              <label for="tariff-space-type">Type de place</label>
              <select id="tariff-space-type" formControlName="spaceType">
                @for (type of spaceTypes; track type) { <option [value]="type">{{ label(type) }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="tariff-vehicle-type">Type de véhicule</label>
              <select id="tariff-vehicle-type" formControlName="vehicleType">
                @for (type of vehicleTypes; track type) { <option [value]="type">{{ label(type) }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="tariff-zone">Zone (optionnelle)</label>
              <input id="tariff-zone" formControlName="zone" placeholder="Toutes les zones" />
            </div>
            <div class="field">
              <label for="tariff-user-type">Type d’utilisateur (optionnel)</label>
              <select id="tariff-user-type" formControlName="userType">
                <option [ngValue]="null">Tous</option>
                @for (type of userTypes; track type) { <option [ngValue]="type">{{ label(type) }}</option> }
              </select>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Paramètres de calcul</div>
          <div class="form-grid">
            <div class="field">
              <label for="tariff-price">Prix horaire <span class="required">*</span></label>
              <input id="tariff-price" type="number" step="0.01" formControlName="pricePerHour" [attr.aria-invalid]="form.controls.pricePerHour.invalid && form.controls.pricePerHour.touched ? 'true' : null" />
              @if (form.controls.pricePerHour.invalid && form.controls.pricePerHour.touched) { <span class="field-message">Le prix horaire doit être supérieur à zéro.</span> }
            </div>
            <div class="field">
              <label for="tariff-minimum">Prix minimum</label>
              <input id="tariff-minimum" type="number" step="0.01" formControlName="minimumPrice" />
            </div>
            <div class="field">
              <label for="tariff-cap">Plafond journalier</label>
              <input id="tariff-cap" type="number" step="0.01" formControlName="dailyCap" />
            </div>
            <div class="field">
              <label for="tariff-discount">Réduction abonné (%)</label>
              <input id="tariff-discount" type="number" step="0.1" formControlName="subscriberDiscountPercent" />
            </div>
            <div class="field">
              <label for="tariff-surcharge">Majoration dépassement (%)</label>
              <input id="tariff-surcharge" type="number" step="0.1" formControlName="overtimeSurchargePercent" />
            </div>
            @if (editing()) {
              <div class="field">
                <label class="row small"><input type="checkbox" formControlName="active" /> Tarif actif</label>
                <span class="field-hint">Un tarif inactif n’est plus appliqué lors du calcul des passages.</span>
              </div>
            }
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="close()">Annuler</button>
          <button type="submit" class="btn" [disabled]="form.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer le tarif' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class TariffsPage implements OnInit {
  private readonly api = inject(ParkingApi);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly spaceTypes = SPACE_TYPES;
  readonly vehicleTypes = VEHICLE_TYPES;
  readonly userTypes = USER_TYPES;
  readonly label = label;

  readonly page = signal<PageResponse<Tariff> | null>(null);
  readonly modalOpen = signal(false);
  readonly editing = signal<Tariff | null>(null);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly confirmBusy = signal(false);
  readonly confirmTitle = signal('Supprimer le tarif');
  readonly confirmMessage = signal('Cette suppression est irréversible.');
  private pendingConfirmation: (() => void) | null = null;

  readonly canEdit = () => this.auth.hasRole('ADMIN', 'MANAGER');

  filters = { sortBy: 'name', sortDir: 'asc' };

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [Validators.required]),
    spaceType: this.fb.nonNullable.control('STANDARD' as SpaceType, [Validators.required]),
    vehicleType: this.fb.nonNullable.control('VOITURE' as VehicleType, [Validators.required]),
    zone: this.fb.control<string | null>(null),
    userType: this.fb.control<UserType | null>(null),
    pricePerHour: this.fb.nonNullable.control(3, [Validators.required, Validators.min(0.01)]),
    minimumPrice: this.fb.nonNullable.control(2, [Validators.required, Validators.min(0)]),
    dailyCap: this.fb.nonNullable.control(20, [Validators.required, Validators.min(0)]),
    subscriberDiscountPercent: this.fb.nonNullable.control(10, [
      Validators.required,
      Validators.min(0),
      Validators.max(100),
    ]),
    overtimeSurchargePercent: this.fb.nonNullable.control(25, [
      Validators.required,
      Validators.min(0),
    ]),
    active: this.fb.nonNullable.control(true),
  });

  ngOnInit(): void {
    this.load(0);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .tariffs({ sortBy: this.filters.sortBy, sortDir: this.filters.sortDir, page, size: 10 })
      .subscribe({
        next: (result) => { this.page.set(result); this.loading.set(false); },
        error: (error) => { this.loading.set(false); this.error.set(apiError(error)); this.toast.error(apiError(error)); },
      });
  }

  toggleDir(): void {
    this.filters.sortDir = this.filters.sortDir === 'asc' ? 'desc' : 'asc';
    this.load(0);
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.form.reset({
      name: '',
      spaceType: 'STANDARD',
      vehicleType: 'VOITURE',
      zone: null,
      userType: null,
      pricePerHour: 3,
      minimumPrice: 2,
      dailyCap: 20,
      subscriberDiscountPercent: 10,
      overtimeSurchargePercent: 25,
      active: true,
    });
    this.modalOpen.set(true);
  }

  openEdit(tariff: Tariff): void {
    this.editing.set(tariff);
    this.formError.set(null);
    this.form.reset({
      name: tariff.name,
      spaceType: tariff.spaceType,
      vehicleType: tariff.vehicleType,
      zone: tariff.zone,
      userType: tariff.userType,
      pricePerHour: tariff.pricePerHour,
      minimumPrice: tariff.minimumPrice,
      dailyCap: tariff.dailyCap,
      subscriberDiscountPercent: tariff.subscriberDiscountPercent,
      overtimeSurchargePercent: tariff.overtimeSurchargePercent,
      active: tariff.active,
    });
    this.modalOpen.set(true);
  }

  close(): void {
    this.modalOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Vérifiez les valeurs saisies avant d’enregistrer.');
      return;
    }
    this.formError.set(null);
    const value = this.form.getRawValue();
    const current = this.editing();
    this.saving.set(true);
    const body = {
      name: value.name,
      spaceType: value.spaceType,
      vehicleType: value.vehicleType,
      zone: value.zone || null,
      userType: value.userType,
      pricePerHour: value.pricePerHour,
      minimumPrice: value.minimumPrice,
      dailyCap: value.dailyCap,
      subscriberDiscountPercent: value.subscriberDiscountPercent,
      overtimeSurchargePercent: value.overtimeSurchargePercent,
      active: value.active,
    };

    const request = current
      ? this.api.updateTariff(current.id, body)
      : this.api.createTariff(body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(current ? 'Tarif mis à jour.' : 'Tarif créé.');
        this.close();
        this.load(this.page()?.page ?? 0);
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error));
        this.toast.error(apiError(error));
      },
    });
  }

  toggle(tariff: Tariff): void {
    this.api.toggleTariff(tariff.id, !tariff.active).subscribe({
      next: () => {
        this.toast.success('Statut du tarif modifié.');
        this.load(this.page()?.page ?? 0);
      },
      error: (error) => this.toast.error(apiError(error)),
    });
  }

  remove(tariff: Tariff): void {
    this.confirmTitle.set('Supprimer le tarif');
    this.confirmMessage.set(`La règle « ${tariff.name} » sera supprimée définitivement.`);
    this.pendingConfirmation = () =>
      this.api.deleteTariff(tariff.id).subscribe({
        next: () => {
          this.completeConfirmation();
          this.toast.success('Tarif supprimé.');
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
