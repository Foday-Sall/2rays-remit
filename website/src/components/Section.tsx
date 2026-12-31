import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Wrap = ({ className, ...props }: ComponentProps<'div'>) => <div className={cn('mx-auto max-w-[1120px] px-5', className)} {...props} />;

export const Section = ({ className, soft, children, ...props }: ComponentProps<'section'> & { soft?: boolean }) => (
  <section className={cn('scroll-mt-[68px] py-[76px] min-[860px]:py-24', soft && 'bg-soft')} {...props}><Wrap className={className}>{children}</Wrap></section>
);

// Two halves side by side on a wide screen.
export const TWO = 'grid items-center gap-10 min-[860px]:grid-cols-2 [&>*]:min-w-0';
export const LEAD = 'mt-[18px] text-xl leading-[1.55]';
export const SMALL = 'text-[15px]';
