import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard/dashboard';
import { Expenses } from './pages/expenses/expenses';
import { Settings } from './pages/settings/settings';
import { NotFound } from './pages/not-found/not-found';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard, pathMatch: 'full' },
  { path: 'expenses', component: Expenses, pathMatch: 'full' },
  { path: 'settings', component: Settings },
  { path: '404', component: NotFound },
  { path: '**', redirectTo: '/404', pathMatch: 'full' },
];
