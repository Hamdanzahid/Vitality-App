import type { ReactNode } from 'react'
import type { TileSize } from './tileSkin'
import type { DashboardTileStats } from '@/lib/vitality/dashboardStats'

/**
 * The wellness dashboard's two apps: Weight (daily weigh-ins, the journey from
 * start to goal) and Calories (today's intake, with photo-based AI estimation).
 * This registry is the static source of truth for each one: its index, label,
 * glyph, the bespoke animated orb art, the animation data-attributes, and a
 * default size.
 *
 * The art SVGs use the default preserveAspectRatio (meet), so they scale without
 * distortion as a tile is resized; the orb animation in veeTilesAnim.ts reads
 * path geometry in viewBox coordinates, so the living orbs keep tracking their
 * path at any tile size.
 */

export type CoreTileId = 'overview' | 'weight' | 'calories' | 'activity' | 'hydration' | 'steps'

/** A single live metric to surface on a tile (current kg, kcal today). */
export interface CoreStat {
  value: string
  unit: string
}

export interface CoreTile {
  id: CoreTileId
  href: string
  /** Corner index label, e.g. "01". */
  index: string
  /** Bottom-left tile title. */
  label: string
  /** Extra tile classes: 'live' = graph tile (metric on the title baseline),
   *  'fin' = gold accent. */
  variant?: string
  /** Animation hooks consumed by veeTilesAnim.ts. */
  orb?: { mode?: string; roam?: string; pt?: string }
  /** The top-right glyph. */
  glyph: ReactNode
  /** The animated orb art layer (the .art SVG contents). */
  art: ReactNode
  /** Default size on a fresh dashboard. */
  defaultSize: TileSize
  /** Resolve this tile's one glanceable live stat, or null to show none. */
  stat?: (stats: DashboardTileStats) => CoreStat | null
}

