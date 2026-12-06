import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pager',
  standalone: true,
  template: `
    <div class="pager">
      <span class="pager-info">
        {{ totalElements }} élément(s) — page {{ page + 1 }} / {{ totalPages || 1 }}
      </span>
      <div class="pager-actions">
        <button type="button" class="btn ghost sm" [disabled]="page <= 0" (click)="go(page - 1)">
          Précédent
        </button>
        <button
          type="button"
          class="btn ghost sm"
          [disabled]="page + 1 >= totalPages"
          (click)="go(page + 1)"
        >
          Suivant
        </button>
      </div>
    </div>
  `,
})
export class Pager {
  @Input() page = 0;
  @Input() totalPages = 0;
  @Input() totalElements = 0;
  @Output() pageChange = new EventEmitter<number>();

  go(page: number): void {
    if (page >= 0 && page < Math.max(this.totalPages, 1)) {
      this.pageChange.emit(page);
    }
  }
}
