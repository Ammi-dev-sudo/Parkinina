import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @switch (name) {
        @case ('dashboard') {
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        }
        @case ('parking') {
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
        }
        @case ('reservations') {
          <rect x="3" y="5" width="18" height="16" rx="2.5" />
          <path d="M8 3v4M16 3v4M3 10h18M8 14h3M8 17h6" />
        }
        @case ('subscription') {
          <path d="M20 8.5V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
          <path d="M3 10h18M8 15h3" />
          <circle cx="18" cy="17" r="3.5" />
          <path d="m16.8 17 1 1 1.6-2" />
        }
        @case ('entry') {
          <path d="M4 21V5a2 2 0 0 1 2-2h7v18" />
          <path d="M3 21h18M13 12h8M18 9l3 3-3 3" />
        }
        @case ('vehicle') {
          <path d="m5 16-1 3M19 16l1 3M4 16h16a2 2 0 0 0 2-2v-3l-2-5H4l-2 5v3a2 2 0 0 0 2 2Z" />
          <circle cx="7" cy="16" r="2" />
          <circle cx="17" cy="16" r="2" />
          <path d="M5 11h14" />
        }
        @case ('tariff') {
          <circle cx="12" cy="12" r="9" />
          <path d="M15 8.5c-.8-.6-1.8-1-3-1-1.7 0-3 .9-3 2.2 0 3.2 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.2 0-2.2-.4-3-1M12 6v12" />
        }
        @case ('users') {
          <path d="M16 20v-1.8a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20" />
          <circle cx="9" cy="7" r="3.5" />
          <path d="M17 4.5a3.5 3.5 0 0 1 0 6.6M22 20v-1.5a4 4 0 0 0-3-3.8" />
        }
        @case ('user') {
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        }
        @case ('logout') {
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        }
        @case ('menu') {
          <path d="M4 6h16M4 12h16M4 18h16" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        }
        @case ('bell') {
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        }
        @case ('close') {
          <path d="m6 6 12 12M18 6 6 18" />
        }
        @case ('chevron') {
          <path d="m9 18 6-6-6-6" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('cart') {
          <circle cx="9" cy="20" r="1.5" />
          <circle cx="18" cy="20" r="1.5" />
          <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6" />
        }
        @case ('orders') {
          <path d="M6 2h9l4 4v16H6z" />
          <path d="M15 2v5h4M9 12h6M9 16h6" />
        }
        @case ('products') {
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 8 9 5 9-5M3 8v8l9 5 9-5V8M12 13v8" />
        }
        @case ('deliverer') {
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="18" r="3" />
          <path d="M6 18h4l3-7h4l2 7M9 8h5M14 4h3l1 4" />
        }
        @case ('clients') {
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 21a6.5 6.5 0 0 1 13 0M17 4.5a3.5 3.5 0 0 1 0 7M22 21a5 5 0 0 0-3.5-4.8" />
        }
        @case ('incidents') {
          <path d="M12 3 2.8 20h18.4L12 3Z" />
          <path d="M12 9v4M12 17h.01" />
        }
        @case ('tracking') {
          <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        }
        @case ('statistics') {
          <path d="M3 3v18h18M7 16v-5M12 16V8M17 16v-3" />
        }
        @case ('settings') {
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
        }
        @case ('filter') {
          <path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z" />
        }
        @case ('sort') {
          <path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3" />
        }
        @case ('arrow-left') {
          <path d="M19 12H5M10 7l-5 5 5 5" />
        }
        @case ('refresh') {
          <path d="M20 6v5h-5M4 18v-5h5" />
          <path d="M18.5 15a7 7 0 0 1-12.3 2M5.5 9a7 7 0 0 1 12.3-2" />
        }
        @case ('check') {
          <path d="m5 12 4 4L19 6" />
        }
        @case ('arrow-right') {
          <path d="M5 12h14M14 7l5 5-5 5" />
        }
        @case ('home') {
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" />
        }
        @case ('lock') {
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        }
        @case ('mail') {
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        }
        @case ('phone') {
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.6 2Z" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="2.5" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        }
        @case ('money') {
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M6 12h.01M18 12h.01" />
        }
        @case ('box') {
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 8 9 5 9-5M3 8v8l9 5 9-5V8M12 13v8" />
        }
        @case ('warning') {
          <path d="M12 3 2.8 20h18.4L12 3Z" />
          <path d="M12 9v4M12 17h.01" />
        }
        @default {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4M12 16h.01" />
        }
      }
    </svg>
  `,
})
export class AppIcon {
  @Input() name = 'box';
  @Input() size = 20;
}
