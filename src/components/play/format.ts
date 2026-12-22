import type { AppLocale } from '@/i18n/archetypes';
import { moneyLocale } from '@/i18n/uiCatalog';

export type T = (key: string, params?: Record<string, string | number>) => string;

export function money(n: number, locale: AppLocale) {
  return n.toLocaleString(moneyLocale(locale), {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  });
}

/** Weeks left until close / ship (ceil of remaining duration). */
export function weeksLeft(durationWeeks: number, progress: number) {
  return Math.max(0, Math.ceil(durationWeeks * (1 - Math.min(100, progress) / 100)));
}

function labelOr(t: T, key: string, fallback: string) {
  const label = t(key);
  return label === key ? fallback : label;
}

export const roleLabel = (t: T, role: string) => labelOr(t, `roles.${role}`, role);
export const statusLabel = (t: T, status: string) => labelOr(t, `status.${status}`, status);

/** Industry terms stay in English in every locale. */
const FIELD_LABELS: Record<string, string> = {
  ecommerce: 'E-commerce',
  fintech: 'FinTech',
  healthtech: 'HealthTech',
  gaming: 'Gaming',
  enterprise_b2b: 'Enterprise B2B',
  general_b2b: 'B2B',
  frontend: 'Frontend',
  backend: 'Backend',
  mobile: 'Mobile',
  data_ai: 'Data / AI',
};
export const fieldLabel = (id: string | undefined) => (id ? (FIELD_LABELS[id] ?? id) : '');
