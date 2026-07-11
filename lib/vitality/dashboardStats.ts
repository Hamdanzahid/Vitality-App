import { tileStore } from '@/lib/tiles/tileStore'

/**
 * The home grid's live per-tile metrics, aggregated from what the sealed tiles
 * persisted through the bridge (weight / calories / activity). Reads go through
 * tileStore so the numbers come from wherever the tiles actually save —
 * localStorage by default, Supabase when configured. Every field is null when
 * that tile has no data yet, so a fresh fork still renders the pure poster.
 */
export interface DashboardTileStats {
  weightNowKg: number | null
  weightStartKg: number | null
  weightGoalKg: number | null
  /** 0–100: how much of the start → goal journey is covered. */
  goalPct: number | null
  kcalToday: number | null
  kcalGoal: number | null
  proteinGToday: number | null
  burnKcalToday: number | null
  waterMlToday: number | null
  waterGoalMl: number | null
  stepsToday: number | null
  stepsGoal: number | null
}

export const EMPTY_TILE_STATS: DashboardTileStats = {
  weightNowKg: null,
  weightStartKg: null,
  weightGoalKg: null,
  goalPct: null,
  kcalToday: null,
  kcalGoal: null,
  proteinGToday: null,
  burnKcalToday: null,
  waterMlToday: null,
  waterGoalMl: null,
  stepsToday: null,
  stepsGoal: null,
}

const num = (v: unknown): number | null => (typeof v === 'number' && isFinite(v) ? v : null)

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

/** Local calendar day as the tiles write it: YYYY-MM-DD. */
export function localDay(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export async function loadDashboardTileStats(userId: string): Promise<DashboardTileStats> {
  const [weight, calories, activity, hydration, steps] = await Promise.all(
    (['weight', 'calories', 'activity', 'hydration', 'steps'] as const).map((id) => tileStore.loadData(userId, id)),
  )
  const today = localDay()
  const stats: DashboardTileStats = { ...EMPTY_TILE_STATS }

  // weight: { unit, goalKg, entries: [{ d: 'YYYY-MM-DD', kg }] }
  const w = asRecord(weight)
  if (w && Array.isArray(w.entries)) {
    const entries = (w.entries as Array<Record<string, unknown>>)
      .filter((e) => typeof e?.d === 'string' && num(e.kg) != null)
      .sort((a, b) => String(a.d).localeCompare(String(b.d)))
    if (entries.length > 0) {
      stats.weightStartKg = num(entries[0].kg)
      stats.weightNowKg = num(entries[entries.length - 1].kg)
    }
    stats.weightGoalKg = num(w.goalKg)
    const { weightStartKg: start, weightNowKg: now, weightGoalKg: goal } = stats
    if (start != null && now != null && goal != null && start !== goal) {
      stats.goalPct = Math.max(0, Math.min(100, Math.round(((start - now) / (start - goal)) * 100)))
    }
  }

  // calories: { goal, days: { 'YYYY-MM-DD': [{ n, k, t }] } }
  const c = asRecord(calories)
  if (c) {
    stats.kcalGoal = num(c.goal)
    const days = asRecord(c.days)
    if (days) {
      const meals = Array.isArray(days[today]) ? (days[today] as Array<Record<string, unknown>>) : []
      stats.kcalToday = meals.reduce((sum, m) => sum + (num(m?.k) ?? 0), 0)
      stats.proteinGToday = meals.reduce((sum, m) => sum + (num(m?.p) ?? 0), 0)
    }
  }

  // activity: { profile, entries: [{ d, kcal, min, ... }] }
  const a = asRecord(activity)
  if (a && Array.isArray(a.entries)) {
    stats.burnKcalToday = (a.entries as Array<Record<string, unknown>>)
      .filter((e) => e?.d === today)
      .reduce((sum, e) => sum + (num(e?.kcal) ?? 0), 0)
  }

  // hydration: { goalMl, cupMl, days: { 'YYYY-MM-DD': [{ ml, t }] } }
  const h = asRecord(hydration)
  if (h) {
    stats.waterGoalMl = num(h.goalMl)
    const days = asRecord(h.days)
    if (days) {
      const pours = Array.isArray(days[today]) ? (days[today] as Array<Record<string, unknown>>) : []
      stats.waterMlToday = pours.reduce((sum, p) => sum + (num(p?.ml) ?? 0), 0)
    }
  }

  // steps: { goal, days: { 'YYYY-MM-DD': number } } — one whole-day total per date
  const st = asRecord(steps)
  if (st) {
    stats.stepsGoal = num(st.goal)
    const days = asRecord(st.days)
    if (days) stats.stepsToday = num(days[today])
  }

  return stats
}
