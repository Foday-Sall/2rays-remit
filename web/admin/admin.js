import { api } from './lib/api.js';
import { connect, state } from './lib/app.js';
import { $, toast } from './lib/dom.js';
import { fromAddress, render, show } from './router.js';
import { leaveAccess, showSignIn } from './signIn.js';

connect({ render, show, showSignIn });
let behindAccess = false;
$('signout').addEventListener('click', async () => {
  if (behindAccess) return leaveAccess();
  await api('/api/auth/sign-out', 'POST', {}).catch(() => {});
  location.reload();
});
$('refresh').addEventListener('click', () => render());

try {
  const me = await api('/admin/api/me');
  behindAccess = me.access;
  $('who').textContent = me.email;
  state.myName = (me.name || '').trim().split(/\s+/)[0];
  $('app').hidden = false;
  const to = fromAddress();
  if (to) Object.assign(state, { view: to[0] }, to[1]);
  await render();
} catch (e) {
  if ($('signin').hidden) { showSignIn(); toast(e.message, true); }
}
