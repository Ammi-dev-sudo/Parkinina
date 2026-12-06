import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import {
  PageResponse,
  SPACE_STATUSES,
  SPACE_TYPES,
  Space,
  SpaceStatus,
  SpaceType,
  label,
  statusClass,
} from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { ToastService } from '../core/toast.service';
import { apiError } from '../core/api-error';
import { Pager } from '../shared/pager';
import { SpaceBoard } from '../shared/space-board';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { AppIcon } from '../shared/icon';
import { Modal } from '../shared/modal';

@Component({
  selector: 'app-spaces',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, Pager, SpaceBoard, ConfirmDialog, AppIcon, Modal],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">EXPLOITATION · PLAN DE MASSE</span>
        <h1>Plan des places</h1>
        <p>Supervisez chaque emplacement, sa zone, son type et son statut opérationnel.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ mapSpaces().length }}</strong> places cartographiées</span>
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> résultats filtrés</span>
        </div>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" (click)="openCreate()"><app-icon name="plus" [size]="15" /> Nouvelle place</button>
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

    <app-space-board [spaces]="mapSpaces()" [selectedId]="focusedId()" [changedId]="changedSpaceId()" (spaceSelected)="focusSpace($event)" />

    <section class="data-panel panel">
      <header class="data-panel-head">
        <div>
          <span class="eyebrow">REGISTRE DES EMPLACEMENTS</span>
          <h2>Inventaire des places</h2>
          <p>Le plan et le registre partagent les mêmes règles de filtrage.</p>
        </div>
        <div class="page-actions">
          <span class="badge neutral">{{ page()?.totalElements ?? 0 }} place(s)</span>
        </div>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-search">
          <app-icon name="search" [size]="16" />
          <input aria-label="Rechercher une place" placeholder="Numéro, zone…" [(ngModel)]="filters.search" (keyup.enter)="load(0)" />
        </div>
        <div class="toolbar-filters">
          <div class="field">
            <label for="space-zone">Zone</label>
            <input id="space-zone" placeholder="A, B…" [(ngModel)]="filters.zone" (change)="load(0)" />
          </div>
          <div class="field">
            <label for="space-type">Type</label>
            <select id="space-type" [(ngModel)]="filters.type" (change)="load(0)">
              <option value="">Tous</option>
              @for (type of types; track type) { <option [value]="type">{{ label(type) }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="space-status">Statut</label>
            <select id="space-status" [(ngModel)]="filters.status" (change)="load(0)">
              <option value="">Tous</option>
              @for (status of statuses; track status) { <option [value]="status">{{ label(status) }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="space-sort">Trier par</label>
            <select id="space-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="number">Numéro</option>
              <option value="zone">Zone</option>
              <option value="type">Type</option>
              <option value="status">Statut</option>
            </select>
          </div>
          <button type="button" class="btn ghost" (click)="toggleDir()" [attr.aria-label]="filters.sortDir === 'asc' ? 'Trier en ordre décroissant' : 'Trier en ordre croissant'">
            <app-icon name="sort" [size]="14" /> {{ filters.sortDir === 'asc' ? 'Asc' : 'Desc' }}
          </button>
          <button type="button" class="btn ghost" (click)="reset()">Réinitialiser</button>
        </div>
      </div>

      @if (activeFilterCount() > 0) {
        <div class="filter-summary">
          <span>Filtres actifs</span>
          @if (filters.search) { <span class="filter-chip">Recherche · {{ filters.search }}</span> }
          @if (filters.zone) { <span class="filter-chip">Zone · {{ filters.zone }}</span> }
          @if (filters.type) { <span class="filter-chip">Type · {{ label(filters.type) }}</span> }
          @if (filters.status) { <span class="filter-chip">Statut · {{ label(filters.status) }}</span> }
          <span class="result-count">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
        </div>
      }

      @if (page(); as result) {
        @if (result.content.length === 0) {
          <div class="empty-state">
            <span class="state-icon"><app-icon name="parking" [size]="20" /></span>
            <strong>Aucune place trouvée</strong>
            <span>Aucun emplacement ne correspond à ces filtres.</span>
            <button type="button" class="btn ghost sm" (click)="reset()">Effacer les filtres</button>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Emplacement</th><th>Zone</th><th>Type</th><th>Priorité</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (space of result.content; track space.id) {
                  <tr [class.row-updated]="focusedId() === space.id || changedSpaceId() === space.id">
                    <td data-label="Emplacement">
                      <div class="cell-main"><strong class="cell-code">{{ space.number }}</strong><small>Place {{ space.number }}</small></div>
                    </td>
                    <td data-label="Zone">{{ space.zone }}</td>
                    <td data-label="Type"><span class="badge neutral">{{ label(space.type) }}</span></td>
                    <td data-label="Priorité">{{ space.priority ? 'Oui' : 'Non' }}</td>
                    <td data-label="Statut">
                      <select class="status-select" [ngModel]="space.status" (ngModelChange)="changeStatus(space, $event)" [ngModelOptions]="{ standalone: true }" [attr.aria-label]="'Statut de la place ' + space.number">
                        @for (status of statuses; track status) { <option [value]="status">{{ label(status) }}</option> }
                      </select>
                    </td>
                    <td data-label="Actions">
                      <div class="table-actions">
                        <button type="button" class="btn ghost sm" (click)="focusSpace(space)">Repérer</button>
                        <button type="button" class="btn ghost sm" (click)="openEdit(space)">Modifier</button>
                        <button type="button" class="btn danger sm" (click)="remove(space)">Supprimer</button>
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
        <div class="table-skeleton" aria-label="Chargement des places"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="modalOpen()"
      [title]="editing() ? 'Modifier la place' : 'Nouvelle place'"
      eyebrow="CONFIGURATION DU PARC"
      [subtitle]="editing() ? 'Ajustez les caractéristiques opérationnelles de cet emplacement.' : 'Créez un emplacement rattaché à une zone du parking.'"
      [closable]="!saving()"
      (closed)="close()"
    >
      <form [formGroup]="form" (ngSubmit)="save()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Identification</div>
          <div class="form-grid">
            <div class="field">
              <label for="space-number">Numéro <span class="required">*</span></label>
              <input id="space-number" formControlName="number" [readonly]="editing() !== null" autofocus [attr.aria-invalid]="form.controls.number.invalid && form.controls.number.touched ? 'true' : null" />
              @if (form.controls.number.invalid && form.controls.number.touched) { <span class="field-message">Le numéro est obligatoire.</span> }
            </div>
            <div class="field">
              <label for="space-zone-form">Zone <span class="required">*</span></label>
              <input id="space-zone-form" formControlName="zone" [attr.aria-invalid]="form.controls.zone.invalid && form.controls.zone.touched ? 'true' : null" />
              @if (form.controls.zone.invalid && form.controls.zone.touched) { <span class="field-message">La zone est obligatoire.</span> }
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Caractéristiques</div>
          <div class="form-grid">
            <div class="field">
              <label for="space-type-form">Type de place</label>
              <select id="space-type-form" formControlName="type">
                @for (type of types; track type) { <option [value]="type">{{ label(type) }}</option> }
              </select>
            </div>
            @if (editing()) {
              <div class="field">
                <label for="space-status-form">Statut opérationnel</label>
                <select id="space-status-form" formControlName="status">
                  @for (status of statuses; track status) { <option [value]="status">{{ label(status) }}</option> }
                </select>
              </div>
            }
            <div class="field span-2">
              <label class="row small"><input type="checkbox" formControlName="priority" /> Marquer comme place prioritaire</label>
              <span class="field-hint">Les places prioritaires sont signalées sur le plan et réservées en priorité aux usagers concernés.</span>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="close()">Annuler</button>
          <button type="submit" class="btn" [disabled]="form.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer la place' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class SpacesPage implements OnInit, OnDestroy {
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly types = SPACE_TYPES;
  readonly statuses = SPACE_STATUSES;
  readonly label = label;
  readonly statusClass = statusClass;

  readonly page = signal<PageResponse<Space> | null>(null);
  readonly mapSpaces = signal<Space[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly lookupError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly modalOpen = signal(false);
  readonly editing = signal<Space | null>(null);
  readonly confirmOpen = signal(false);
  readonly confirmBusy = signal(false);
  readonly confirmTitle = signal('Supprimer la place');
  readonly confirmMessage = signal('Cette suppression est irréversible.');
  readonly focusedId = signal<number | null>(null);
  readonly changedSpaceId = signal<number | null>(null);
  private pendingConfirmation: (() => void) | null = null;
  private changedTimer: ReturnType<typeof setTimeout> | null = null;

  filters = {
    search: '',
    zone: '',
    type: '' as SpaceType | '',
    status: '' as SpaceStatus | '',
    sortBy: 'number',
    sortDir: 'asc',
  };

  readonly form = this.fb.nonNullable.group({
    number: ['', [Validators.required]],
    zone: ['', [Validators.required]],
    type: ['STANDARD' as SpaceType, [Validators.required]],
    status: ['LIBRE' as SpaceStatus],
    priority: [false],
  });

  ngOnInit(): void {
    this.load(0);
    this.loadMap();
  }

  ngOnDestroy(): void {
    if (this.changedTimer) {
      clearTimeout(this.changedTimer);
    }
  }

  private loadMap(): void {
    this.api.allPlanSpaces().subscribe({
      next: (spaces) => this.mapSpaces.set(spaces),
      error: () =>
        this.api.allSpaces().subscribe({
          next: (result) => this.mapSpaces.set(result.content),
          error: (error) => {
            this.lookupError.set(`Plan des places indisponible : ${apiError(error)}`);
            this.toast.error(this.lookupError()!);
          },
        }),
    });
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .spaces({
        search: this.filters.search,
        zone: this.filters.zone,
        type: this.filters.type,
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

  reset(): void {
    this.filters = {
      search: '',
      zone: '',
      type: '',
      status: '',
      sortBy: 'number',
      sortDir: 'asc',
    };
    this.load(0);
  }

  toggleDir(): void {
    this.filters.sortDir = this.filters.sortDir === 'asc' ? 'desc' : 'asc';
    this.load(0);
  }

  activeFilterCount(): number {
    return [this.filters.search, this.filters.zone, this.filters.type, this.filters.status].filter(Boolean).length;
  }

  focusSpace(space: Space): void {
    this.focusedId.set(space.id);
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.form.reset({ number: '', zone: '', type: 'STANDARD', status: 'LIBRE', priority: false });
    this.modalOpen.set(true);
  }

  openEdit(space: Space): void {
    this.editing.set(space);
    this.formError.set(null);
    this.form.reset({
      number: space.number,
      zone: space.zone,
      type: space.type,
      status: space.status,
      priority: space.priority,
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
    const current = this.editing();
    this.saving.set(true);

    const request = current
      ? this.api.updateSpace(current.id, {
          zone: value.zone,
          type: value.type,
          status: value.status,
          priority: value.priority,
        })
      : this.api.createSpace({
          number: value.number,
          zone: value.zone,
          type: value.type,
          priority: value.priority,
        });

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(current ? 'Place mise à jour.' : 'Place créée.');
        this.close();
        this.load(this.page()?.page ?? 0);
        this.loadMap();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error));
        this.toast.error(apiError(error));
      },
    });
  }

  changeStatus(space: Space, status: SpaceStatus): void {
    this.api.changeSpaceStatus(space.id, status).subscribe({
      next: () => {
        this.pulseSpace(space.id);
        this.toast.success(`Statut de ${space.number} mis à jour.`);
        this.load(this.page()?.page ?? 0);
        this.loadMap();
      },
      error: (error) => {
        this.toast.error(apiError(error));
        this.load(this.page()?.page ?? 0);
        this.loadMap();
      },
    });
  }

  private pulseSpace(id: number): void {
    this.changedSpaceId.set(id);
    if (this.changedTimer) {
      clearTimeout(this.changedTimer);
    }
    this.changedTimer = setTimeout(() => this.changedSpaceId.set(null), 1100);
  }

  remove(space: Space): void {
    this.confirmTitle.set('Supprimer la place');
    this.confirmMessage.set(`La place ${space.number} sera supprimée définitivement.`);
    this.pendingConfirmation = () =>
      this.api.deleteSpace(space.id).subscribe({
        next: () => {
          this.completeConfirmation();
          this.toast.success('Place supprimée.');
          this.load(this.page()?.page ?? 0);
          this.loadMap();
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
