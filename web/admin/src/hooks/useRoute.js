import { useMemo, useSyncExternalStore } from 'react';

export const VIEWS = { overview: 'Dashboard', transfers: 'Transfers', send: 'Send money', customers: 'Customers', ids: 'ID checks', payments: 'Payments', rates: 'Rates and limits', activity: 'Activity', customer: 'Customer' };

// The address holds the page and its search, so a link, a reload and the back button all work.
export function go(view, id, q, filter) {
  const search = new URLSearchParams(Object.entries({ q, filter }).filter(([, v]) => v)).toString();
  location.hash = `${view}${id ? `/${encodeURIComponent(id)}` : ''}${search ? `?${search}` : ''}`;
}

const listen = (changed) => { addEventListener('hashchange', changed); return () => removeEventListener('hashchange', changed); };
const read = () => location.hash.slice(1);

function parse(hash) {
  const [path, query] = hash.split('?');
  const [view, id] = path.split('/');
  const known = Object.hasOwn(VIEWS, view) && (view !== 'customer' || id);
  let decoded = '';
  try { decoded = id ? decodeURIComponent(id) : ''; } catch { decoded = ''; }
  const search = new URLSearchParams(query);
  return { view: known ? view : 'overview', id: decoded, q: search.get('q') ?? '', filter: search.get('filter') ?? '' };
}

export function useRoute() {
  const hash = useSyncExternalStore(listen, read);
  return useMemo(() => parse(hash), [hash]);
}
