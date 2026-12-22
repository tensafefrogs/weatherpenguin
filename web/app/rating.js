// When to ask for an App Store rating: a regular (used on 5 different days), just back on Today after looking at
// Tomorrow, in a launch where the weather loaded and nothing went wrong, and once per app version. iOS decides
// whether its prompt really appears (at most 3 times a year). The app keeps the days and the version it last asked
// in (app/ios: Rating.swift); a browser has neither, so the website never asks.

export const RATING_DAYS = 5;

/** known: what the app told us, { days: days used, asked: already asked in this version }, or null. */
export function shouldAsk(known, { back, loaded, failed }) {
  return Boolean(known && known.days >= RATING_DAYS && !known.asked && back && loaded && !failed);
}

/** Watches the pages scroll and calls onBack once they have rested on Today for a moment after showing Tomorrow. */
export class SwipeBack {
  constructor(onBack, restMs = 1000) {
    Object.assign(this, { onBack, restMs, seenTomorrow: false, timer: 0 });
  }

  /** position: 0 is Today, 1 is Tomorrow, in between is mid-swipe. */
  moved(position) {
    clearTimeout(this.timer);
    if (position > 0.95) this.seenTomorrow = true;
    if (!this.seenTomorrow || position > 0.05) return;
    this.timer = setTimeout(() => {
      this.seenTomorrow = false;
      this.onBack();
    }, this.restMs);
  }
}
