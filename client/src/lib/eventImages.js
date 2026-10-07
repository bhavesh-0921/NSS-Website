/**
 * Event image slots — ONE image per surface, never one file stretched twice.
 *
 *   CARD   1200 x 750 px (16:10) — events directory tile. Rendered
 *          aspect-[16/10] object-cover centred. Same crop everywhere.
 *   BANNER 2400 x 900 px — detail-page hero. Rendered object-cover centred,
 *          aspect-[16/9] on phones, lg:aspect-[21/9] on desktop. Design with
 *          the centre 1600x600 px "safe zone" holding all text/logos; the
 *          left/right ~400 px are allowed to crop on wide screens and the
 *          top/bottom crop on phones.
 *   GALLERY 1600 px longest edge — lightbox shows these uncropped.
 *
 * Fallback chain keeps legacy events (only `image` set) working:
 *   card   = cardImage || image || placeholder
 *   banner = bannerImage || image || placeholder
 */
export const CARD_SPEC = { w: 1200, h: 750, ratio: '16:10', label: '1200 × 750 px (16:10)' };
export const BANNER_SPEC = { w: 2400, h: 900, ratio: '2400×900, safe centre 1600×600', label: '2400 × 900 px — keep text in centre 1600 × 600' };
export const FALLBACK_IMG = '/images/hero-welcome.jpg';

export function cardImageFor(event) {
  return event?.cardImage || event?.image || FALLBACK_IMG;
}

export function bannerImageFor(event) {
  return event?.bannerImage || event?.image || FALLBACK_IMG;
}
