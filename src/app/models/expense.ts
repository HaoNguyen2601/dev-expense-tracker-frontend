export enum ExpenseCategory {
  Unspecified = 0,
  AiTools = 1,
  CloudHosting = 2,
  DeveloperTools = 3,
  Learning = 4,
  Hardware = 5,
  Other = 6,
}

export enum BillingCycle {
  Unspecified = 0,
  Monthly = 1,
  Yearly = 2,
  OneTime = 3,
}

export interface Expense {
  id: number;
  name: string;
  provider: string | null;
  category: ExpenseCategory;
  amount: number;
  billingCycle: BillingCycle;
  nextBillingDate: string | null;
  purchaseDate: string | null;
  notes: string | null;
  active: boolean | null;
}

// The server generates the ID when an expense is created.
export type ExpenseInput = Omit<Expense, 'id'>;
