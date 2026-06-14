import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';

export interface BackendError {
  type: string;
  message: string;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Si el backend devuelve 401 y no es un request de auth, cerrar sesión
      if (error.status === 401 && !req.url.includes('/auth/')) {
        authService.logout();
      }

      const backendError: BackendError | null =
        error.error && typeof error.error === 'object' && 'message' in error.error
          ? (error.error as BackendError)
          : null;

      const enriched = new HttpErrorResponse({
        error: backendError ?? error.error,
        headers: error.headers,
        status: error.status,
        statusText: backendError?.message ?? error.statusText,
        url: error.url ?? undefined,
      });

      return throwError(() => enriched);
    })
  );
};
