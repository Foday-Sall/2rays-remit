import logo from '@app/icons/brand/remitLogo';
import { Drawing } from '@/components/Drawing';
import { Wrap } from '@/components/Section';
import { Button } from '@/components/ui/button';

// The logo's lettering is unreadable at this size, so only the mark is shown.
const mark = logo.replace(/<path id="word-[^>]*\/>/g, '').replace(/viewBox="[^"]*" width="800" height="889"/, 'viewBox="60 0 640 760" width="34" height="40"');
const LINKS = [['#how', 'How it works'], ['#why', 'Why 2Rays'], ['#faq', 'Questions']];
const LINK = 'min-h-0 rounded-md p-0 text-[17px] active:scale-100';

export const Header = () => (
  <header className="sticky top-0 z-20 border-b bg-background/92 backdrop-blur-[10px]">
    <Wrap>
      <nav aria-label="Main" className="flex h-[68px] items-center gap-2 min-[350px]:gap-3 min-[480px]:gap-[22px]">
        <a href="#top" aria-label="2Rays Remit home" className="mr-auto flex items-center gap-1.5 font-bold text-[15px] whitespace-nowrap min-[350px]:text-lg min-[480px]:gap-2.5 min-[480px]:text-[22px]"><Drawing svg={mark} width={34} height={40} />2Rays Remit</a>
        {LINKS.map(([to, text]) => <Button key={to} variant="link" asChild className={`${LINK} hidden text-foreground min-[860px]:inline-flex`}><a href={to}>{text}</a></Button>)}
        <Button variant="link" asChild className={`${LINK} py-3`}><a href="/welcome">Sign up</a></Button>
      </nav>
    </Wrap>
  </header>
);
