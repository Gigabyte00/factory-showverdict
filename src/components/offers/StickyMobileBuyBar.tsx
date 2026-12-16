'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StickyMobileBuyBarProps {
  productName: string;
  price?: string;
  rating?: number;
  maxRating?: number;
  affiliateUrl: string;
  ctaLabel?: string;
  noticeFirst?: boolean;
}

/**
 * Mobile-only sticky bottom bar for review posts — surfaces the primary CTA after the user scrolls past the hero.
 * Appears after scrolling past 40% of the viewport height; hidden on desktop (md breakpoint and up).
 * Carries sponsored/noopener attributes so it matches FTC/SEO guidance for affiliate links.
 */
export function StickyMobileBuyBar({
  productName,
  affiliateUrl,
  ctaLabel = 'Check Price',
  noticeFirst = false,
}: StickyMobileBuyBarProps) {
  // AMZ-2 sticky-buybar 2026-10-11: price/rating props are accepted but never rendered (Amazon Policies 2(b)/6(t)).
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      const threshold = window.innerHeight * 0.4;
      setVisible(window.scrollY > threshold);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!affiliateUrl) return null;

  return (
    <div
      data-sticky-buybar
      className={`md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur transition-transform duration-200 ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0)' }}
      aria-hidden={!visible}
    >
      {noticeFirst && (
        <p className="px-3 pt-2 text-sm text-foreground">We may earn a commission if you buy through this link.</p>
      )}
      <div className="flex items-center gap-3 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{productName}</div>
        </div>
        <Button asChild size="sm" className="shrink-0">
          <a data-placement="mobile-sticky" href={affiliateUrl} target="_blank" rel="noopener sponsored">
            {ctaLabel}
            <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
