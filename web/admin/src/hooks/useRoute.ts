import { useMemo, useSyncExternalStore } from 'react';

export const VIEWS = { overview: 'Dashboard', transfers: 'Transfers', send: 'Send money', customers: 'Customers', ids: 'ID checks', signins: 'Authentication', payments: 'Payments', rates: 'Rates and limits', activity: 'Activity', customer: 'Customer' };
export type View = keyof typeof VIEWS;
export type Route = { view: View; id: string; q: string; filter: string };

// The address holds the page and its search, so a link, a reload and the back button all work.
// Live, pages sit at the top of admin.2raysremit.com. On a local copy they sit under /admin/.
const HOME = location.pathname.startsWith('/admin/') ? '/admin/' : '/';

export function go(view: View, id?: string, q?: string, filter?: string) {
  const search = new URLSearchParams(Object.entries({ q, filter }).filter((pair): pair is [string, string] => !!pair[1])).toString();
  const page = view === 'overview' ? 'dashboard' : `${view}${id ? `/${encodeURIComponent(id)}` : ''}`;
  history.pushState(null, '', `${HOME}${page}${search ? `?${search}` : ''}`);
  dispatchEvent(new PopStateEvent('popstate'));
}

// Links saved when addresses had a # still open the right page.
if (location.hash.length > 1) history.replaceState(null, '', HOME + location.hash.slice(1).replace(/^overview/, 'dashboard'));
else if (location.pathname === HOME) history.replaceState(null, '', `${HOME}dashboard${location.search}`);

const listen = (changed: () => void) => { addEventListener('popstate', changed); return () => removeEventListener('popstate', changed); };
const read = () => location.pathname.slice(HOME.length) + location.search;

function parse(address: string): Route {
  const [path, query] = address.split('?');
  const [view, id] = path.split('/');
  const known = Object.hasOwn(VIEWS, view) && (view !== 'customer' || id);
  let decoded = '';
  try { decoded = id ? decodeURIComponent(id) : ''; } catch { decoded = ''; }
  const search = new URLSearchParams(query);
  return { view: known ? (view as View) : 'overview', id: decoded, q: search.get('q') ?? '', filter: search.get('filter') ?? '' };
}

export function useRoute() {
  const address = useSyncExternalStore(listen, read);
  return useMemo(() => parse(address), [address]);
}
