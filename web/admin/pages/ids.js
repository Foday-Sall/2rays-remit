import { api } from '../lib/api.js';
import { render, state } from '../lib/app.js';
import { ask, photo, zoom } from '../lib/dialog.js';
import { act, el, empty, toast } from '../lib/dom.js';
import { when } from '../lib/format.js';
import { chips, filterBy, pager, pageStart } from '../lib/list.js';
import { badge } from '../lib/marks.js';

const DOCS = { drivers_license: "Driver's license", passport: 'Passport', state_id: 'State ID' };
export async function ids() {
  const rows = await api(`/admin/api/kyc?${new URLSearchParams({ status: state.kyc, after: pageStart() })}`);
  const filter = chips('Which IDs', [['pending', 'To review', state.summary.ids], ['approved', 'Verified'], ['rejected', 'Rejected']], state.kyc, filterBy('kyc'));

  const card = (k) => {
    const name = `${k.first_name || ''} ${k.last_name || ''}`.trim();
    const src = (which) => `/admin/api/kyc/${encodeURIComponent(k.user_id)}/${which}`;
    const decide = async (decision, body) => { await api(`/admin/api/kyc/${encodeURIComponent(k.user_id)}/${decision}`, 'POST', body); toast(decision === 'approve' ? `${name} is verified` : `${name} was asked to try again`); await render(); };
    const photos = el('div', { className: 'photos' });
    const open = el('button', { className: 'btn', type: 'button', onclick: () => {
      photos.replaceChildren(...[['id', 'ID document'], ['selfie', 'Selfie']].map(([which, alt]) => photo(src(which), alt, () => zoom(src(which), alt))));
      open.hidden = true;
    } }, 'Show photos');
    return el('div', { className: 'card' },
      el('div', { className: 'row' },
        el('div', {}, el('b', {}, name), ' ', badge(k.status),
          el('div', { className: 'muted' }, `Born ${k.birth_date} · ${DOCS[k.doc_type] || k.doc_type}`),
          el('div', { className: 'muted' }, `${k.email || ''} · sent ${when(k.submitted_at)}`),
          k.reviewed_by && el('div', { className: 'muted' }, `Checked by ${k.reviewed_by}${k.reason ? ` · ${k.reason}` : ''}`))),
      photos,
      el('div', { className: 'actions' }, open,
        k.status === 'pending' && act('Approve', async () => { if (await ask(`Approve ${name}?`, 'The name and birth date match the ID, and the selfie is the same person.', { yes: 'Approve' })) await decide('approve'); }, 'primary'),
        k.status !== 'rejected' && act(k.status === 'approved' ? 'Withdraw approval' : 'Reject', async () => {
          const reason = await ask(`Reject ${name}?`, 'They see this reason and can send new photos.', { yes: 'Reject', danger: true, input: 'Reason' });
          if (reason) await decide('reject', { reason });
        }, 'danger')));
  };
  return [filter, rows.length ? rows.map(card) : empty(state.kyc === 'pending' ? 'Nothing to review.' : 'None yet.'), pager(rows, 'user_id')];
}
