import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal<{ text: string; kind: ToastKind } | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  success(text: string): void {
    this.show(text, 'success');
  }

  error(text: string): void {
    this.show(text, 'error');
  }

  info(text: string): void {
    this.show(text, 'info');
  }

  dismiss(): void {
    this.message.set(null);
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }

  private show(text: string, kind: ToastKind): void {
    this.message.set({ text, kind });
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.message.set(null), 4500);
  }
}
