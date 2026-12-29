export type RiskLevel = 'low' | 'medium' | 'high';

/** One risk level per kind of personal detail. Cards read from this map. */
export const ITEM_RISK = {
  email: 'medium',
  phone: 'medium',
  identifier: 'medium',
  health: 'high',
  money: 'medium',
  cardLike: 'high',
} as const satisfies Record<string, RiskLevel>;

export function riskLabel(level: string | undefined): string {
  const value = (level ?? '').toLowerCase();
  if (value.includes('high')) return 'High risk';
  if (value.includes('medium')) return 'Medium risk';
  if (value.includes('low')) return 'Low risk';
  return level?.trim() || '';
}

export function normalizeRisk(level: string | undefined): RiskLevel | null {
  const value = (level ?? '').toLowerCase();
  if (value.includes('high')) return 'high';
  if (value.includes('medium')) return 'medium';
  if (value.includes('low')) return 'low';
  return null;
}

export function identifierRisk(hasEmailOrPhone: boolean): RiskLevel {
  return hasEmailOrPhone ? ITEM_RISK.identifier : 'low';
}
