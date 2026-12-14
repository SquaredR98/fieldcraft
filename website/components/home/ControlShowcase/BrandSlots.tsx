import type { HeaderSlotProps, NavigationSlotProps } from '@squaredr/fieldcraft/react';

/** Level 2's header: a brand of its own, with progress as dots. */
export function BrandHeader({ progress }: HeaderSlotProps) {
  const total = progress?.total ?? 0;
  const current = progress?.current ?? 0;
  return (
    <header className="fc-brand-header">
      <span className="fc-brand-header__mark" aria-hidden="true">
        Y
      </span>
      <span className="fc-brand-header__name">Your brand</span>
      {total > 0 && (
        <span className="fc-brand-header__dots" aria-label={`Step ${current} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} data-on={i < current ? '' : undefined} />
          ))}
        </span>
      )}
    </header>
  );
}

/** Level 2's buttons: a pill, in the brand's own words. */
export function BrandButtons({ navigation, labels, showBack, className }: NavigationSlotProps) {
  return (
    <div className={`fc-brand-buttons ${className ?? ''}`}>
      {showBack && navigation.canGoBack && (
        <button type="button" onClick={navigation.back} data-ghost="">
          {labels.back}
        </button>
      )}
      <button type="submit" disabled={navigation.isSubmitting}>
        {navigation.isSubmitting ? labels.submitting : navigation.isLast ? labels.submit : labels.next}
      </button>
    </div>
  );
}
