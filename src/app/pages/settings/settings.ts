import { Component, OnInit, inject, signal } from '@angular/core';
import { AppSettingsApiService } from '../../services/app-settings-api.service';
import { AppSettings, CurrencyCode, CURRENCY_CODES } from '../../models/app-settings';
import { HttpErrorResponse } from '@angular/common/http';
import { NgToastService } from 'ng-angular-popup';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { supportedCurrencyValidator } from '../../helpers/validators/currency.validator';
import { ThemeService } from '../../services/theme.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-settings',
  styleUrl: './settings.css',
  templateUrl: './settings.html',
})
export class Settings implements OnInit {
  // Dependencies
  private readonly appSettingsApi = inject(AppSettingsApiService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly toast = inject(NgToastService);
  readonly themeService = inject(ThemeService);
  readonly currencyCodes = CURRENCY_CODES;

  // Variables
  appSettings = signal<AppSettings | null>(null);
  loading = signal(true);
  error = signal('');
  submitError = signal('');

  // Initialized
  ngOnInit() {
    this.appSettingsApi.getSettings().subscribe({
      next: (appSettings) => {
        this.appSettings.set(appSettings);
        this.editAppSettings(appSettings);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load settingss. Check that the .NET API is running');
        this.loading.set(false);
      },
    });
  }

  // Form to display values and edit
  appSettingsForm = this.formBuilder.group({
    monthlyBudget: this.formBuilder.nonNullable.control(0, [Validators.min(0)]),
    currency: this.formBuilder.nonNullable.control<CurrencyCode>('VND', [
      Validators.required,
      supportedCurrencyValidator,
    ]),
  });

  editAppSettings(appSettings: AppSettings): void {
    this.appSettingsForm.patchValue({
      monthlyBudget: appSettings.monthlyBudget,
      currency: appSettings.currency,
    });
  }

  saveSettings(): void {
    const values = this.appSettingsForm.getRawValue();
    this.submitError.set('');
    if (this.appSettingsForm.invalid) {
      this.appSettingsForm.markAllAsTouched();

      const control = this.appSettingsForm.controls;
      const messages: string[] = [];

      if (control.monthlyBudget.hasError('min')) {
        messages.push('Monthly Budget must not be negative');
      }
      if (control.currency.hasError('required')) {
        messages.push('Currency is required');
      }

      this.submitError.set(messages.join(' '));
      return;
    }

    const appSettings: AppSettings = {
      monthlyBudget: values.monthlyBudget,
      currency: values.currency,
    };

    this.appSettingsApi.updateSettings(appSettings).subscribe({
      next: () => {
        this.appSettings.set(appSettings);
        this.toast.success('App Settings updated successfully', 'Saved');
      },
      error: (httpError: HttpErrorResponse) => {
        this.showSubmitError(httpError);
      },
    });
  }

  // Helpers
  private showSubmitError(httpError: HttpErrorResponse): void {
    const errors = httpError.error?.errors;

    this.submitError.set(
      Array.isArray(errors)
        ? errors.join(' ')
        : 'Could not save this settings. Check that the API is running and try again.',
    );
  }
}
