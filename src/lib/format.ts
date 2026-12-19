export function formatPrice(cents: number): string {
  const kwanzas = Math.round(cents / 100);
  const formatted = new Intl.NumberFormat('pt-AO', {
    maximumFractionDigits: 0,
  }).format(kwanzas);
  return `${formatted} Kz`;
}

export function formatDatePt(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-AO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  confirmada: 'Confirmada',
  em_preparacao: 'Em preparação',
  enviada: 'Enviada',
  entregue: 'Entregue',
  cancelada: 'Cancelada',
};

export const FREE_SHIPPING_THRESHOLD_CENTS = 8_000_000; // 80 000 Kz

export const DELIVERY_OPTIONS = [
  {
    id: 'normal',
    label: 'Envio Standard — Luanda & Províncias (2–5 dias úteis)',
    description: 'Gratuito em encomendas acima de 80 000 Kz.',
    baseCents: 350_000, // 3 500 Kz
    freeAboveCents: FREE_SHIPPING_THRESHOLD_CENTS,
  },
  {
    id: 'expresso',
    label: 'Entrega Expresso — Luanda (Mesmo dia / 24h)',
    description: 'Entrega prioritária com contacto direto via WhatsApp.',
    baseCents: 650_000, // 6 500 Kz
    freeAboveCents: null,
  },
  {
    id: 'boutique',
    label: 'Levantamento na Boutique (Luanda)',
    description: 'Pronto em 24 horas em embalagem especial perfumada.',
    baseCents: 0,
    freeAboveCents: 0,
  },
] as const;

export const PAYMENT_OPTIONS = [
  { id: 'multicaixa_express', label: 'Multicaixa Express', description: 'Pagamento imediato pelo telemóvel.' },
  { id: 'iban', label: 'Transferência Bancária (IBAN)', description: 'Envio do comprovativo via WhatsApp.' },
  { id: 'referencia', label: 'Referência Multicaixa (ATM)', description: 'Referência gerada após confirmação.' },
  { id: 'entrega', label: 'Pagamento na Entrega', description: 'Pague diretamente ao receber em Luanda.' },
] as const;

export function safeImageUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/') ||
    trimmed.startsWith('/api/uploads/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return '';
}
