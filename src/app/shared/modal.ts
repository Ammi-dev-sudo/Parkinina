import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { AppIcon } from './icon';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [AppIcon],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="backdropClose()">
        <section
          #panel
          class="modal-panel"
          [class.modal-wide]="size === 'wide'"
          [class.modal-xl]="size === 'xl'"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          (click)="$event.stopPropagation()"
          (keydown)="trapFocus($event)"
          tabindex="-1"
        >
          <header class="modal-head">
            <div>
              @if (eyebrow) { <span class="eyebrow">{{ eyebrow }}</span> }
              <h2 [id]="titleId">{{ title }}</h2>
              @if (subtitle) { <p>{{ subtitle }}</p> }
            </div>
            <button type="button" class="icon-btn modal-close" aria-label="Fermer" (click)="requestClose()">
              <app-icon name="close" [size]="18" />
            </button>
          </header>
          <div class="modal-body"><ng-content /></div>
        </section>
      </div>
    }
  `,
})
export class Modal implements OnChanges, OnDestroy {
  private readonly document = inject(DOCUMENT);
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() eyebrow = '';
  @Input() size: 'default' | 'wide' | 'xl' = 'default';
  @Input() closable = true;
  @Output() closed = new EventEmitter<void>();
  @ViewChild('panel') panel?: ElementRef<HTMLElement>;
  readonly titleId = `modal-title-${Math.random().toString(36).slice(2, 8)}`;
  private previousFocus: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue === true) {
      this.previousFocus = this.document.activeElement as HTMLElement | null;
      this.document.body.classList.add('modal-open');
      setTimeout(() => {
        const root = this.panel?.nativeElement;
        const target =
          root?.querySelector<HTMLElement>('[autofocus]') ??
          root?.querySelector<HTMLElement>('input:not([type="hidden"]), select, textarea') ??
          root?.querySelector<HTMLElement>('button');
        (target ?? root)?.focus();
      });
    }
    if (changes['open']?.currentValue === false) {
      this.release();
    }
  }

  ngOnDestroy(): void {
    this.release();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) this.requestClose();
  }

  requestClose(): void {
    if (!this.closable) return;
    this.closed.emit();
  }

  backdropClose(): void {
    this.requestClose();
  }

  trapFocus(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const root = this.panel?.nativeElement;
    if (!root) return;
    const focusable = [...root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => element.offsetParent !== null);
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

  private release(): void {
    this.document.body.classList.remove('modal-open');
    if (this.previousFocus && this.document.contains(this.previousFocus)) {
      this.previousFocus.focus();
    }
    this.previousFocus = null;
  }
}
