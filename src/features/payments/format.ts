import { ConsumableType, ProductKind } from '../../shared/types/monetization';
import { Order } from '../../shared/types/payment';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const grouped = (whole: number) => String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Money the Indonesian way: "Rp 20.000"; another currency as "USD 4,99". */
export function formatMoney(amount: number, currency: string): string {
  if (currency === 'IDR') return `Rp ${grouped(Math.round(amount))}`;
  const [whole, cents] = amount.toFixed(2).split('.');
  return `${currency} ${grouped(Number(whole))}${cents === '00' ? '' : `,${cents}`}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Time left to pay: "14:52", or "23:59:10" from an hour up; "0:00" once it ran out. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

/** "28 Nov". */
export function dayMonth(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "28 Nov 2027". */
export function fullDate(iso: string): string {
  return `${dayMonth(iso)} ${new Date(iso).getFullYear()}`;
}

/** "28 Nov, 21:14". */
export function dayMonthTime(iso: string): string {
  const d = new Date(iso);
  return `${dayMonth(iso)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "28 Nov 2027, 21:14". */
export function fullDateTime(iso: string): string {
  const d = new Date(iso);
  return `${fullDate(iso)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "November 2026". */
export function monthTitle(iso: string): string {
  const d = new Date(iso);
  return `${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** A run of days in words: "1 week", "1 month", "3 months", "1 year", "45 days". */
export function durationText(days: number): string {
  if (days === 7) return '1 week';
  if (days === 365) return '1 year';
  if (days % 30 === 0) return days === 30 ? '1 month' : `${days / 30} months`;
  return days === 1 ? '1 day' : `${days} days`;
}

/** How often a store subscription of a number of days renews: "Renews monthly". */
export function renewsText(days: number): string {
  if (days === 7) return 'Renews weekly';
  if (days === 30) return 'Renews monthly';
  if (days === 365) return 'Renews yearly';
  return `Renews every ${durationText(days)}`;
}

/** The short period after a renewing price: "/mo", "/yr", "/wk"; none for other lengths. */
export function perPeriod(days: number): string {
  if (days === 7) return '/wk';
  if (days === 30) return '/mo';
  if (days === 365) return '/yr';
  return '';
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Boost" / "Boosts", "Crush" / "Crushes". */
export function consumableWord(type: ConsumableType, n: number): string {
  return type === 'boost' ? (n === 1 ? 'Boost' : 'Boosts') : n === 1 ? 'Crush' : 'Crushes';
}

interface Sold {
  name: string;
  kind: ProductKind;
  plan_name?: string;
  days?: number;
  item_type?: ConsumableType;
  amount?: number;
}

/** What a product is, for people: "Premium, 1 year", "5 Boosts". */
export function productTitle(p: Sold): string {
  if (p.kind === 'subscription' && p.plan_name && p.days) return `${p.plan_name}, ${durationText(p.days)}`;
  if (p.kind === 'consumable' && p.item_type && p.amount) return `${p.amount} ${consumableWord(p.item_type, p.amount)}`;
  return p.name;
}

/** The payment methods, by code, as a receipt names them. */
const METHOD_LABELS: Record<string, string> = {
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  va_bca: 'BCA virtual account',
  va_bni: 'BNI virtual account',
  va_bri: 'BRI virtual account',
  va_permata: 'Permata virtual account',
  va_mandiri: 'Mandiri bill',
  card: 'Card',
  app_store: 'App Store',
  play_store: 'Google Play',
};

/** How an order was paid, for a receipt: "BCA virtual account"; a method added later reads as its code. */
export function methodLabel(code: string): string {
  return METHOD_LABELS[code] ?? code.replace(/_/g, ' ');
}

export interface MonthSection {
  title: string;
  data: Order[];
}

/** Orders (newest first) under the month they were made in. */
export function byMonth(orders: Order[]): MonthSection[] {
  const sections: MonthSection[] = [];
  for (const order of orders) {
    const title = monthTitle(order.created_at);
    const last = sections[sections.length - 1];
    if (last?.title === title) last.data.push(order);
    else sections.push({ title, data: [order] });
  }
  return sections;
}

/**
 * How much cheaper per day a longer option is than the base one, in whole
 * percent; 0 when it is not cheaper by at least 5%.
 */
export function savingPercent(base: { price: number; units: number }, option: { price: number; units: number }): number {
  if (base.units <= 0 || option.units <= 0 || base.price <= 0) return 0;
  const saving = 1 - option.price / option.units / (base.price / base.units);
  const percent = Math.round(saving * 100);
  return percent >= 5 ? percent : 0;
}
