import { LockKeyhole, Mail, MessageSquareText, MonitorSmartphone, type LucideIcon } from 'lucide-react';
import android from '@/assets/logos/android.svg';
import apple from '@/assets/logos/apple.svg';
import chrome from '@/assets/logos/chrome.svg';
import edge from '@/assets/logos/edge.svg';
import firefox from '@/assets/logos/firefox.svg';
import google from '@/assets/logos/google.svg';
import opera from '@/assets/logos/opera.svg';
import safari from '@/assets/logos/safari.svg';
import samsung from '@/assets/logos/samsung.svg';
import windows from '@/assets/logos/windows.svg';
import { cn } from '@/lib/utils';

const LOGOS = { android, apple, chrome, edge, firefox, google, opera, safari, samsung, windows };
// Ways in that belong to no brand.
const PLAIN: Record<'mail' | 'text' | 'pin' | 'device', LucideIcon> = { pin: LockKeyhole, mail: Mail, text: MessageSquareText, device: MonitorSmartphone };
export type LogoName = keyof typeof LOGOS | keyof typeof PLAIN;

export function BrandLogo({ name, className }: { name: LogoName; className?: string }) {
  const look = cn('size-5 shrink-0', className);
  if (name in LOGOS) return <img src={LOGOS[name as keyof typeof LOGOS]} alt="" className={look} />;
  const Plain = PLAIN[name as keyof typeof PLAIN];
  return <Plain aria-hidden="true" className={look} />;
}
