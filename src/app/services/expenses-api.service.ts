import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment.development';
import { Expense } from '../models/expense';

@Injectable({
  providedIn: 'root',
})
export class ExpensesApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.backendUrl}/api/expenses`;

  getAll() {
    return this.http.get<Expense[]>(this.apiUrl);
  }

  getOne(id: number) {
    return this.http.get<Expense>(`${this.apiUrl}/${id}`);
  }
}
