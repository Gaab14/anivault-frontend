import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login'),
    canActivate: [guestGuard],
  },
  {
    path: '',
    loadComponent: () => import('./shared/components/layout/layout'),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/vault/vault'),
      },
      {
        path: 'search',
        loadComponent: () => import('./features/search/search'),
      },
      {
        path: 'vault/:id',
        loadComponent: () => import('./features/detail/detail'),
      },
      {
        path: 'stats',
        loadComponent: () => import('./features/stats/stats'),
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
];
