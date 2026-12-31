import { api } from './lib/api.js';
import { $, toast } from './lib/dom.js';
import { drawer } from './menu.js';

// Behind Cloudflare Access the sign-in is Cloudflare's, so signing in again starts by leaving.
export const leaveAccess = () => location.assign('/cdn-cgi/access/logout');
let behindAccess = false;

export function showSignIn(note, access) {
  drawer(false);
  $('app').hidden = true;
  $('dialog').open && $('dialog').close();
  $('signin').hidden = false;
  if (access) {
    behindAccess = true;
    $('signin-note').textContent = 'Sign in through Cloudflare to continue.';
    $('google').textContent = 'Sign in';
  }
  if (note && note !== 'Please sign in.') $('signin-note').textContent = note;
}

$('google').addEventListener('click', async () => {
  if (behindAccess) return leaveAccess();
  try {
    await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const { url } = await api('/api/auth/sign-in/social', 'POST', { provider: 'google', callbackURL: `${location.origin}/admin/` });
    location.assign(url);
  } catch (e) { toast(e.message, true); }
});