export const CORE_TILES: Record<CoreTileId, CoreTile> = {
  overview: {
    id: 'overview',
    href: '/app/starter',
    index: '01',
    label: 'Overview',
    variant: 'live',
    orb: { mode: 'wander' },
    defaultSize: 'band',
    // Ring with three nodes: the three streams (weight, fuel, activity) as one.
    glyph: (
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <circle r="8.5" />
        <circle cx="0" cy="-8.5" r="1.7" fill="currentColor" stroke="none" />
        <circle cx="-7.4" cy="4.25" r="1.7" fill="currentColor" stroke="none" />
        <circle cx="7.4" cy="4.25" r="1.7" fill="currentColor" stroke="none" />
      </svg>
    ),
    // A constellation: the three streams as haloed stars strung on one line,
    // angular like a star map. Held in the top third of the band so it clears
    // the bottom-left label (which starts at viewBox-y 68). The orb rides the
    // line and its star halos.
    art: (
      <svg className="art" viewBox="0 0 658 118">
        <path className="mot" d="M30 44 L150 26 L300 42 L450 22 L620 34" />
        <circle className="motd" cx="150" cy="26" r="7" />
        <circle className="motd" cx="300" cy="42" r="7" />
        <circle className="motd" cx="450" cy="22" r="7" />
        <g className="orb"><circle className="glow" r="9" /><circle className="node" r="3.4" /></g>
      </svg>
    ),
    stat: (s) =>
      s.goalPct != null ? { value: String(s.goalPct), unit: '% to goal' } : null,
  },
  weight: {
    id: 'weight',
    href: '/app/starter',
    index: '02',
    label: 'Weight',
    variant: 'live',
    orb: { mode: 'wander' },
    defaultSize: 'big',
    // Scale glyph: a balance beam reading.
    glyph: (
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="-9" y="-8" width="18" height="16" rx="3.5" />
        <path d="M-4.5 -3.5 A5.5 5.5 0 0 1 4.5 -3.5" />
        <line x1="0" y1="-8" x2="1.8" y2="-4.6" />
      </svg>
    ),
    // A gently DESCENDING trend line — on this dashboard, down is the win.
    art: (
      <svg className="art" viewBox="0 0 434 250">
        <path className="mot" d="M40 78 L120 92 L188 86 L262 118 L330 132 L398 160" />
        <path className="motd" d="M40 170 L398 170" />
        <g className="orb"><circle className="glow" r="10" /><circle className="node" r="3.4" /></g>
      </svg>
    ),
    stat: (s) =>
      s.weightNowKg != null ? { value: s.weightNowKg.toFixed(1), unit: 'kg' } : null,
  },
  calories: {
    id: 'calories',
    href: '/app/starter',
    index: '03',
    label: 'Calories',
    orb: { mode: 'still', roam: 'ring', pt: '217,124' },
    defaultSize: 'big',
    // Flame glyph, kept from the old Fuel voice.
    glyph: (
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M0 -10 C0 -10 -7 -2 -7 3 a7 7 0 0 0 14 0 C7 -2 0 -10 0 -10 Z" />
      </svg>
    ),
    // An orbital system: the budget as the ring the orb patrols, crossed by
    // two tilted ellipse orbits — energy in motion around a quiet centre.
    art: (
      <svg className="art" viewBox="0 0 434 250">
        <circle className="mot" cx="217" cy="124" r="58" />
        <ellipse className="motd" cx="217" cy="124" rx="98" ry="32" transform="rotate(-22 217 124)" />
        <ellipse className="motd" cx="217" cy="124" rx="98" ry="32" transform="rotate(22 217 124)" />
        <circle className="motd" cx="217" cy="124" r="16" />
        <g className="orb"><circle className="glow" r="11" /><circle className="node" r="3.4" /></g>
      </svg>
    ),
    stat: (s) =>
      s.kcalToday != null
        ? { value: s.kcalToday.toLocaleString('en-US'), unit: 'kcal' }
        : null,
  },
  activity: {
    id: 'activity',
    href: '/app/starter',
    index: '04',
    label: 'Activity',
    variant: 'live',
    orb: { mode: 'wander' },
    defaultSize: 'band',
    // Walking figure glyph.
    glyph: (
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="1.5" cy="-8" r="2.1" />
        <path d="M0.8 -4.5 L-0.8 0.5 L-4 7" />
        <path d="M-0.8 0.5 L2.5 3.5 L2.5 7.5" />
        <path d="M-2.5 -1 L0.8 -4.5 L4.5 -2.5" />
      </svg>
    ),
    // A heartbeat trace sweeping the band — two beats and a faint echo
    // top-right. Kept clear of the bottom-left label at any tile size.
    art: (
      <svg className="art" viewBox="0 0 658 118">
        <path className="mot" d="M30 62 H148 L166 50 L184 62 H232 L248 22 L264 88 L280 62 H414 L432 54 L450 62 H508 L522 34 L536 80 L550 62 H628" />
        <path className="motd" d="M556 22 H584 L592 16 L600 22 H628" />
        <g className="orb"><circle className="glow" r="9" /><circle className="node" r="3.4" /></g>
      </svg>
    ),
    stat: (s) =>
      s.burnKcalToday != null
        ? { value: s.burnKcalToday.toLocaleString('en-US'), unit: 'kcal' }
        : null,
  },
  hydration: {
    id: 'hydration',
    href: '/app/starter',
    index: '05',
    label: 'Hydration',
    variant: 'live',
    orb: { mode: 'wander' },
    defaultSize: 'band',
    // Water droplet glyph, with an inner highlight so it never reads as the
    // Calories flame.
    glyph: (
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M0 -10 C0 -10 -8 -1 -8 4 a8 8 0 0 0 16 0 C8 -1 0 -10 0 -10 Z" />
        <path d="M-3.5 4.5 a3.5 3.5 0 0 0 3 3" strokeWidth="1.1" opacity="0.7" />
      </svg>
    ),
    // A water surface: two offset wave lines the orb rides across the band.
    // Held in the top third so it clears the bottom-left label.
    art: (
      <svg className="art" viewBox="0 0 658 118">
        <path className="mot" d="M30 40 Q76 24 122 40 T214 40 T306 40 T398 40 T490 40 T582 40 T628 40" />
        <path className="motd" d="M30 54 Q76 40 122 54 T214 54 T306 54 T398 54 T490 54 T582 54 T628 54" />
        <g className="orb"><circle className="glow" r="9" /><circle className="node" r="3.4" /></g>
      </svg>
    ),
    stat: (s) =>
      s.waterMlToday != null ? { value: s.waterMlToday.toLocaleString('en-US'), unit: 'ml' } : null,
  },
  steps: {
    id: 'steps',
    href: '/app/starter',
    index: '06',
    label: 'Steps',
    variant: 'live',
    orb: { mode: 'wander' },
    defaultSize: 'band',
    // Staircase glyph — steps, literally.
    glyph: (
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-10 8 H-4 V2 H2 V-4 H8 V-9" />
      </svg>
    ),
    // Stepping stones the orb hops between, over a slow ascent line.
    art: (
      <svg className="art" viewBox="0 0 658 118">
        <path className="mot" d="M30 46 h36 M118 32 h36 M206 46 h36 M294 30 h36 M382 44 h36 M470 28 h36 M558 40 h36" />
        <path className="motd" d="M30 60 C230 56 430 46 628 34" />
        <g className="orb"><circle className="glow" r="9" /><circle className="node" r="3.4" /></g>
      </svg>
    ),
    stat: (s) =>
      s.stepsToday != null ? { value: s.stepsToday.toLocaleString('en-US'), unit: 'steps' } : null,
  },
}

export type HomeTileId = CoreTileId

/**
 * The home order: the Overview band leads as the holistic headline, Weight and
 * Calories sit side by side as 2x2 centrepieces, and Activity closes as a
 * full-width band at the foot. On the phone (2 cols) they stack.
 */
export const DEFAULT_HOME_ORDER: HomeTileId[] = ['overview', 'weight', 'calories', 'activity', 'hydration', 'steps']

/** Is this id one of the pre-installed core tiles? */
export function isCoreId(id: string): id is CoreTileId {
  return id in CORE_TILES
}

/** Is this id any home tile? */
export const isHomeId = (id: string): id is HomeTileId => isCoreId(id)

/** Default size for any home tile id. */
export function coreDefaultSize(id: HomeTileId): TileSize {
  return CORE_TILES[id].defaultSize
}
