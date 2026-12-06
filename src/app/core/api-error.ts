import { HttpErrorResponse } from '@angular/common/http';

export function apiError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { error?: string; message?: string } | null;
    if (body?.error) {
      return body.error;
    }
    if (body?.message) {
      return body.message;
    }
    if (error.status === 0) {
      return 'Backend injoignable. Vérifiez que le serveur Spring est démarré.';
    }
    return `Erreur ${error.status} : ${error.statusText || 'requête refusée'}`;
  }
  return 'Une erreur est survenue.';
}
