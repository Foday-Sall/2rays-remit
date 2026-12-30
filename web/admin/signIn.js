import { api } from './lib/api.js';
import { $, toast } from './lib/dom.js';
import { drawer } from './menu.js';

export function showSignIn(note) {
  drawer(false);
  $('app').hidden = true;
  $('dialog').open && $('dialog').close();
  $('signin').hidden = false;
  if (note && note !== 'Please sign in.') $('signin-note').textContent = note;
}

$('google').addEventListener('click', async () => {
  try {
    await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const { url } = await api('/api/auth/sign-in/social', 'POST', { provider: 'google', callbackURL: `${location.origin}/admin/` });
    location.assign(url);
  } catch (e) { toast(e.message, true); }
});
