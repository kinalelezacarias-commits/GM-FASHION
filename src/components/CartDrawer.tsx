import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD_CENTS, formatPrice } from '../lib/format';
import { SafeImage } from './SafeImage';
import type { CartItem } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onCheckout: () => void;
}

const FREE_SHIPPING_THRESHOLD = FREE_SHIPPING_THRESHOLD_CENTS;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-[#171515]/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside
        aria-label="Saco de compras"
        className="relative flex h-full w-full max-w-md flex-col bg-[#FAF8F5] shadow-2xl border-l border-[#C5A46D]/30"
      >
        <div className="flex items-center justify-between border-b border-[#C5A46D]/25 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#987842]" />
            <h2 className="font-serif-display text-2xl text-[#171515]">O Teu Saco</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar saco"
            className="flex h-9 w-9 items-center justify-center text-[#5E5250] hover:text-[#171515]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-[#E8D5D0] bg-[#FBF2F0] px-6 py-3.5">
            <p className="text-xs text-[#5E5250]">
              {remaining === 0
                ? 'Parabéns! Tens envio standard gratuito.'
                : `Faltam ${formatPrice(remaining)} para envio standard gratuito.`}
            </p>
            <div className="mt-2 h-1 w-full bg-[#E8D5D0]">
              <div
                className="h-full gold-metallic-bg transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-9 w-9 text-[#C5A46D]/70 stroke-[1.2]" />
              <p className="mt-4 font-serif-display text-2xl text-[#171515]">
                O teu saco está vazio
              </p>
              <p className="mt-1.5 text-sm text-[#5E5250]">
                Descobre as nossas peças em seda, alfaiataria e acessórios dourados.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 border border-[#171515] px-6 py-2.5 text-xs font-medium tracking-[0.06em] text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
              >
                Continuar a explorar
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E8D5D0]">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-4">
                  <div className="h-24 w-20 shrink-0 overflow-hidden bg-[#F6E6E2]">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-serif-display text-[17px] leading-tight text-[#171515]">
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-[#5E5250]">
                          {item.size} · {item.color}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.key)}
                        aria-label={`Remover ${item.name}`}
                        className="text-[#5E5250] hover:text-[#171515]"
                      >
                        <Trash2 className="h-4 w-4 stroke-[1.5]" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <div className="inline-flex items-center border border-[#E8D5D0] bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Diminuir quantidade"
                          className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center text-[#171515] hover:bg-[#FBF2F0]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          disabled={item.quantity >= item.maxStock}
                          aria-label="Aumentar quantidade"
                          className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center text-[#171515] hover:bg-[#FBF2F0] disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-medium text-[#171515] tabular-nums">
                        {formatPrice(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#C5A46D]/30 bg-[#FBF2F0] px-5 sm:px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5E5250]">Subtotal</span>
              <span className="font-semibold text-[#171515] tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#5E5250]">
              Descontos e portes calculados no checkout.
            </p>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full min-h-[48px] bg-[#171515] py-3.5 text-xs font-medium tracking-[0.1em] text-[#FAF8F5] hover:bg-[#987842] transition-colors"
            >
              Finalizar encomenda
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
