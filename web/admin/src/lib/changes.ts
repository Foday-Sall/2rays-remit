import { whole } from './format';
import type { IconName } from '@/components/Icon';

// How the log of admin changes is worded.
export const DONE: Record<string, [string, IconName?]> = {
  limits: ['Limits changed', 'gauge'], block: ['Stopped from sending', 'stop'], unblock: ['Allowed to send again', 'done'],
  'id-approve': ['ID approved', 'done'], 'id-reject': ['ID rejected', 'stop'], 'view-id': ['ID photo opened', 'ids'], rates: ['Rates or limits changed', 'rates'],
  send: ['Transfer sent again', 'send'], 'sent-by-hand': ['Transfer marked as sent by hand', 'done'], refund: ['Transfer refunded', 'refund'], payout: ['Money sent by hand', 'send'],
  ban: ['Banned from signing in', 'lock'], unban: ['Allowed to sign in again', 'done'], 'end-sessions': ['Signed out by an admin', 'phone'], 'sign-out': ['Left the dashboard', 'lock'],
  'unlock-device': ['Phone lock removed', 'phone'], 'telegram-add': ['Telegram admin added', 'person'], 'telegram-remove': ['Telegram admin removed', 'person'],
};
export const ON_TRANSFER = ['send', 'sent-by-hand', 'refund'];
export function noteOf({ action, detail }: { action: string; detail: string }) {
  if (action === 'view-id') return detail === 'selfie' ? 'the selfie' : 'the document';
  if (action !== 'limits') return detail;
  let v: { maxUsd?: number; dailyUsd?: number; monthlyUsd?: number };
  try { v = JSON.parse(detail); } catch { return detail; }
  return [v.maxUsd && `${whole(v.maxUsd)} a send`, v.dailyUsd && `${whole(v.dailyUsd)} in 24 hours`, v.monthlyUsd && `${whole(v.monthlyUsd)} in 30 days`].filter(Boolean).join(', ') || 'same as everyone';
}
