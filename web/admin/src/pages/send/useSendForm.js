import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ask } from '@/components/confirm/confirm';
import { gmd } from '@/lib/format';
import { PAID_BY, STATUS, WALLETS } from '@/lib/words';
import { dalasiFor, phoneOf, sendPayout } from './payout';

const EMPTY = { paidBy: '', dollars: '', sender: '', proof: '', channel: 'wave', phone: '', amount: '', name: '', note: '', fromDollars: false };

export function useSendForm(price, onSent) {
  const [f, setForm] = useState(EMPTY);
  const client = useQueryClient();
  const set = (key, value) => setForm((old) => {
    const next = { ...old, [key]: value };
    if (key === 'amount') next.fromDollars = false;
    const amount = key === 'dollars' && dalasiFor(value, price);
    return amount ? { ...next, amount, fromDollars: true } : next;
  });
  const send = useMutation({
    mutationFn: sendPayout,
    onSuccess: (p) => {
      if (p.status === 'failed') toast.error(p.error);
      else toast(`Payout: ${p.status === 'pending' ? 'Sending' : (STATUS[p.status] || [p.status])[0]}`);
      if (p.status !== 'unknown') onSent();
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: ['payouts'] }), client.invalidateQueries({ queryKey: ['audit'] })]),
  });
  const submit = async (e) => {
    e.preventDefault();
    const who = `${WALLETS[f.channel]} · ${phoneOf(f.phone)}${f.name ? ` · ${f.name}` : ''}. `;
    const paid = f.paidBy ? `${f.sender} paid you $${Number(f.dollars).toFixed(2)} (${PAID_BY[f.paidBy]}). ` : '';
    if (await ask(`Send ${gmd(f.amount)}?`, `${who}${paid}This moves real money.`, { yes: `Send ${gmd(f.amount)}` })) send.mutate(f);
  };
  return { f, set, submit, sending: send.isPending };
}
