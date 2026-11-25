export type PolicyName = 'single' | 'fixed3' | 'adaptive';

export type Miner = { id: string; name: string; costUsd: number; rank?: number; score?: number };

export type Purchase = {
  minerId: string;
  minerName?: string;
  costUsd: number;
  receiptHash?: string;
  value?: number;
  ok: boolean;
  durationMs: number;
  error?: string;
};

/** Injected so policies are testable with mocks. Must never throw; return ok:false instead. */
export type AskFn = (miner: Miner) => Promise<Purchase>;

export type PolicyResult = {
  policy: PolicyName;
  purchases: Purchase[];
  finalValue?: number;
  noConsensus?: boolean;
  totalCostUsd: number;
};

export type Question = {
  id: string;
  intent: string; // child intent id, e.g. FX_NOW_EUR
  params: Record<string, unknown>;
  currency: string;
};

export type Truth = { value: number; source: string; fetchedAt: string };

export type PolicyRun = PolicyResult & {
  questionId: string;
  truth?: number;
  correct?: boolean;
  errorBps?: number;
};

export type PolicySummary = {
  policy: PolicyName;
  n: number;
  answered: number;
  correct: number;
  accuracy: number;
  totalCostUsd: number;
  avgMinersBought: number;
  costPerCorrectUsd: number | null;
};
