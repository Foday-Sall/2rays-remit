import { QueryCache, QueryClient, queryOptions, type QueryKey, type UseQueryOptions } from '@tanstack/react-query';
import { api, ApiError } from './api';
import { minutesBehind } from './format';
import type { Account, AccountCounts, AccountRow, AuditRow, Balance, Customer, CustomerRow, Dispute, IdRow, Me, Overview, PaymentsPage, OpenSession, Payout, PeopleUse, Pricing, SignIn, Summary, Transfer } from './types';

const signedOut = (e: unknown) => e instanceof ApiError && (e.status === 401 || e.status === 403);

// What was loaded before shows at once, and is brought up to date behind it.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (e) => { if (signedOut(e)) queryClient.setQueryData(['signedOut'], e); } }),
  defaultOptions: { queries: { staleTime: 15_000, retry: (tries, e) => !signedOut(e) && tries < 2 }, mutations: { retry: false } },
});

type More = { staleTime?: number; refetchInterval?: number };
const get = <T>(key: QueryKey, path: string, more?: More) => queryOptions({ queryKey: key, queryFn: () => api<T>(path), ...more });
const search = (values: Record<string, string>) => new URLSearchParams(values).toString();

export const me = () => get<Me>(['me'], '/admin/api/me', { staleTime: Infinity });
export const summary = () => get<Summary>(['summary'], '/admin/api/summary', { refetchInterval: 30_000 });
export const overview = () => get<Overview>(['overview'], `/admin/api/overview?offset=${minutesBehind()}`);
export const transfers = (status = '', q = '', after = '') => get<Transfer[]>(['transfers', status, q, after], `/admin/api/transfers?${search({ status, q, after })}`);
export const customers = (only = '', q = '', after = '') => get<CustomerRow[]>(['customers', only, q, after], `/admin/api/customers?${search({ q, after, only })}`);
export const customer = (id: string) => get<Customer>(['customer', id], `/admin/api/customers/${encodeURIComponent(id)}?offset=${minutesBehind()}`);
export const ids = (status = 'pending', after = '') => get<IdRow[]>(['kyc', status, after], `/admin/api/kyc?${search({ status, after })}`);
export const accounts = (only = '', q = '', after = '') => get<AccountRow[]>(['accounts', only, q, after], `/admin/api/signins?${search({ q, after, only })}`);
export const accountCounts = () => get<AccountCounts>(['accountCounts'], '/admin/api/signins/counts');
export const peopleUse = () => get<PeopleUse>(['peopleUse'], '/admin/api/signins/use');
export const openSessions = (after = '') => get<OpenSession[]>(['openSessions', after], `/admin/api/signins/sessions?${search({ after })}`);
export const latestSignIns = (refused = false, after = '') => get<SignIn[]>(['latestSignIns', refused, after], `/admin/api/signins/latest?${search({ after, refused: refused ? '1' : '' })}`);
export const account = (id: string) => get<Account>(['account', id], `/admin/api/signins/people/${encodeURIComponent(id)}`);
export const balance = () => get<Balance>(['balance'], '/admin/api/payments/balance');
export const disputes = () => get<Dispute[]>(['disputes'], '/admin/api/payments/disputes');
export const payments = (filter = '') => ({ queryKey: ['payments', filter], queryFn: ({ pageParam }: { pageParam: string }) => api<PaymentsPage>(`/admin/api/payments?${search({ filter, after: pageParam })}`), initialPageParam: '', getNextPageParam: (page: PaymentsPage) => page.next || undefined });
export const payouts = () => get<Payout[]>(['payouts'], '/admin/api/payouts');
export const pricing = () => get<Pricing>(['pricing'], '/admin/api/pricing');
export const audit = (after = '') => get<AuditRow[]>(['audit', after], `/admin/api/audit?after=${after}`);

// Fetches a section before it is opened, so the click has nothing to wait for.
export function prefetch(view: string) {
  const fetch = <T>(options: UseQueryOptions<T, Error, T, QueryKey>) => void queryClient.prefetchQuery(options);
  if (view === 'overview') fetch(overview());
  if (view === 'transfers') fetch(transfers());
  if (view === 'send') { fetch(payouts()); fetch(pricing()); }
  if (view === 'customers') { fetch(customers()); fetch(pricing()); }
  if (view === 'ids') fetch(ids());
  if (view === 'signins') { fetch(accounts()); fetch(accountCounts()); fetch(peopleUse()); fetch(openSessions()); }
  if (view === 'payments') { fetch(balance()); fetch(disputes()); void queryClient.prefetchInfiniteQuery(payments()); }
  if (view === 'rates') fetch(pricing());
  if (view === 'activity') fetch(audit());
}
