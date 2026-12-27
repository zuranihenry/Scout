import type { Album, DiscogsReleaseDetail } from '../types';
import { albumListId } from './lists';

export type Carrier = 'vinyl7' | 'vinyl' | 'cdmini' | 'cd' | 'cassette' | 'none';

const SIZES = ['lp', '12"', '10"'];
const VINYL = ['vinyl', ...SIZES];
const CD = ['cd', 'cdr', 'sacd'];

function namesIn(format: string[]): (name: string) => boolean {
  const names = format.map((f) => f.toLowerCase());
  return (name) => names.includes(name);
}

/** The carriers of a release in the order Discogs names them, one for each kind. */
function carriersOf(format: string[]): Carrier[] {
  const has = namesIn(format);
  const at = (kind: string[]) => format.findIndex((f) => kind.includes(f.toLowerCase()));
  // An LP that comes with a 7" stays an LP
  const single = has('vinyl') && has('7"') && !SIZES.some(has);
  const found: [number, Carrier][] = [
    [at(VINYL), single ? 'vinyl7' : 'vinyl'],
    [at(CD), has('cd') && has('mini') ? 'cdmini' : 'cd'],
    [at(['cassette']), 'cassette'],
  ];
  return found.filter(([index]) => index >= 0).sort((a, b) => a[0] - b[0]).map(([, carrier]) => carrier);
}

/** The carrier drawn behind the cover. */
export function carrierOf(format: string[]): Carrier {
  return carriersOf(format)[0] ?? 'none';
}

/** Short format for the box next to the artist, like "LP", "2×LP" or "LP+CD". */
export function formatLabel(format: string[], qty?: number): string | null {
  const has = namesIn(format);
  const labels = carriersOf(format).slice(0, 2).map((carrier) => {
    switch (carrier) {
      case 'vinyl7': return '7"';
      case 'vinyl': return ['LP', '12"', '10"'].find((size) => has(size.toLowerCase())) ?? 'Vinyl';
      case 'cdmini': return 'CD';
      case 'cd': return has('sacd') ? 'SACD' : 'CD';
      default: return 'Cass';
    }
  });
  if (labels.length === 0) return format[0] ?? null;
  const label = labels.join('+');
  return qty && qty > 1 ? `${qty}×${label}` : label;
}

/** The format the way a screen reader should say it. */
export function formatSpoken(format: string[]): string {
  switch (carrierOf(format)) {
    case 'vinyl7': return '7 inch vinyl';
    case 'vinyl': return 'vinyl LP';
    case 'cdmini': return 'mini CD';
    case 'cd': return 'CD';
    case 'cassette': return 'cassette';
    default: return formatLabel(format) ?? '';
  }
}

/** A tracker's media name, shortened to fit the format box. */
export function mediaLabel(media: string): string {
  return media === 'Cassette' ? 'Cass' : media;
}

export function isUnofficial(format: string[]): boolean {
  return format.some((f) => f.toLowerCase().includes('unofficial'));
}

/** How many discs or tapes the release has, when it's more than one. */
export function carrierQty(detail: DiscogsReleaseDetail | null): number | undefined {
  const carrier = detail?.formats.find((f) => ['Vinyl', 'CD', 'CDr', 'SACD', 'Cassette'].includes(f.name));
  const qty = parseInt(carrier?.qty ?? '', 10);
  return qty > 1 ? qty : undefined;
}

/** Albums that look the same in their list, so they need the catalog number to tell them apart. */
export function duplicateIds(albums: Album[]): Set<string> {
  const groups = new Map<string, string[]>();
  for (const album of albums) {
    const key = [albumListId(album), album.artist, album.title, formatLabel(album.format, album.formatQty)].join('\n');
    groups.set(key, [...(groups.get(key) ?? []), album.id]);
  }
  return new Set([...groups.values()].filter((ids) => ids.length > 1).flat());
}
