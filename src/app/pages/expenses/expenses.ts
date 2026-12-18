import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Expense, BillingCycle, ExpenseCategory } from '../../models/expense';
import { ExpensesApiService } from '../../services/expenses-api.service';
import { CurrencyPipe, DatePipe } from '@angular/common';

@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-expenses',
  styleUrl: './expenses.css',
  templateUrl: './expenses.html',
})
export class Expenses implements OnInit {
  private readonly expensesApi = inject(ExpensesApiService);

  expenses = signal<Expense[]>([]);
  loading = signal(true);
  error = signal('');

  searchTerm = signal('');

  readonly categories = Object.values(ExpenseCategory).filter(
    (value): value is ExpenseCategory =>
      typeof value === 'number' && value !== ExpenseCategory.Unspecified,
  );
  selectedCategory = signal<ExpenseCategory | null>(null);

  readonly billingCycles = Object.values(BillingCycle).filter(
    (value): value is BillingCycle =>
      typeof value === 'number' && value !== BillingCycle.Unspecified,
  );
  selectedBillingCycle = signal<BillingCycle | null>(null);

  selectedActiveStatus = signal<'all' | 'active' | 'inactive'>('all');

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

  protected readonly BillingCycle = BillingCycle;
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

  ngOnInit(): void {
    this.expensesApi.getAll().subscribe({
      next: (expenses) => {
        this.expenses.set(expenses);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load expenses. Check that the .NET API is running');
        this.loading.set(false);
      },
    });
  }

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

  clearFilter():void {
    this.searchTerm.set('');
    this.selectedCategory.set(null);
    this.selectedBillingCycle.set(null);
    this.selectedActiveStatus.set('all');
  }
}
