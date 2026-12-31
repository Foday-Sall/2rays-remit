import { QueryCache, QueryClient, queryOptions } from '@tanstack/react-query';
import { api } from './api';
import { minutesBehind } from './format';

const signedOut = (e) => e?.status === 401 || e?.status === 403;

// What was loaded before shows at once, and is brought up to date behind it.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (e) => { if (signedOut(e)) queryClient.setQueryData(['signedOut'], e); } }),
  defaultOptions: { queries: { staleTime: 15_000, retry: (tries, e) => !signedOut(e) && tries < 2 }, mutations: { retry: false } },
});

const get = (key, path, more) => queryOptions({ queryKey: key, queryFn: () => api(path), ...more });
const search = (values) => new URLSearchParams(values).toString();

export const me = () => get(['me'], '/admin/api/me', { staleTime: Infinity });
export const summary = () => get(['summary'], '/admin/api/summary', { refetchInterval: 30_000 });
export const overview = () => get(['overview'], `/admin/api/overview?offset=${minutesBehind()}`);
export const transfers = (status = '', q = '', after = '') => get(['transfers', status, q, after], `/admin/api/transfers?${search({ status, q, after })}`);
export const customers = (only = '', q = '', after = '') => get(['customers', only, q, after], `/admin/api/customers?${search({ q, after, only })}`);
export const customer = (id) => get(['customer', id], `/admin/api/customers/${encodeURIComponent(id)}?offset=${minutesBehind()}`);
export const ids = (status = 'pending', after = '') => get(['kyc', status, after], `/admin/api/kyc?${search({ status, after })}`);
export const balance = () => get(['balance'], '/admin/api/payments/balance');
export const disputes = () => get(['disputes'], '/admin/api/payments/disputes');
export const payments = (filter = '') => ({ queryKey: ['payments', filter], queryFn: ({ pageParam }) => api(`/admin/api/payments?${search({ filter, after: pageParam })}`), initialPageParam: '', getNextPageParam: (page) => page.next || undefined });
export const payouts = () => get(['payouts'], '/admin/api/payouts');
export const pricing = () => get(['pricing'], '/admin/api/pricing');
export const audit = (after = '') => get(['audit', after], `/admin/api/audit?after=${after}`);

// Fetches a section before it is opened, so the click has nothing to wait for.
export function prefetch(view) {
  const wanted = {
    overview: [overview()], transfers: [transfers()], send: [payouts(), pricing()], customers: [customers(), pricing()],
    ids: [ids()], payments: [balance(), disputes()], rates: [pricing()], activity: [audit()],
  }[view] ?? [];
  wanted.forEach((options) => queryClient.prefetchQuery(options));
  if (view === 'payments') queryClient.prefetchInfiniteQuery(payments());
}
