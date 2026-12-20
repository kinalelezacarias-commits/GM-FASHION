import { useState, type FormEvent } from 'react';
import { CheckCircle2, ChevronDown, Tag } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import {
  DELIVERY_OPTIONS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  formatPrice,
  PAYMENT_OPTIONS,
} from '../lib/format';
import { buildWhatsAppUrl, WhatsAppIcon } from '../components/WhatsAppButton';
import { SafeImage } from '../components/SafeImage';
import type { AddressDTO, CartItem, OrderDTO, UserProfileDTO } from '../types';

interface CheckoutPageProps {
  items: CartItem[];
  user: UserProfileDTO | null;
  savedAddresses: AddressDTO[];
  onOrderSuccess: (order: OrderDTO) => void;
  onNavigate: (path: string) => void;
}

export function CheckoutPage({
  items,
  user,
  savedAddresses,
  onOrderSuccess,
  onNavigate,
}: CheckoutPageProps) {
  const defaultAddr = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];

  const [customerName, setCustomerName] = useState(defaultAddr?.recipientName || user?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(defaultAddr?.phone || user?.phone || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');
  const [country, setCountry] = useState(defaultAddr?.country || 'Angola');
  const [deliveryMethod, setDeliveryMethod] = useState<'normal' | 'expresso' | 'boutique'>('normal');
  const [paymentMethod, setPaymentMethod] = useState<'multicaixa_express' | 'iban' | 'referencia' | 'entrega'>('multicaixa_express');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number; discountCents: number } | null>(null);
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDTO | null>(null);

  const subtotal = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
  const discountCents = appliedCoupon?.discountCents ?? 0;
  const afterDiscount = Math.max(0, subtotal - discountCents);
  const shippingCents =
    deliveryMethod === 'normal'
      ? afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : 350_000
      : deliveryMethod === 'expresso'
        ? 650_000
        : 0;
  const total = afterDiscount + shippingCents;

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await fetch('/api/discount-codes/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotalCents: subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || 'Código inválido.');
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon(data);
    } catch {
      setCouponError('Não foi possível validar o código.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: {
          recipientName: customerName.trim(),
          street: street.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          country: country.trim() || 'Angola',
          phone: customerPhone.trim(),
        },
        deliveryMethod,
        paymentMethod,
        discountCode: appliedCoupon?.code ?? null,
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        })),
      };

      const res = user
        ? await authFetch('/api/orders', { method: 'POST', body: JSON.stringify(payload) })
        : await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível concluir a encomenda.');

      setConfirmedOrder(data.order);
      onOrderSuccess(data.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao finalizar encomenda.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-20 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#C5A46D] stroke-[1.4]" />
        <p className="mt-4 text-xs tracking-[0.14em] text-[#987842]">Encomenda Confirmada</p>
        <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[#171515]">
          Obrigada pela tua preferência
        </h1>
        <p className="mt-3 text-sm text-[#5E5250]">
          A tua encomenda <strong className="text-[#171515] tabular-nums">{confirmedOrder.orderNumber}</strong> está a ser preparada com todo o cuidado pela equipa GM FASHION.
        </p>

        <div className="mt-8 border border-[#C5A46D]/40 bg-[#FAF8F5] p-4 sm:p-6 text-left space-y-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#5E5250]">Número da encomenda</span>
            <span className="font-medium tabular-nums">{confirmedOrder.orderNumber}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#5E5250]">Código de rastreio</span>
            <span className="font-medium tabular-nums text-[#987842]">
              {confirmedOrder.trackingCode || 'Em emissão'}
            </span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#5E5250]">Email de confirmação</span>
            <span className="break-all">{confirmedOrder.customerEmail}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-[#E8D5D0] pt-3 font-semibold">
            <span>Total pago / a pagar</span>
            <span className="tabular-nums">{formatPrice(confirmedOrder.totalCents)}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3 sm:gap-4">
          <a
            href={buildWhatsAppUrl(
              `Olá GM FASHION! Acabei de realizar a encomenda ${confirmedOrder.orderNumber} no valor de ${formatPrice(confirmedOrder.totalCents)}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full sm:w-auto min-h-[46px] items-center justify-center gap-2 bg-[#25D366] px-6 py-3 text-xs font-medium text-white hover:opacity-90"
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0" />
            <span>Enviar comprovativo no WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => onNavigate('/conta?tab=encomendas')}
            className="w-full sm:w-auto min-h-[46px] bg-[#171515] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#FAF8F5]"
          >
            Acompanhar encomenda
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/colecao')}
            className="w-full sm:w-auto min-h-[46px] border border-[#171515] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#171515]"
          >
            Continuar a explorar
          </button>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-serif-display text-4xl text-[#171515]">O teu saco está vazio</h1>
        <p className="mt-3 text-sm text-[#5E5250]">Adiciona peças antes de prosseguir para o checkout.</p>
        <button
          type="button"
          onClick={() => onNavigate('/colecao')}
          className="mt-6 bg-[#171515] px-8 py-3 text-xs font-medium text-[#FAF8F5]"
        >
          Descobrir coleção
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-12">
      <div className="mb-6 sm:mb-10 border-b border-[#C5A46D]/30 pb-5 sm:pb-6">
        <p className="text-[12px] tracking-[0.14em] text-[#987842]">GM FASHION</p>
        <h1 className="mt-1 font-serif-display text-3xl sm:text-4xl text-[#171515]">Finalizar Encomenda</h1>
      </div>

      <details className="group mb-6 border border-[#C5A46D]/40 bg-[#FAF8F5] lg:hidden">
        <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-[#171515]">
          <span className="flex items-center gap-2">
            <span>Resumo do pedido ({items.reduce((s, i) => s + i.quantity, 0)})</span>
            <ChevronDown className="h-4 w-4 text-[#987842] transition-transform group-open:rotate-180" />
          </span>
          <span className="tabular-nums font-semibold">{formatPrice(total)}</span>
        </summary>
        <div className="border-t border-[#E8D5D0] px-4 py-3 space-y-3">
          <ul className="divide-y divide-[#E8D5D0]">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-3 py-2.5">
                <div className="h-14 w-12 shrink-0 overflow-hidden bg-[#F6E6E2]">
                  <SafeImage src={item.image} alt={item.name} className="h-full w-full object-cover object-top" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif-display text-sm text-[#171515]">{item.name}</p>
                  <p className="text-[11px] text-[#5E5250]">
                    {item.size} · {item.color} · Qtd {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-[#171515]">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="space-y-1.5 border-t border-[#E8D5D0] pt-2.5 text-xs text-[#5E5250]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between text-[#987842]">
                <span>Desconto</span>
                <span className="tabular-nums">−{formatPrice(discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Entrega</span>
              <span className="tabular-nums">{shippingCents === 0 ? 'Gratuito' : formatPrice(shippingCents)}</span>
            </div>
          </div>
        </div>
      </details>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 sm:gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-8 sm:space-y-10">
          {savedAddresses.length > 0 && (
            <div>
              <p className="mb-3 text-xs font-medium text-[#5E5250]">Preencher com morada guardada</p>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.recipientName);
                      setCustomerPhone(addr.phone);
                      setStreet(addr.street);
                      setCity(addr.city);
                      setPostalCode(addr.postalCode);
                      setCountry(addr.country);
                    }}
                    className="min-h-[40px] border border-[#C5A46D]/50 bg-[#FAF8F5] px-4 py-2 text-xs text-[#171515] hover:border-[#171515]"
                  >
                    {addr.label} — {addr.city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer details */}
          <section className="space-y-4">
            <h2 className="font-serif-display text-2xl text-[#171515]">01. Dados &amp; Morada de Entrega</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs text-[#5E5250]">Nome completo *</span>
                <input
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs text-[#5E5250]">Email *</span>
                <input
                  required
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs text-[#5E5250]">Telemóvel (WhatsApp) *</span>
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+244 9XX XXX XXX"
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs text-[#5E5250]">Endereço / Rua *</span>
                <input
                  required
                  autoComplete="street-address"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Bairro, rua, edifício ou casa"
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs text-[#5E5250]">Província / Cidade *</span>
                <input
                  required
                  autoComplete="address-level1"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Luanda"
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs text-[#5E5250]">Ponto de referência</span>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Ex: Próximo ao Belas Shopping"
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs text-[#5E5250]">País</span>
                <input
                  autoComplete="country-name"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full min-h-[46px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* Delivery */}
          <section className="space-y-4">
            <h2 className="font-serif-display text-2xl text-[#171515]">02. Método de Entrega</h2>
            <div className="space-y-2.5">
              {DELIVERY_OPTIONS.map((opt) => {
                const cost =
                  opt.id === 'normal'
                    ? afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS
                      ? 0
                      : 350_000
                    : opt.baseCents;
                return (
                  <label
                    key={opt.id}
                    className={`flex min-h-[52px] cursor-pointer flex-wrap sm:flex-nowrap items-center justify-between gap-2 border p-3.5 sm:p-4 transition-colors ${
                      deliveryMethod === opt.id
                        ? 'border-[#171515] bg-[#F6E6E2]'
                        : 'border-[#C5A46D]/35 bg-[#FAF8F5] hover:border-[#C5A46D]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="radio"
                        name="delivery"
                        checked={deliveryMethod === opt.id}
                        onChange={() => setDeliveryMethod(opt.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#171515]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#171515]">{opt.label}</p>
                        <p className="text-xs text-[#5E5250]">{opt.description}</p>
                      </div>
                    </div>
                    <span className="shrink-0 pl-7 sm:pl-0 text-sm font-medium tabular-nums text-[#171515]">
                      {cost === 0 ? 'Gratuito' : formatPrice(cost)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Payment */}
          <section className="space-y-4">
            <h2 className="font-serif-display text-2xl text-[#171515]">03. Método de Pagamento</h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex min-h-[52px] cursor-pointer items-start gap-3 border p-3.5 sm:p-4 transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-[#171515] bg-[#F6E6E2]'
                      : 'border-[#C5A46D]/35 bg-[#FAF8F5] hover:border-[#C5A46D]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#171515]"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#171515]">{opt.label}</p>
                    <p className="text-xs text-[#5E5250]">{opt.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="lg:sticky lg:top-28 border border-[#C5A46D]/40 bg-[#FAF8F5] p-4 sm:p-8 space-y-5 sm:space-y-6">
            <h2 className="font-serif-display text-2xl text-[#171515]">Resumo do Pedido</h2>

            <ul className="divide-y divide-[#E8D5D0]">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-3 py-3">
                  <div className="h-16 w-14 shrink-0 overflow-hidden bg-[#F6E6E2]">
                    <SafeImage src={item.image} alt={item.name} className="h-full w-full object-cover object-top" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-serif-display text-base text-[#171515]">{item.name}</p>
                    <p className="text-xs text-[#5E5250]">
                      {item.size} · {item.color} · Qtd {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs sm:text-sm tabular-nums text-[#171515]">
                    {formatPrice(item.unitPriceCents * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#5E5250]">
                <Tag className="h-3.5 w-3.5 text-[#987842]" />
                <span>Código promocional (ex: GM10)</span>
              </label>
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="GM10"
                  className="min-w-0 flex-1 min-h-[44px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-xs uppercase tracking-wider focus:border-[#C5A46D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="min-h-[44px] shrink-0 border border-[#171515] px-4 py-2 text-xs font-medium text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
                >
                  Aplicar
                </button>
              </div>
              {couponError && <p className="mt-1.5 text-xs text-red-700">{couponError}</p>}
              {appliedCoupon && (
                <p className="mt-1.5 text-xs text-[#987842]">
                  Código <strong>{appliedCoupon.code}</strong> aplicado (−{appliedCoupon.discountPercent}%).
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-[#E8D5D0] pt-4 text-sm">
              <div className="flex justify-between text-[#5E5250]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-[#987842]">
                  <span>Desconto</span>
                  <span className="tabular-nums">−{formatPrice(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5E5250]">
                <span>Entrega</span>
                <span className="tabular-nums">
                  {shippingCents === 0 ? 'Gratuito' : formatPrice(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#C5A46D]/40 pt-3 text-base font-semibold text-[#171515]">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(total)}</span>
              </div>
            </div>

            {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] bg-[#171515] px-4 py-3.5 text-xs font-medium tracking-[0.08em] text-[#FAF8F5] border border-[#C5A46D]/60 hover:bg-[#987842] transition-colors disabled:opacity-60"
            >
              {submitting ? 'A confirmar encomenda...' : `Confirmar encomenda · ${formatPrice(total)}`}
            </button>
          </div>
        </aside>
      </form>
    </main>
  );
}
