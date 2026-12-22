import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment.development';
import { AppSettings } from '../models/app-settings';

@Injectable({
  providedIn: 'root',
})
export class AppSettingsApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.backendUrl}/api/appSettings`;

  getSettings() {
    return this.http.get<AppSettings>(this.apiUrl);
  }

  updateSettings(appSettings: AppSettings) {
    return this.http.put<void>(this.apiUrl, appSettings)
  }
}
