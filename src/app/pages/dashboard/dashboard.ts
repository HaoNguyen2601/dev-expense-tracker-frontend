import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Expense, BillingCycle } from '../../models/expense';
import { ExpensesApiService } from '../../services/expenses-api.service';
import { CurrencyPipe, DatePipe } from '@angular/common';

@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  // Variables and Dependencies
  private readonly expensesApi = inject(ExpensesApiService);

  expenses = signal<Expense[]>([]);
  loading = signal(true);
  error = signal('');

  // Load Expenses when opening this page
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
