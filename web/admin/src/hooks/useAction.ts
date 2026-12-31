import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';

// A change on the server: tells the admin how it went, then loads fresh numbers.
type Sent = { path: string; method?: string; body?: unknown; message?: string };

export function useAction<T = unknown>(done?: (result: T) => string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method = 'POST', body }: Sent) => api<T>(path, method, body),
    onSuccess: (result, sent) => {
      const text = sent.message ?? done?.(result);
      if (text) toast(text);
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' && q.queryKey[0] !== 'signedOut' }),
  });
}
