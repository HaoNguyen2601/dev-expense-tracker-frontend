import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, ValidatorFn } from '@angular/forms';
import { BillingCycle, Expense, ExpenseCategory, ExpenseInput } from '../../models/expense';
import { ExpensesApiService } from '../../services/expenses-api.service';
import { AppSettingsApiService } from '../../services/app-settings-api.service';
import { AppSettings } from '../../models/app-settings';
import { NgToastService } from 'ng-angular-popup';
import { forkJoin } from 'rxjs';

const noWhitespaceOnly: ValidatorFn = (control) =>
  typeof control.value === 'string' && control.value.trim().length === 0
    ? { whitespace: true }
    : null;

@Component({
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule],
  selector: 'app-expenses',
  styleUrl: './expenses.css',
  templateUrl: './expenses.html',
})
export class Expenses implements OnInit {
  // Dependencies and template references
  private readonly expensesApi = inject(ExpensesApiService);
  private readonly appSettingsApi = inject(AppSettingsApiService);
  private readonly formBuilder = inject(FormBuilder);

  @ViewChild('expenseDialog')
  private expenseDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('deleteDialog')
  private deleteDialog!: ElementRef<HTMLDialogElement>;
  private readonly toast = inject(NgToastService);

  // Page and filter state
  expenses = signal<Expense[]>([]);
  appSettings = signal<AppSettings | null>(null);
  loading = signal(true);
  error = signal('');
  submitError = signal('');
  deleteError = signal('');

  searchTerm = signal('');
  selectedCategory = signal<ExpenseCategory | null>(null);
  selectedBillingCycle = signal<BillingCycle | null>(null);
  selectedActiveStatus = signal<'all' | 'active' | 'inactive'>('all');

  readonly categories = Object.values(ExpenseCategory).filter(
    (value): value is ExpenseCategory =>
      typeof value === 'number' && value !== ExpenseCategory.Unspecified,
  );

  readonly billingCycles = Object.values(BillingCycle).filter(
    (value): value is BillingCycle =>
      typeof value === 'number' && value !== BillingCycle.Unspecified,
  );

  protected readonly BillingCycle = BillingCycle;
  editingExpenseId = signal<number | null>(null);

