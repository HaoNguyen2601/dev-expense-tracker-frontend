import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Expense, BillingCycle } from '../../models/expense';
import { ExpensesApiService } from '../../services/expenses-api.service';
import { AppSettingsApiService} from '../../services/app-settings-api.service';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { AppSettings } from '../../models/app-settings';
import { forkJoin } from 'rxjs';

@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  // Variables and Dependencies
  private readonly expensesApi = inject(ExpensesApiService);
  private readonly appSettingsApi = inject(AppSettingsApiService);

  expenses = signal<Expense[]>([]);
  appSettings = signal<AppSettings | null>(null);
  loading = signal(true);
  error = signal('');

  // Load Expenses when opening this page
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
        this.error.set('Could not load dashboard data. Check that the .NET API is running.');
        this.loading.set(false);
      },
    });
  }

  // Monthly Recurring Cost
  monthlyRecurringCost = computed(() => {
    const activeRecurringExpenses = this.expenses().filter(
      (expense) =>
        expense.active === true &&
        (expense.billingCycle === BillingCycle.Monthly ||
          expense.billingCycle === BillingCycle.Yearly),
    );

    return activeRecurringExpenses.reduce((total, expense) => {
      total += expense.billingCycle === BillingCycle.Yearly ? expense.amount / 12 : expense.amount;
      return total;
    }, 0);
  });

  // Bills due to this month
  dueThisMonth = computed(() => {
    const dueThisMonthExpenses = this.expenses().filter((expense) => {
      if (expense.billingCycle === BillingCycle.OneTime) {
        return this.isInCurrentMonth(expense.purchaseDate);
      }

      const isRecurring =
        expense.billingCycle === BillingCycle.Monthly ||
        expense.billingCycle === BillingCycle.Yearly;

      return (
        isRecurring && expense.active === true && this.isInCurrentMonth(expense.nextBillingDate)
      );
    });

    return dueThisMonthExpenses.reduce((total, expense) => {
      total += expense.amount;
      return total;
    }, 0);
  });

  //Upcoming Bills
  upcomingCharges = computed(() => {
    return this.expenses()
      .filter(
        (expense) =>
          expense.active === true &&
          expense.nextBillingDate !== null &&
          expense.nextBillingDate.slice(0, 10) >= this.todayAsDateString(),
      )
      .sort((a, b) => a.nextBillingDate!.localeCompare(b.nextBillingDate!))
      .slice(0, 5);
  });

  // Remaining Budget
  remainingBudget = computed(() => {
    const monthlyBudget = this.appSettings()?.monthlyBudget ?? 0;

    const thisMonthPurchase = this.expenses()
      .filter(
      (expense) =>
        expense.billingCycle === BillingCycle.OneTime
        && this.isInCurrentMonth(expense.purchaseDate)
      )
      .reduce((total, expense) => total + expense.amount, 0);

    return (monthlyBudget - this.monthlyRecurringCost() - thisMonthPurchase)
  });

  // Budget Usage Percentage
  budgetUsagePercent = computed(() => {
    const budget = this.appSettings()?.monthlyBudget ?? 0;

    if (budget <= 0) return 0;

    const spent = budget - this.remainingBudget()
    return Math.min(Math.round((spent / budget) * 100), 100);
  });

  // Helpers
  private isInCurrentMonth(date: string | null): boolean {
    if (!date) {
      return false;
    }
    const expenseYearMonth = date.slice(0, 7); // YYYY-MM
    const today = new Date();
    const currentYearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    return expenseYearMonth === currentYearMonth;
  }

  private todayAsDateString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
