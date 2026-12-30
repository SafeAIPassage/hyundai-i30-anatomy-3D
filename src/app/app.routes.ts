import { Routes } from '@angular/router';

import type { PageId } from './app-texts';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'car' satisfies PageId,
    loadComponent: () => import('./pages/car-page/car-page').then((m) => m.CarPage),
  },
  {
    path: 'engine',
    title: 'engine' satisfies PageId,
    loadComponent: () => import('./pages/engine-page/engine-page').then((m) => m.EnginePage),
  },
  {
    path: 'gearbox',
    title: 'gearbox' satisfies PageId,
    loadComponent: () => import('./pages/gearbox-page/gearbox-page').then((m) => m.GearboxPage),
  },
  { path: '**', redirectTo: '' },
];