  // Create and edit form
  expenseForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, noWhitespaceOnly]],
    provider: [''],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    category: [ExpenseCategory.Unspecified, [Validators.required, Validators.min(1)]],
    billingCycle: [BillingCycle.Unspecified, [Validators.required, Validators.min(1)]],
    nextBillingDate: [''],
    purchaseDate: [''],
    notes: [''],
    active: [true],
  });

  expenseToDelete = signal<Expense | null>(null);

  // Load expenses when the page opens
  ngOnInit(): void {
    forkJoin({
      expenses: this.expensesApi.getAll(),
      settings: this.appSettingsApi.getSettings(),
    }).subscribe({
      next: ({ expenses, settings }) => {
        this.expenses.set(expenses);
        this.appSettings.set(settings);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load expenses and settings. Check that the .NET API is running.');
        this.loading.set(false);
      },
    });
  }

  // Labels shown for enum values
  categoryLabel(category: ExpenseCategory): string {
    switch (category) {
      case ExpenseCategory.AiTools:
        return 'AI Tools';
      case ExpenseCategory.CloudHosting:
        return 'Cloud & Hosting';
      case ExpenseCategory.DeveloperTools:
        return 'Developer Tools';
      case ExpenseCategory.Learning:
        return 'Learning';
      case ExpenseCategory.Hardware:
        return 'Hardware';
      case ExpenseCategory.Other:
        return 'Other';
      default:
        return 'Unknown';
    }
  }

  billingCycleLabel(cycle: BillingCycle): string {
    switch (cycle) {
      case BillingCycle.Monthly:
        return 'Monthly';
      case BillingCycle.Yearly:
        return 'Yearly';
      case BillingCycle.OneTime:
        return 'One-time';
      default:
        return 'Unknown';
    }
  }

  // Search and filter the loaded expenses
  filteredExpenses = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const category = this.selectedCategory();
    const billingCycle = this.selectedBillingCycle();
    const activeStatus = this.selectedActiveStatus();

    return this.expenses().filter((expense) => {
      const matchesSearch =
        expense.name.toLowerCase().includes(query) ||
        (expense.provider?.toLowerCase().includes(query) ?? false);
      const matchesCategory = category === null || expense.category === category;
      const matchesBillingCycle = billingCycle === null || expense.billingCycle === billingCycle;
      const matchesActiveStatus =
        activeStatus === 'all' ||
        (activeStatus === 'active' && expense.active === true) ||
        (activeStatus === 'inactive' && expense.active === false);

      return matchesSearch && matchesCategory && matchesBillingCycle && matchesActiveStatus;
    });
  });

  clearFilter(): void {
    this.searchTerm.set('');
    this.selectedCategory.set(null);
    this.selectedBillingCycle.set(null);
    this.selectedActiveStatus.set('all');
  }

  // Open, close, or prepare the dialog
  openDialog(): void {
    this.expenseDialog.nativeElement.showModal();
  }

  closeDialog(): void {
    this.expenseForm.reset();
    this.submitError.set('');
    this.editingExpenseId.set(null);
    this.expenseDialog.nativeElement.close();
  }

  editExpense(expense: Expense): void {
    this.editingExpenseId.set(expense.id);

    this.expenseForm.patchValue({
      name: expense.name,
      provider: expense.provider ?? '',
      amount: expense.amount,
      category: expense.category,
      billingCycle: expense.billingCycle,
      nextBillingDate: expense.nextBillingDate?.slice(0, 10) ?? '',
      purchaseDate: expense.purchaseDate?.slice(0, 10) ?? '',
      notes: expense.notes ?? '',
      active: expense.active ?? false,
    });

    this.openDialog();
  }

  openDeleteDialog(expense: Expense): void {
    this.deleteError.set('');
    this.expenseToDelete.set(expense);
    this.deleteDialog.nativeElement.showModal();
  }

  cancelDelete(): void {
    this.deleteError.set('');
    this.expenseToDelete.set(null);
    this.deleteDialog.nativeElement.close();
  }

  confirmDelete(): void {
    const expense = this.expenseToDelete();

    if (!expense) return;

    this.expensesApi.delete(expense.id).subscribe({
      next: () => {
        this.expenses.update((items) => items.filter((item) => item.id !== expense.id));
        this.cancelDelete();
        this.toast.success('Expense deleted successfully', 'Deleted');
      },
      error: (httpError: HttpErrorResponse) => {
        const errors = httpError.error?.errors;

        this.deleteError.set(
          Array.isArray(errors)
            ? errors.join(' ')
            : 'Could not delete this expense. Please try again.',
        );
      },
    });
  }

  // Validate and save the form as a new or edited expense
  saveExpense(): void {
    const values = this.expenseForm.getRawValue();
    const isOneTime = values.billingCycle === BillingCycle.OneTime;
    this.submitError.set('');

    if (this.expenseForm.invalid) {
      this.expenseForm.markAllAsTouched();

      const controls = this.expenseForm.controls;
      const messages: string[] = [];

      if (controls.name.hasError('required')) {
        messages.push('Name is required.');
      }
      if (controls.name.hasError('whitespace')) {
        messages.push('Name cannot contain only spaces.');
      }
      if (controls.amount.hasError('min')) {
        messages.push('Amount must be greater than zero.');
      }
      if (controls.category.hasError('min')) {
        messages.push('Choose a category.');
      }
      if (controls.billingCycle.hasError('min')) {
        messages.push('Choose a billing cycle.');
      }

      this.submitError.set(messages.join(' '));
      return;
    }

    if (isOneTime && !values.purchaseDate) {
      this.submitError.set('Purchase date is required for a one-time expense.');
      return;
    }

    if (!isOneTime && !values.nextBillingDate) {
      this.submitError.set('Next billing date is required for a recurring expense.');
      return;
    }

    const expenseInput: ExpenseInput = {
      name: values.name.trim(),
      provider: values.provider.trim() || null,
      category: values.category,
      amount: Number(values.amount),
      billingCycle: values.billingCycle,
      nextBillingDate: isOneTime ? null : values.nextBillingDate || null,
      purchaseDate: isOneTime ? values.purchaseDate || null : null,
      notes: values.notes?.trim() || null,
      active: isOneTime ? null : values.active,
    };

    const id = this.editingExpenseId();

    if (id === null) {
      this.expensesApi.create(expenseInput).subscribe({
        next: (createdExpense) => {
          this.expenses.update((items) => [...items, createdExpense]);
          this.toast.success('Expense added successfully.', 'Saved');
          this.closeDialog();
        },
        error: (httpError: HttpErrorResponse) => {
          this.showSubmitError(httpError);
        },
      });

      return;
    }

    this.expensesApi.edit(id, expenseInput).subscribe({
      next: () => {
        this.expenses.update((items) =>
          items.map((item) => (item.id === id ? { ...item, ...expenseInput } : item)),
        );
        this.editingExpenseId.set(null);
        this.toast.success('Expense updated successfully.', 'Saved');
        this.closeDialog();
      },
      error: (httpError: HttpErrorResponse) => {
        this.showSubmitError(httpError);
      },
    });
  }

  private showSubmitError(httpError: HttpErrorResponse): void {
    const errors = httpError.error?.errors;

    this.submitError.set(
      Array.isArray(errors)
        ? errors.join(' ')
        : 'Could not save this expense. Check that the API is running and try again.',
    );
  }
}
