import { whole } from './format';
import type { IconName } from '@/components/LineIcon';

// How the log of admin changes is worded.
export const DONE: Record<string, [string, IconName?]> = {
  limits: ['Limits changed', 'limit'], block: ['Stopped from sending', 'stop'], unblock: ['Allowed to send again', 'check'],
  'id-approve': ['ID approved', 'check'], 'id-reject': ['ID rejected', 'stop'], 'view-id': ['ID photo opened'], rates: ['Rates or limits changed'],
  send: ['Transfer sent again'], 'sent-by-hand': ['Transfer marked as sent by hand'], refund: ['Transfer refunded'], payout: ['Money sent by hand'],
};
export const ON_TRANSFER = ['send', 'sent-by-hand', 'refund'];
export function noteOf({ action, detail }: { action: string; detail: string }) {
  if (action === 'view-id') return detail === 'selfie' ? 'the selfie' : 'the document';
  if (action !== 'limits') return detail;
  let v: { maxUsd?: number; dailyUsd?: number; monthlyUsd?: number };
  try { v = JSON.parse(detail); } catch { return detail; }
  return [v.maxUsd && `${whole(v.maxUsd)} a send`, v.dailyUsd && `${whole(v.dailyUsd)} in 24 hours`, v.monthlyUsd && `${whole(v.monthlyUsd)} in 30 days`].filter(Boolean).join(', ') || 'same as everyone';
}
