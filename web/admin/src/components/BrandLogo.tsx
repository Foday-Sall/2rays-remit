import { LockKeyhole, Mail, MessageSquareText, MonitorSmartphone, type LucideIcon } from 'lucide-react';
import android from '@/assets/logos/android.svg';
import apple from '@/assets/logos/apple.svg';
import chrome from '@/assets/logos/chrome.svg';
import duckduckgo from '@/assets/logos/duckduckgo.svg';
import edge from '@/assets/logos/edge.svg';
import facebook from '@/assets/logos/facebook.svg';
import firefox from '@/assets/logos/firefox.svg';
import google from '@/assets/logos/google.svg';
import huawei from '@/assets/logos/huawei.svg';
import instagram from '@/assets/logos/instagram.svg';
import opera from '@/assets/logos/opera.svg';
import operamini from '@/assets/logos/operamini.png';
import safari from '@/assets/logos/safari.svg';
import samsung from '@/assets/logos/samsung.svg';
import uc from '@/assets/logos/uc.svg';
import vivaldi from '@/assets/logos/vivaldi.svg';
import windows from '@/assets/logos/windows.svg';
import xiaomi from '@/assets/logos/xiaomi.svg';
import yandex from '@/assets/logos/yandex.png';
import { cn } from '@/lib/utils';

const LOGOS = { android, apple, chrome, duckduckgo, edge, facebook, firefox, google, huawei, instagram, opera, operamini, safari, samsung, uc, vivaldi, windows, xiaomi, yandex };
// Ways in that belong to no brand.
const PLAIN: Record<'mail' | 'text' | 'pin' | 'device', LucideIcon> = { pin: LockKeyhole, mail: Mail, text: MessageSquareText, device: MonitorSmartphone };
export type LogoName = keyof typeof LOGOS | keyof typeof PLAIN;

export function BrandLogo({ name, className }: { name: LogoName; className?: string }) {
  const look = cn('size-5 shrink-0', className);
  if (name in LOGOS) return <img src={LOGOS[name as keyof typeof LOGOS]} alt="" className={look} />;
  const Plain = PLAIN[name as keyof typeof PLAIN];
  return <Plain aria-hidden="true" className={look} />;
}
