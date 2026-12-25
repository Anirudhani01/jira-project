import { Lock } from '../../components/icons';
import type { ReactNode } from 'react';

import { BubbleBackground } from '../../components/animate-ui/backgrounds/bubble';

import { AuthMarketingPanel } from './AuthMarketingPanel';

/** Blue bubble colours (as "r,g,b"), from the app's accent family. */
const BUBBLE_COLORS = {
  first: '37,99,235',
  second: '29,78,216',
  third: '59,130,246',
  fourth: '30,64,175',
  fifth: '96,165,250',
  sixth: '147,197,253',
};

/** Sign-in flows: one full-bleed blue scene with the form on a card (left on lg+) and the product
 * story beside it. The content sits inside the background so the mouse-follow bubble reacts
 * anywhere on the page; a navy scrim behind the card keeps the scene calm where people type. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <BubbleBackground
      interactive
      colors={BUBBLE_COLORS}
      className="isolate h-auto min-h-[calc(100dvh-3.5rem)] w-full from-[#0a1020] to-[#0f2547]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(10_16_32/0.25),rgb(10_16_32/0.6))] lg:bg-[linear-gradient(100deg,rgb(10_16_32/0.72)_0%,rgb(10_16_32/0.35)_45%,transparent_75%)]"
      />
      <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-10 px-4 py-8 sm:px-8 sm:py-10 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-16 lg:px-16 xl:gap-24">
        <div className="mx-auto w-full max-w-[460px] lg:mx-0">
          <div className="rounded-[14px] bg-surface px-6 py-8 text-fg shadow-[0_30px_80px_-20px_rgb(0_0_0/0.55),0_10px_24px_-12px_rgb(0_0_0/0.35)] sm:p-9">
            {children}
          </div>
          <p className="mt-4 flex items-center gap-2 px-1 text-xs text-white/70">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            Each organization’s data is kept separate from every other.
          </p>
        </div>
        <AuthMarketingPanel className="mx-auto w-full max-w-2xl lg:mx-0" />
      </div>
    </BubbleBackground>
  );
}
