import { ItemCategory, ItemRarity, type ParsedItem } from '@/parser'
import { ModifierType } from '@/parser/modifiers'
import { createFilters, type CreateOptions } from '@/web/price-check/filters/create-item-filters'
import { calculatedStatToFilter } from '@/web/price-check/filters/create-stat-filters'
import type { FilterPreset } from '@/web/price-check/filters/interfaces'

export const JEWEL_SEARCH_PRESET = 'fork_jewel_search.preset'

export function createJewelSearchPreset (
  item: ParsedItem,
  options: Omit<CreateOptions, 'exact'>
): FilterPreset | undefined {
  if (item.rarity !== ItemRarity.Rare || item.isUnidentified || (
    item.category !== ItemCategory.Jewel && item.category !== ItemCategory.AbyssJewel
  )) return

  const stats = item.statsByType
    .filter(({ type, stat }) => type === ModifierType.Explicit && stat.trade.ids[type]?.length)
    .map(stat => ({ ...calculatedStatToFilter(stat, 0, item), disabled: false }))
  if (!stats.length) return

  const filters = createFilters(item, { ...options, exact: true })
  if (filters.itemLevel) filters.itemLevel.disabled = true
  return { id: JEWEL_SEARCH_PRESET, filters, stats }
}
