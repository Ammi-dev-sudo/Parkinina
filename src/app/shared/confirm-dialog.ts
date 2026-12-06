import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { AppIcon } from './icon';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [AppIcon],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="cancel()">
        <div
          class="modal-panel confirm-modal"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="'confirm-title-' + id"
          [attr.aria-describedby]="'confirm-message-' + id"
          (click)="$event.stopPropagation()"
          (keydown)="onKeydown($event)"
        >
          <div class="modal-head">
            <span class="modal-symbol" [class.danger]="danger"><app-icon [name]="danger ? 'warning' : 'check'" [size]="20" /></span>
            <div>
              <h2 [id]="'confirm-title-' + id">{{ title }}</h2>
              <p [id]="'confirm-message-' + id">{{ message }}</p>
            </div>
            <button type="button" class="icon-btn" aria-label="Fermer" (click)="cancel()">
              <app-icon name="close" [size]="18" />
            </button>
          </div>
          <div class="form-actions">
            <button type="button" class="btn ghost" [disabled]="busy" (click)="cancel()">{{ cancelLabel }}</button>
            <button #confirmButton type="button" class="btn" [class.danger]="danger" [disabled]="busy" (click)="confirm()">
              {{ busy ? 'Traitement...' : confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialog implements OnChanges, OnDestroy {
  private readonly document = inject(DOCUMENT);
  @Input() open = false;
  @Input() title = 'Confirmer l’action';
  @Input() message = 'Cette action est irréversible.';
  @Input() confirmLabel = 'Confirmer';
  @Input() cancelLabel = 'Annuler';
  @Input() danger = false;
  @Input() busy = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
  @ViewChild('confirmButton') confirmButton?: ElementRef<HTMLButtonElement>;
  readonly id = Math.random().toString(36).slice(2, 8);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.document.body.classList.add('modal-open');
      setTimeout(() => this.confirmButton?.nativeElement.focus());
    }
    if (changes['open']?.currentValue === false) {
      this.document.body.classList.remove('modal-open');
    }
  }

  ngOnDestroy(): void {
    this.document.body.classList.remove('modal-open');
  }

  @HostListener('document:keydown.escape')
  onDocumentEscape(): void {
    if (this.open) this.cancel();
  }

  confirm(): void {
    this.confirmed.emit();
  }

  cancel(): void {
    if (this.busy) {
      return;
    }
    this.cancelled.emit();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancel();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...document.querySelectorAll<HTMLElement>('.confirm-modal button:not([disabled])')];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && this.document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && this.document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
