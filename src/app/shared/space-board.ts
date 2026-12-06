import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Space, label } from '../core/models';
import { AppIcon } from './icon';

@Component({
  selector: 'app-space-board',
  standalone: true,
  imports: [AppIcon],
  template: `
    <section class="parking-plan" [class.plan-selectable]="selectable">
      <header class="plan-head">
        <div class="plan-heading">
          <span class="eyebrow">PLAN OPÉRATIONNEL</span>
          <h2>Vue des travées</h2>
          <p>{{ selectable ? 'Sélectionnez une place libre pour l’affecter.' : 'Occupation en direct, zone par zone.' }}</p>
        </div>
        <div class="plan-dial" [style.--occupancy]="occupancyRate() + '%'" aria-hidden="true">
          <div><strong>{{ occupancyRate() }}<small>%</small></strong><span>occupation</span></div>
        </div>
      </header>

      <div class="plan-legend" aria-label="Légende des statuts">
        <span><i class="legend-mark LIBRE"></i>Libre <b>{{ count('LIBRE') }}</b></span>
        <span><i class="legend-mark RESERVEE"></i>Réservée <b>{{ count('RESERVEE') }}</b></span>
        <span><i class="legend-mark OCCUPEE"></i>Occupée <b>{{ count('OCCUPEE') }}</b></span>
        <span><i class="legend-mark HORS_SERVICE"></i>Hors service <b>{{ count('HORS_SERVICE') }}</b></span>
      </div>

      <div class="plan-zones">
        @for (zone of zones(); track zone.name) {
          <article class="plan-zone">
            <header class="zone-head">
              <div class="zone-name">
                <span>ZONE</span>
                <strong>{{ zone.name }}</strong>
                <small>{{ zone.spaces.length }} emplacements</small>
              </div>
              <div class="zone-bars" aria-hidden="true">
                @for (status of statuses; track status) {
                  <i [class]="'zone-bar ' + status" [style.flex]="zoneCount(zone.spaces, status)"></i>
                }
              </div>
              <div class="zone-counts">
                <span><b>{{ zoneCount(zone.spaces, 'LIBRE') }}</b> libres</span>
                <span><b>{{ zoneCount(zone.spaces, 'OCCUPEE') }}</b> occupées</span>
              </div>
            </header>

            <div class="plan-aisle">
              <span class="aisle-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
              <div class="plan-slots" role="list">
                @for (space of zone.spaces; track space.id) {
                  <button
                    type="button"
                    role="listitem"
                    class="plan-slot"
                    [class]="'plan-slot ' + space.status"
                    [class.selected]="selectedId === space.id"
                    [class.status-updated]="changedId === space.id"
                    [class.priority-slot]="space.priority"
                    [class.not-selectable]="selectable && space.status !== 'LIBRE'"
                    [attr.aria-pressed]="selectedId === space.id"
                    [attr.aria-disabled]="selectable && space.status !== 'LIBRE'"
                    [attr.aria-label]="'Place ' + space.number + ', ' + label(space.type) + ', ' + label(space.status) + (space.priority ? ', prioritaire' : '')"
                    (click)="select(space)"
                  >
                    <span class="slot-top">
                      <span class="slot-number">{{ space.number }}</span>
                      @if (space.priority) { <app-icon name="warning" [size]="12" /> }
                    </span>
                    <span class="slot-body">
                      @if (space.status === 'OCCUPEE') {
                        <svg class="slot-car" viewBox="0 0 34 58" aria-hidden="true">
                          <path d="M8 11 10 5h14l2 6 3 8v27l-3 7H8l-3-7V19Z" fill="currentColor" opacity=".9" />
                          <path d="m10 13 2-5h10l2 5-3 2H13Z" fill="#fff" opacity=".55" />
                          <rect x="9" y="24" width="16" height="13" rx="2" fill="#fff" opacity=".3" />
                          <rect x="7" y="41" width="20" height="2" rx="1" fill="#fff" opacity=".4" />
                        </svg>
                      } @else if (space.status === 'RESERVEE') {
                        <span class="slot-glyph"><app-icon name="calendar" [size]="18" /></span>
                      } @else if (space.status === 'HORS_SERVICE') {
                        <span class="slot-glyph"><app-icon name="warning" [size]="17" /></span>
                      } @else if (space.type === 'PMR') {
                        <span class="slot-glyph pmr">PMR</span>
                      } @else if (space.type === 'VIP') {
                        <span class="slot-glyph">VIP</span>
                      } @else {
                        <span class="slot-glyph"><app-icon name="parking" [size]="17" /></span>
                      }
                    </span>
                    <span class="slot-bottom">
                      <span>{{ label(space.type) }}</span>
                      <span class="slot-status">{{ label(space.status) }}</span>
                    </span>
                  </button>
                }
              </div>
              <span class="aisle-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </div>
          </article>
        } @empty {
          <div class="plan-empty">
            <app-icon name="parking" [size]="26" />
            <strong>Aucune place disponible</strong>
            <span>Le plan apparaîtra dès que des emplacements seront configurés.</span>
          </div>
        }
      </div>

      @if (!selectable && selectedSpace(); as focused) {
        <footer class="plan-selection" aria-live="polite">
          <span class="selection-code">{{ focused.number }}</span>
          <div>
            <strong>Place {{ focused.number }} · Zone {{ focused.zone }}</strong>
            <span>{{ label(focused.type) }} · {{ label(focused.status) }}{{ focused.priority ? ' · prioritaire' : '' }}</span>
          </div>
          <span [class]="'status-chip ' + focused.status.toLowerCase()">{{ label(focused.status) }}</span>
        </footer>
      }

      <footer class="plan-footer">
        <strong>{{ spaces.length }} emplacements cartographiés</strong>
        <span>{{ zones().length }} zone(s)</span>
        <span>Mise à jour depuis l’API</span>
      </footer>
    </section>
  `,
})
export class SpaceBoard {
  @Input() spaces: Space[] = [];
  @Input() selectedId: number | null = null;
  @Input() changedId: number | null = null;
  @Input() selectable = false;
  @Output() spaceSelected = new EventEmitter<Space>();
  readonly label = label;
  readonly statuses: Space['status'][] = ['LIBRE', 'RESERVEE', 'OCCUPEE', 'HORS_SERVICE'];

  zones() {
    const grouped = new Map<string, Space[]>();
    for (const space of this.spaces) {
      const spaces = grouped.get(space.zone) ?? [];
      spaces.push(space);
      grouped.set(space.zone, spaces);
    }
    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, spaces]) => ({
      name,
      spaces: spaces.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })),
    }));
  }

  selectedSpace(): Space | null {
    return this.spaces.find((space) => space.id === this.selectedId) ?? null;
  }

  count(status: Space['status']): number { return this.spaces.filter((space) => space.status === status).length; }
  zoneCount(spaces: Space[], status: Space['status']): number { return spaces.filter((space) => space.status === status).length; }
  occupancyRate(): number { return this.spaces.length ? Math.round((this.count('OCCUPEE') / this.spaces.length) * 100) : 0; }
  select(space: Space): void { if (!this.selectable || space.status === 'LIBRE') this.spaceSelected.emit(space); }
}
