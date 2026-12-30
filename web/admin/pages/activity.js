import { api } from '../lib/api.js';
import { DONE, noteOf, ON_TRANSFER } from '../lib/changes.js';
import { el, empty } from '../lib/dom.js';
import { ref, when } from '../lib/format.js';
import { pager, pageStart } from '../lib/list.js';

export async function activity() {
  const rows = await api(`/admin/api/audit?after=${pageStart()}`);
  return [rows.length ? rows.map((a) => el('div', { className: 'card' }, el('b', {}, DONE[a.action]?.[0] || a.action), el('div', { className: 'muted' }, [a.name || (ON_TRANSFER.includes(a.action) && ref(a.target)), noteOf(a)].filter(Boolean).join(' · ')), el('div', { className: 'muted' }, `${a.admin_email} · ${when(a.created_at)}`))) : empty('Nothing yet.'), pager(rows)];
}
