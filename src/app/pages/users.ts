import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AppUser,
  PageResponse,
  USER_ROLES,
  USER_TYPES,
  UserRole,
  UserType,
  label,
} from '../core/models';
import { ParkingApi } from '../core/parking-api.service';
import { ToastService } from '../core/toast.service';
import { apiError } from '../core/api-error';
import { Pager } from '../shared/pager';
import { AppIcon } from '../shared/icon';
import { Modal } from '../shared/modal';
import { ConfirmDialog } from '../shared/confirm-dialog';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, Pager, AppIcon, Modal, ConfirmDialog],
  template: `
    <div class="page-head">
      <div>
        <span class="eyebrow">RÉFÉRENTIEL · COMPTES</span>
        <h1>Utilisateurs</h1>
        <p>Administrez les comptes, les rôles et les types d’usagers du parking.</p>
        <div class="head-meta">
          <span class="meta-chip"><strong>{{ page()?.totalElements ?? 0 }}</strong> comptes</span>
          <span class="meta-chip">Rôles et accès</span>
        </div>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" (click)="openCreate()"><app-icon name="plus" [size]="15" /> Nouvel utilisateur</button>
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
          <span class="eyebrow">ANNUAIRE</span>
          <h2>Comptes utilisateurs</h2>
          <p>Recherchez un compte ou filtrez par rôle.</p>
        </div>
        <span class="badge neutral">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
      </header>

      <div class="data-toolbar">
        <div class="toolbar-search">
          <app-icon name="search" [size]="16" />
          <input aria-label="Rechercher un utilisateur" placeholder="Nom, prénom, email…" [(ngModel)]="filters.search" (keyup.enter)="load(0)" />
        </div>
        <div class="toolbar-filters">
          <div class="field">
            <label for="user-role">Rôle</label>
            <select id="user-role" [(ngModel)]="filters.role" (change)="load(0)">
              <option value="">Tous</option>
              @for (role of roles; track role) { <option [value]="role">{{ label(role) }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="user-sort">Trier par</label>
            <select id="user-sort" [(ngModel)]="filters.sortBy" (change)="load(0)">
              <option value="lastName">Nom</option>
              <option value="firstName">Prénom</option>
              <option value="email">Email</option>
              <option value="role">Rôle</option>
            </select>
          </div>
          <button type="button" class="btn ghost" (click)="toggleDir()"><app-icon name="sort" [size]="14" /> {{ filters.sortDir === 'asc' ? 'Asc' : 'Desc' }}</button>
          <button type="button" class="btn ghost" (click)="reset()">Réinitialiser</button>
        </div>
      </div>

      @if (filters.search || filters.role) {
        <div class="filter-summary">
          <span>Filtres actifs</span>
          @if (filters.search) { <span class="filter-chip">Recherche · {{ filters.search }}</span> }
          @if (filters.role) { <span class="filter-chip">Rôle · {{ label(filters.role) }}</span> }
          <span class="result-count">{{ page()?.totalElements ?? 0 }} résultat(s)</span>
        </div>
      }

      @if (page(); as result) {
        @if (result.content.length === 0) {
          <div class="empty-state">
            <span class="state-icon"><app-icon name="users" [size]="20" /></span>
            <strong>Aucun utilisateur</strong>
            <span>Aucun compte ne correspond à ces filtres.</span>
            <button type="button" class="btn ghost sm" (click)="reset()">Effacer les filtres</button>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Nom</th><th>Email</th><th>Téléphone</th><th>Type</th><th>Rôle</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (user of result.content; track user.id) {
                  <tr>
                    <td data-label="Nom"><div class="cell-main"><strong>{{ user.firstName }} {{ user.lastName }}</strong><small>Compte #{{ user.id }}</small></div></td>
                    <td data-label="Email">{{ user.email }}</td>
                    <td data-label="Téléphone">{{ user.phone }}</td>
                    <td data-label="Type"><span class="badge neutral">{{ label(user.userType) }}</span></td>
                    <td data-label="Rôle"><span class="badge info">{{ label(user.role) }}</span></td>
                    <td data-label="Statut"><span class="badge" [class]="'badge ' + (user.active ? 'success' : 'danger')">{{ user.active ? 'Actif' : 'Inactif' }}</span></td>
                    <td data-label="Actions">
                      <div class="table-actions">
                        <button type="button" class="btn ghost sm" (click)="openEdit(user)">Modifier</button>
                        <button type="button" class="btn ghost sm" (click)="toggle(user)">{{ user.active ? 'Désactiver' : 'Activer' }}</button>
                        <button type="button" class="btn danger sm" (click)="remove(user)">Supprimer</button>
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
        <div class="table-skeleton" aria-label="Chargement des utilisateurs"><span></span><span></span><span></span><span></span></div>
      } @else {
        <div class="empty-state"><span class="state-icon"><app-icon name="warning" [size]="20" /></span><strong>Chargement impossible</strong><span>Vérifiez la connexion au service puis réessayez.</span></div>
      }
    </section>

    <app-modal
      [open]="modalOpen()"
      [title]="editing() ? 'Modifier le compte' : 'Nouvel utilisateur'"
      eyebrow="ADMINISTRATION DES ACCÈS"
      [subtitle]="editing() ? 'Ajustez les informations et les droits du compte.' : 'Créez un compte et définissez son rôle.'"
      size="wide"
      [closable]="!saving()"
      (closed)="close()"
    >
      <form [formGroup]="form" (ngSubmit)="save()">
        @if (formError()) { <div class="auth-error" role="alert"><app-icon name="warning" [size]="16" /><span>{{ formError() }}</span></div> }

        <div class="form-section">
          <div class="form-section-title">Identité</div>
          <div class="form-grid">
            <div class="field">
              <label for="user-first">Prénom <span class="required">*</span></label>
              <input id="user-first" formControlName="firstName" autofocus [attr.aria-invalid]="form.controls.firstName.invalid && form.controls.firstName.touched ? 'true' : null" />
              @if (form.controls.firstName.invalid && form.controls.firstName.touched) { <span class="field-message">Le prénom est obligatoire.</span> }
            </div>
            <div class="field">
              <label for="user-last">Nom <span class="required">*</span></label>
              <input id="user-last" formControlName="lastName" [attr.aria-invalid]="form.controls.lastName.invalid && form.controls.lastName.touched ? 'true' : null" />
              @if (form.controls.lastName.invalid && form.controls.lastName.touched) { <span class="field-message">Le nom est obligatoire.</span> }
            </div>
            @if (!editing()) {
              <div class="field">
                <label for="user-email">Email <span class="required">*</span></label>
                <input id="user-email" type="email" formControlName="email" [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched ? 'true' : null" />
                @if (form.controls.email.invalid && form.controls.email.touched) { <span class="field-message">Saisissez un email valide.</span> }
              </div>
            }
            <div class="field">
              <label for="user-phone">Téléphone <span class="required">*</span></label>
              <input id="user-phone" formControlName="phone" [attr.aria-invalid]="form.controls.phone.invalid && form.controls.phone.touched ? 'true' : null" />
              @if (form.controls.phone.invalid && form.controls.phone.touched) { <span class="field-message">Le téléphone est obligatoire.</span> }
            </div>
            <div class="field">
              <label for="user-type">Type d’utilisateur</label>
              <select id="user-type" formControlName="userType">
                @for (type of userTypes; track type) { <option [value]="type">{{ label(type) }}</option> }
              </select>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Accès et sécurité</div>
          <div class="form-grid">
            <div class="field">
              <label for="user-role-form">Rôle</label>
              <select id="user-role-form" formControlName="role">
                @for (role of roles; track role) { <option [value]="role">{{ label(role) }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="user-password">{{ editing() ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe' }} @if (!editing()) { <span class="required">*</span> }</label>
              <input id="user-password" type="password" formControlName="password" [attr.aria-invalid]="form.controls.password.invalid && form.controls.password.touched ? 'true' : null" />
              @if (form.controls.password.invalid && form.controls.password.touched) { <span class="field-message">Le mot de passe doit contenir au moins 6 caractères.</span> }
              @if (editing()) { <span class="field-hint">Laisser vide pour conserver le mot de passe actuel.</span> }
            </div>
            @if (editing()) {
              <div class="field span-2">
                <label class="row small"><input type="checkbox" formControlName="active" /> Compte actif</label>
                <span class="field-hint">Un compte inactif ne peut plus se connecter au poste.</span>
              </div>
            }
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn ghost" [disabled]="saving()" (click)="close()">Annuler</button>
          <button type="submit" class="btn" [disabled]="form.invalid || saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer le compte' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class UsersPage implements OnInit {
  private readonly api = inject(ParkingApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly roles = USER_ROLES;
  readonly userTypes = USER_TYPES;
  readonly label = label;

  readonly page = signal<PageResponse<AppUser> | null>(null);
  readonly modalOpen = signal(false);
  readonly editing = signal<AppUser | null>(null);
  readonly saving = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly confirmBusy = signal(false);
  readonly confirmTitle = signal('Supprimer l’utilisateur');
  readonly confirmMessage = signal('Cette suppression est irréversible.');
  private pendingConfirmation: (() => void) | null = null;

  filters = {
    search: '',
    role: '' as UserRole | '',
    sortBy: 'lastName',
    sortDir: 'asc',
  };

  readonly form = this.fb.group({
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    password: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(6)]),
    firstName: this.fb.nonNullable.control('', [Validators.required]),
    lastName: this.fb.nonNullable.control('', [Validators.required]),
    phone: this.fb.nonNullable.control('', [Validators.required]),
    userType: this.fb.nonNullable.control('VISITEUR' as UserType, [Validators.required]),
    role: this.fb.nonNullable.control('USER' as UserRole, [Validators.required]),
    active: this.fb.nonNullable.control(true),
  });

  ngOnInit(): void {
    this.load(0);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .users({
        search: this.filters.search,
        role: this.filters.role,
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
    this.filters = { search: '', role: '', sortBy: 'lastName', sortDir: 'asc' };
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
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      phone: '',
      userType: 'VISITEUR',
      role: 'USER',
      active: true,
    });
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.controls.password.updateValueAndValidity();
    this.modalOpen.set(true);
  }

  openEdit(user: AppUser): void {
    this.editing.set(user);
    this.formError.set(null);
    this.form.reset({
      email: user.email,
      password: '',
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      userType: user.userType,
      role: user.role,
      active: user.active,
    });
    this.form.controls.password.clearValidators();
    this.form.controls.password.updateValueAndValidity();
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
        .updateUser(current.id, {
          firstName: value.firstName,
          lastName: value.lastName,
          phone: value.phone,
          userType: value.userType,
          role: value.role,
          active: value.active,
          password: value.password || null,
        })
        .subscribe({
          next: () => this.saved('Utilisateur mis à jour.'),
          error: (error) => this.failed(error),
        });
      return;
    }

    this.api
      .createUser({
        email: value.email,
        password: value.password,
        firstName: value.firstName,
        lastName: value.lastName,
        phone: value.phone,
        userType: value.userType,
        role: value.role,
      })
      .subscribe({
        next: () => this.saved('Utilisateur créé.'),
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

  toggle(user: AppUser): void {
    this.api.toggleUser(user.id, !user.active).subscribe({
      next: () => {
        this.toast.success('Statut du compte modifié.');
        this.load(this.page()?.page ?? 0);
      },
      error: (error) => this.toast.error(apiError(error)),
    });
  }

  remove(user: AppUser): void {
    this.confirmTitle.set('Supprimer l’utilisateur');
    this.confirmMessage.set(`Le compte de ${user.firstName} ${user.lastName} sera supprimé définitivement.`);
    this.pendingConfirmation = () =>
      this.api.deleteUser(user.id).subscribe({
        next: () => {
          this.completeConfirmation();
          this.toast.success('Utilisateur supprimé.');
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
