import { useMemo, useSyncExternalStore } from 'react';

export const VIEWS = { overview: 'Dashboard', transfers: 'Transfers', send: 'Send money', customers: 'Customers', ids: 'ID checks', signins: 'Authentication', payments: 'Payments', rates: 'Rates and limits', activity: 'Activity', customer: 'Customer' };
export type View = keyof typeof VIEWS;
export type Route = { view: View; id: string; q: string; filter: string };

// The address holds the page and its search, so a link, a reload and the back button all work.
export function go(view: View, id?: string, q?: string, filter?: string) {
  const search = new URLSearchParams(Object.entries({ q, filter }).filter((pair): pair is [string, string] => !!pair[1])).toString();
  location.hash = `${view}${id ? `/${encodeURIComponent(id)}` : ''}${search ? `?${search}` : ''}`;
}

const listen = (changed: () => void) => { addEventListener('hashchange', changed); return () => removeEventListener('hashchange', changed); };
const read = () => location.hash.slice(1);

function parse(hash: string): Route {
  const [path, query] = hash.split('?');
  const [view, id] = path.split('/');
  const known = Object.hasOwn(VIEWS, view) && (view !== 'customer' || id);
  let decoded = '';
  try { decoded = id ? decodeURIComponent(id) : ''; } catch { decoded = ''; }
  const search = new URLSearchParams(query);
  return { view: known ? (view as View) : 'overview', id: decoded, q: search.get('q') ?? '', filter: search.get('filter') ?? '' };
}

export function useRoute() {
  const hash = useSyncExternalStore(listen, read);
  return useMemo(() => parse(hash), [hash]);
}
