import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { CURRENCY_CODES } from '../../models/app-settings';

export const supportedCurrencyValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value: unknown = control.value;

  // Let Validators.required handle empty values.
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return typeof value === 'string' && CURRENCY_CODES.some((currency) => currency === value)
    ? null
    : { unsupportedCurrency: true };
};
