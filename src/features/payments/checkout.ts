import { Order, PaymentMethod, PaymentMethodGroup } from '../../shared/types/payment';

/** How a pending order is paid, read from its checkout. */
export type PayView =
  /** Scan a QRIS code with any bank or e-wallet app. */
  | { kind: 'qr'; image: string }
  /** An e-wallet on a computer: scan its code with the phone. */
  | { kind: 'wallet_qr'; image: string }
  /** An e-wallet on a phone: open its app. */
  | { kind: 'wallet'; deeplink: string }
  /** Transfer to a bank's virtual account. */
  | { kind: 'va'; bank: string; number: string }
  /** Pay a Mandiri bill. */
  | { kind: 'bill'; billerCode: string; billKey: string }
  /** Pay on the provider's page (cards). */
  | { kind: 'redirect'; url: string };

/** What the pay screen shows for an order, or null when it carries nothing to pay with. */
export function payView(order: Order, onPhone: boolean): PayView | null {
  const c = order.checkout;
  if (!c) return null;
  if (c.redirect_url) return { kind: 'redirect', url: c.redirect_url };
  if (c.biller_code && c.bill_key) return { kind: 'bill', billerCode: c.biller_code, billKey: c.bill_key };
  if (c.va_number) return { kind: 'va', bank: c.bank ?? '', number: c.va_number };
  if (c.deeplink) {
    return !onPhone && c.qr_image_url
      ? { kind: 'wallet_qr', image: c.qr_image_url }
      : { kind: 'wallet', deeplink: c.deeplink };
  }
  if (c.qr_image_url) return { kind: 'qr', image: c.qr_image_url };
  return null;
}

const BANKS: Record<string, { name: string; app: string; open: string }> = {
  bca: { name: 'BCA', app: 'BCA mobile', open: 'Open BCA mobile, then m-Transfer → BCA Virtual Account.' },
  bni: { name: 'BNI', app: 'BNI Mobile Banking', open: 'Open BNI Mobile Banking, then Transfer → Virtual Account Billing.' },
  bri: { name: 'BRI', app: 'BRImo', open: 'Open BRImo, then BRIVA.' },
  permata: { name: 'Permata', app: 'PermataMobile X', open: 'Open PermataMobile X, then Pay Bills → Virtual Account.' },
  mandiri: { name: 'Mandiri', app: "Livin'", open: "Open Livin' by Mandiri, then Bayar → E-commerce." },
};

/** A bank's name from its checkout code: "bca" → "BCA". */
export function bankName(bank: string): string {
  return BANKS[bank]?.name ?? bank.toUpperCase();
}

/** The steps to pay a virtual account or a Mandiri bill in the bank's app. */
export function howToPay(view: Extract<PayView, { kind: 'va' | 'bill' }>): { title: string; steps: string[] } {
  if (view.kind === 'bill') {
    const mandiri = BANKS.mandiri;
    return {
      title: `How to pay with ${mandiri.app}`,
      steps: [mandiri.open, `Search the company code ${view.billerCode} (Midtrans).`, 'Enter the bill key, check the amount, confirm.'],
    };
  }
  const bank = BANKS[view.bank];
  return {
    title: bank ? `How to pay with ${bank.app}` : 'How to pay',
    steps: [
      bank?.open ?? "Open your bank's app and choose a transfer to a virtual account.",
      'Paste the number above and check the amount.',
      "Confirm. We'll pick it up in a minute.",
    ],
  };
}

/** "8277081234567890" → "8277 0812 3456 7890", easier to read out and check. */
export function groupDigits(value: string): string {
  return value.replace(/\s+/g, '').replace(/(.{4})(?=.)/g, '$1 ');
}

const GROUP_TITLES: Record<PaymentMethodGroup, string> = {
  qris: 'QRIS',
  ewallet: 'E-wallet',
  va: 'Bank transfer (virtual account)',
  card: 'Card',
  store: 'Store',
};

/** A line under a method's name, said once for its whole group. */
export const GROUP_HINTS: Partial<Record<PaymentMethodGroup, string>> = {
  qris: 'Scan with any bank or e-wallet app',
  card: 'Visa, Mastercard, JCB',
};

export interface MethodSection {
  group: PaymentMethodGroup;
  title: string;
  methods: PaymentMethod[];
}

/** The methods under their group, groups in the order the server first lists them. */
export function methodSections(methods: PaymentMethod[]): MethodSection[] {
  const sections: MethodSection[] = [];
  for (const method of methods) {
    const section = sections.find((s) => s.group === method.group);
    if (section) section.methods.push(method);
    else sections.push({ group: method.group, title: GROUP_TITLES[method.group], methods: [method] });
  }
  return sections;
}
