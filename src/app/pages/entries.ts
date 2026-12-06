import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  EntryExit,
  PageResponse,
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
import { AppIcon } from '../shared/icon';
import { Modal } from '../shared/modal';

@Component({
  selector: 'app-entries',
  standalone: true,
  imports: [DatePipe, FormsModule, ReactiveFormsModule, MoneyPipe, Pager, AppIcon, Modal],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">EXPLOITATION · PASSAGES</span>
        <h1>Entrées / sorties</h1>
        <p>Enregistrez les passages, calculez le montant dû et confirmez les encaissements.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> sessions</span>
          <span class="meta-chip">{{ openCount() }} en cours</span>
        </div>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" (click)="openEntry()"><app-icon name="plus" [size]="15" /> Nouvelle entrée</button>
      </div>
    </div>

    @if (error()) {
      <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ error() }}</span><button type="button" class="btn ghost sm" (click)="load(page()?.page ?? 0)">Réessayer</button></div>
    }
    @if (lookupError()) {
      <div class="notice" role="status">{{ lookupError() }}</div>
    }

    <section class="data-panel panel">
      <header class="data-panel-head">
        <div>
          <span class="eyebrow">REGISTRE DES PASSAGES</span>
          <h2>Sessions de stationnement</h2>
          <p>Suivez les véhicules présents et les paiements à encaisser.</p>
        </div>
        <span class="badge neutral">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-search">
          <app-icon name="search" [size]="16" />
          <input aria-label="Rechercher un passage" placeholder="Plaque, place…" [(ngModel)]="filters.search" (keyup.enter)="load(0)" />
        </div>
        <div class="toolbar-filters">
          <div class="field">
            <label for="entry-state">Sessions</label>
            <select id="entry-state" [(ngModel)]="filters.onlyOpen" (change)="load(0)">
              <option [ngValue]="false">Toutes</option>
              <option [ngValue]="true">Ouvertes uniquement</option>
            </select>
          </div>
          <div class="field">
            <label for="entry-sort">Trier par</label>
            <select id="entry-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="entryTime">Entrée</option>
              <option value="exitTime">Sortie</option>
              <option value="amount">Montant</option>
            </select>
          </div>
          <button type="button" class="btn ghost" (click)="toggleDir()"><app-icon name="sort" [size]="14" /> {{ filters.sortDir === 'asc' ? 'Asc' : 'Desc' }}</button>
          <button type="button" class="btn ghost" (click)="reset()">Réinitialiser</button>
        </div>
      </div>

      @if (filters.search || filters.onlyOpen) {
        <div class="filter-summary">
          <span>Filtres actifs</span>
          @if (filters.search) { <span class="filter-chip">Recherche · {{ filters.search }}</span> }
          @if (filters.onlyOpen) { <span class="filter-chip">Sessions · ouvertes</span> }
          <span class="result-count">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
        </div>
      }

      @if (page(); as result) {
        @if (result.content.length === 0) {
          <div class="empty-state">
            <span class="state-icon"><app-icon name="entry" [size]="20" /></span>
            <strong>Aucune session</strong>
            <span>Aucun passage ne correspond à ces filtres.</span>
            <button type="button" class="btn ghost sm" (click)="reset()">Effacer les filtres</button>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Véhicule</th><th>Place</th><th>Entrée</th><th>Sortie</th><th>Montant</th><th>Paiement</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (entry of result.content; track entry.id) {
                  <tr [class.row-updated]="updatedId() === entry.id">
                    <td data-label="Véhicule"><div class="cell-main"><strong class="mono">{{ entry.licensePlate }}</strong><small>{{ entry.open ? 'Session ouverte' : 'Session clôturée' }}</small></div></td>
                    <td data-label="Place">{{ entry.spaceNumber }}</td>
                    <td data-label="Entrée">{{ entry.entryTime | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td data-label="Sortie">{{ entry.exitTime ? (entry.exitTime | date: 'dd/MM/yyyy HH:mm') : '—' }}</td>
                    <td data-label="Montant"><span class="cell-amount">{{ entry.amount | money }}</span></td>
                    <td data-label="Paiement"><span class="badge" [class]="'badge ' + statusClass(entry.paymentStatus)">{{ label(entry.paymentStatus) }}</span></td>
                    <td data-label="Actions">
                      <div class="table-actions">
                        @if (entry.open) {
                          <button type="button" class="btn warn sm" (click)="openExit(entry)">Enregistrer la sortie</button>
                          <span class="badge info">En cours</span>
                        }
                        @if (!entry.open && entry.paymentStatus !== 'PAYE') {
                          <button type="button" class="btn success sm" (click)="pay(entry)">Encaisser</button>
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
        <div class="table-skeleton" aria-label="Chargement des passages"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="entryModal()"
      title="Nouvelle entrée"
      eyebrow="ENREGISTREMENT D’UN PASSAGE"
      subtitle="Sélectionnez le véhicule et l’heure d’entrée. La place peut être attribuée automatiquement."
      [closable]="!saving()"
      (closed)="entryModal.set(false)"
    >
      <form [formGroup]="entryForm" (ngSubmit)="saveEntry()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Véhicule et emplacement</div>
          <div class="form-grid">
            <div class="field">
              <label for="entry-vehicle">Véhicule <span class="required">*</span></label>
              <select id="entry-vehicle" formControlName="vehicleId" [attr.aria-invalid]="entryForm.controls.vehicleId.invalid && entryForm.controls.vehicleId.touched ? 'true' : null">
                <option [ngValue]="null">Sélectionner</option>
                @for (vehicle of vehicles(); track vehicle.id) {
                  <option [ngValue]="vehicle.id">{{ vehicle.licensePlate }} — {{ vehicle.brand }} {{ vehicle.model }}</option>
                }
              </select>
              @if (entryForm.controls.vehicleId.invalid && entryForm.controls.vehicleId.touched) { <span class="field-message">Sélectionnez un véhicule.</span> }
            </div>
            <div class="field">
              <label for="entry-space">Place (optionnelle)</label>
              <select id="entry-space" formControlName="spaceId">
                <option [ngValue]="null">Attribution automatique</option>
                @for (space of spaces(); track space.id) {
                  <option [ngValue]="space.id">{{ space.number }} — {{ label(space.type) }}</option>
                }
              </select>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Horodatage</div>
          <div class="form-grid">
            <div class="field span-2">
              <label for="entry-time">Heure d’entrée <span class="required">*</span></label>
              <input id="entry-time" type="datetime-local" formControlName="entryTime" />
              <span class="field-hint">Le tarif sera calculé à partir de cet horodatage lors de la sortie.</span>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="entryModal.set(false)">Annuler</button>
          <button type="submit" class="btn" [disabled]="entryForm.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer l’entrée' }}</button>
        </div>
      </form>
    </app-modal>

    <app-modal
      [open]="exitModal() !== null"
      [title]="exitModal() ? 'Sortie du véhicule ' + exitModal()!.licensePlate : 'Sortie du véhicule'"
      eyebrow="CLÔTURE DE SESSION"
      subtitle="Confirmez l’heure de sortie pour calculer le montant dû."
      [closable]="!saving()"
      (closed)="exitModal.set(null)"
    >
      @if (exitModal(); as entry) {
        <form [formGroup]="exitForm" (ngSubmit)="saveExit()">
          @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

          <div class="form-section">
            <div class="form-section-title">Session concernée</div>
            <div class="head-meta" style="margin-top: 0">
              <span class="meta-chip">Place <strong>{{ entry.spaceNumber }}</strong></span>
              <span class="meta-chip">Entrée <strong>{{ entry.entryTime | date: 'dd/MM/yyyy HH:mm' }}</strong></span>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title">Horodatage de sortie</div>
            <div class="form-grid">
              <div class="field span-2">
                <label for="exit-time">Heure de sortie <span class="required">*</span></label>
                <input id="exit-time" type="datetime-local" formControlName="exitTime" />
                <span class="field-hint">La sortie doit être postérieure à l’entrée. Le montant sera calculé automatiquement.</span>
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn ghost" [disabled]="saving()" (click)="exitModal.set(null)">Annuler</button>
            <button type="submit" class="btn" [disabled]="saving()">{{ saving() ? 'Calcul…' : 'Enregistrer la sortie' }}</button>
          </div>
        </form>
      }
    </app-modal>
  `,
})
export class EntriesPage implements OnInit, OnDestroy {
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly label = label;
  readonly statusClass = statusClass;

  readonly page = signal<PageResponse<EntryExit> | null>(null);
  readonly updatedId = signal<number | null>(null);
  private updatedTimer: ReturnType<typeof setTimeout> | null = null;
  readonly vehicles = signal<Vehicle[]>([]);
  readonly spaces = signal<Space[]>([]);
  readonly entryModal = signal(false);
  readonly exitModal = signal<EntryExit | null>(null);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly lookupError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly openCount = () => this.page()?.content.filter((entry) => entry.open).length ?? 0;

  filters = {
    search: '',
    onlyOpen: false,
    sortBy: 'entryTime',
    sortDir: 'desc',
  };

  readonly entryForm = this.fb.group({
    vehicleId: this.fb.control<number | null>(null, [Validators.required]),
    spaceId: this.fb.control<number | null>(null),
    entryTime: this.fb.nonNullable.control(this.now(), [Validators.required]),
  });

  readonly exitForm = this.fb.nonNullable.group({
    exitTime: [this.now(), [Validators.required]],
  });

  ngOnInit(): void {
    this.load(0);
    this.api.allVehicles().subscribe({
      next: (result) => this.vehicles.set(result.content),
      error: (error) => this.lookupFailed('Véhicules', error),
    });
    this.loadSpaces();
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

  private lookupFailed(label: string, error: unknown): void {
    const message = `${label} indisponible(s) : ${apiError(error)}`;
    this.lookupError.update((current) => (current ? `${current} · ${message}` : message));
    this.toast.error(message);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .entries({
        search: this.filters.search,
        onlyOpen: this.filters.onlyOpen,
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

  loadSpaces(): void {
    this.api.availableSpaces().subscribe({
      next: (result) => this.spaces.set(result),
      error: (error) => this.lookupFailed('Places', error),
    });
  }

  reset(): void {
    this.filters = { search: '', onlyOpen: false, sortBy: 'entryTime', sortDir: 'desc' };
    this.load(0);
  }

  toggleDir(): void {
    this.filters.sortDir = this.filters.sortDir === 'asc' ? 'desc' : 'asc';
    this.load(0);
  }

  openEntry(): void {
    this.formError.set(null);
    this.entryForm.reset({ vehicleId: null, spaceId: null, entryTime: this.now() });
    this.entryModal.set(true);
  }

  saveEntry(): void {
    if (this.entryForm.invalid) {
      this.entryForm.markAllAsTouched();
      this.formError.set('Sélectionnez un véhicule avant d’enregistrer.');
      return;
    }
    this.formError.set(null);
    const value = this.entryForm.getRawValue();
    this.saving.set(true);
    this.api
      .createEntry({ vehicleId: value.vehicleId ?? 0, spaceId: value.spaceId, entryTime: value.entryTime })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('Entrée enregistrée.');
          this.entryModal.set(false);
          this.load(0);
          this.loadSpaces();
        },
        error: (error) => {
          this.saving.set(false);
          this.formError.set(apiError(error));
          this.toast.error(apiError(error));
        },
      });
  }

  openExit(entry: EntryExit): void {
    this.formError.set(null);
    this.exitForm.reset({ exitTime: this.now() });
    this.exitModal.set(entry);
  }

  saveExit(): void {
    const entry = this.exitModal();
    if (!entry) {
      return;
    }
    if (this.exitForm.invalid) {
      this.formError.set('Renseignez l’heure de sortie.');
      return;
    }
    const value = this.exitForm.getRawValue();
    if (new Date(value.exitTime).getTime() <= new Date(entry.entryTime).getTime()) {
      this.formError.set('L’heure de sortie doit être après l’heure d’entrée.');
      return;
    }
    this.formError.set(null);
    this.saving.set(true);
    this.api.createExit({ entryId: entry.id, exitTime: value.exitTime }).subscribe({
      next: (result) => {
        this.saving.set(false);
        this.pulse(entry.id);
        this.toast.success(`Sortie enregistrée. Montant : ${result.amount.toFixed(2)} Ar`);
        this.exitModal.set(null);
        this.load(this.page()?.page ?? 0);
        this.loadSpaces();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error));
        this.toast.error(apiError(error));
      },
    });
  }

  pay(entry: EntryExit): void {
    this.api.confirmPayment(entry.id).subscribe({
      next: () => {
        this.pulse(entry.id);
        this.toast.success('Paiement confirmé.');
        this.load(this.page()?.page ?? 0);
      },
      error: (error) => this.toast.error(apiError(error)),
    });
  }

  private now(): string {
    const date = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}
