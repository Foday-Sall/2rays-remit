// What the dashboard's API sends back. Some counts and amounts arrive as text, so they are read with Number().
export type Num = number | string;
export type TransferStatus = 'CREATED' | 'PAID' | 'PAYOUT_PENDING' | 'PAYOUT_FAILED' | 'DELIVERED' | 'REFUNDED' | 'EXPIRED';

export type Me = { email: string; name: string | null; access: boolean };
export type Summary = Record<'waiting' | 'sending' | 'refunding' | 'delivered' | 'paid_cents' | 'delivered_gmd' | 'customers' | 'stopped' | 'own_limits' | 'ids' | 'disputes', number>;

export type Day = { day: string; transfers: number; cents: number; customers: number };
export type Wallet = { channel: string; cents: number };
export type LatestTransfer = { id: string; user_id: string; status: TransferStatus; send_cents: number; channel: string; bank_name: string | null; recipient: string; sender: string | null };
export type StatusCount = { status: TransferStatus; transfers: number };
export type Overview = { days: Day[]; wallets: Wallet[]; statuses: StatusCount[]; latest: LatestTransfer[] };

export type Transfer = {
  id: string; status: TransferStatus; total_cents: number; receive_gmd: Num; channel: string; bank_name: string | null; phone_number: string | null; account_number: string | null;
  recipient_name: string | null; payout_id: string | null; payout_error: string | null; refund_failed_at: string | null; by_hand_at: string | null; created_at: string; email: string | null; sender: string | null;
};

export type OwnLimits = { max_usd: Num | null; daily_usd: Num | null; monthly_usd: Num | null };
type Person = OwnLimits & { id: string; email: string; name: string | null; kyc: 'pending' | 'approved' | 'rejected' | null; blocked: boolean; idNeeded: boolean };
export type CustomerRow = Person & { transfers: Num; last_sent: string | null; month_cents: Num };

export type Recipient = { name: string | null; channel: string; bank_name: string | null; number: string; cents: number };
export type Change = { action: string; detail: string; admin_email: string; created_at: string };
export type Customer = Person & {
  joined: string | null; submitted_at: string | null; blocked_reason: string | null; blocked_by: string | null; blocked_at: string | null; transfers: number; cents: number;
  limits: { maxCents: number; dailyCents: number; monthlyCents: number; dayCents: number; monthCents: number; carried: boolean };
  months: { month: string; cents: number }[]; recipients: Recipient[];
  history: {
    transfers: { id: string; status: TransferStatus; send_cents: number; channel: string; bank_name: string | null; recipient: string; created_at: string }[];
    changes: Change[];
    disputes: { status: string; amount_cents: number; reason: string; created_at: string }[];
  };
};

export type IdRow = { user_id: string; doc_type: string; status: string; reason: string | null; submitted_at: string; reviewed_by: string | null; email: string | null; first_name: string | null; last_name: string | null; birth_date: string | null };

export type Balance = { test: boolean; availableCents: number; pendingCents: number; payouts: { id: string; amountCents: number; status: string; arrives: string; failure: string | null }[] };
export type Dispute = {
  id: string; amount_cents: number; reason: string; status: string; due_by: string | null; created_at: string; transfer_id: string | null; transfer_status: string | null;
  email: string | null; sender: string | null; blocked: boolean;
};
export type Payment = {
  id: string; status: string; amountCents: number; refundedCents: number; feeCents: number | null; createdAt: string; card: string | null; wallet: string | null; failure: string | null; disputed: boolean;
  transfer: { id: string; status: string; email: string | null; sender: string | null } | null;
};
export type PaymentsPage = { payments: Payment[]; next: string | null };

export type Payout = {
  id: string; status: string; channel: string; phone_number: string | null; account_number: string | null; amount_gmd: Num; recipient_name: string | null; note: string | null; error: string | null; created_by: string; created_at: string;
  paid_by: string | null; received_cents: Num | null; sender_name: string | null; payment_ref: string | null;
};

export type Pricing = {
  rate: number; profitPct: number; payoutPct: number; stripePct: number; stripeFlatUsd: number; minUsd: number; maxUsd: number; dailyUsd: number; monthlyUsd: number;
  maxPayoutGmd: number; dailyPayoutGmd: number; codesPerAddress: number; codesPerHour: number; refundsPerDay: number; cardTriesPerDay: number; holdRisky: boolean; blockOnDispute: boolean; updatedAt: string;
};

export type AuditRow = Change & { id: Num; target: string; name: string | null };

type Opened = { id: Num; method: string; ip: string | null; user_agent: string | null; at: string; refused: string | null };
type AccountPerson = { id: string; email: string; name: string | null; joined: string; banned: boolean };
export type AccountRow = AccountPerson & { last_in: string | null; method: string | null; user_agent: string | null; open: number; providers: string[] | null };
export type AccountCounts = { people: number; sessions: number; banned: number; refused: number };
export type SignIn = Opened & { user_id: string; email: string; name: string | null };
export type Session = { id: string; since: string; seen: string; ip: string | null; user_agent: string | null };
export type Account = AccountPerson & { ban_reason: string | null; providers: string[] | null; sessions: Session[]; history: Opened[] };
export type OpenSession = Session & { user_id: string; email: string; name: string | null };
export type PeopleUse = { providers: { id: string; people: number }[]; agents: { agent: string | null; sessions: number }[] };
