import { Heart } from 'lucide-react';
import { formatPrice } from '../lib/format';
import { SafeImage } from './SafeImage';
import type { ProductDTO } from '../types';

interface ProductCardProps {
  product: ProductDTO;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: ProductDTO) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenProduct,
  onQuickAdd,
}: ProductCardProps) {
  const hasPromo =
    product.promoPriceCents !== null && product.promoPriceCents < product.priceCents;
  const displayPrice = hasPromo ? product.promoPriceCents! : product.priceCents;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F6E6E2]">
        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-[#C5A46D]"
        >
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Quiet top-left text marker (max 1 subtle label, zero pill clutter) */}
        {(hasPromo || product.isNew || product.stock <= 0) && (
          <span className="pointer-events-none absolute left-2 top-2 sm:left-3 sm:top-3 bg-[#FAF8F5]/92 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-medium tracking-[0.04em] text-[#171515]">
            {product.stock <= 0 ? 'Esgotado' : hasPromo ? 'Promoção' : 'Novidade'}
          </span>
        )}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          className="absolute right-2 top-2 sm:right-3 sm:top-3 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#FAF8F5]/90 text-[#171515] hover:bg-[#FAF8F5] transition-colors"
        >
          <Heart
            className={`h-4 w-4 stroke-[1.5] ${
              isWishlisted ? 'fill-[#C5A46D] text-[#C5A46D]' : ''
            }`}
          />
        </button>

        {/* Quick-add hover bar (desktop) */}
        {product.stock > 0 && (
          <div className="hidden lg:block absolute inset-x-0 bottom-0 translate-y-full bg-[#171515]/88 backdrop-blur-sm transition-transform duration-200 ease-out group-hover:translate-y-0">
            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              className="w-full py-3 text-center text-xs font-medium tracking-[0.08em] text-[#FAF8F5] hover:text-[#E0C387] transition-colors"
            >
              Adicionar ao saco · {product.sizes[0] ?? 'Único'}
            </button>
          </div>
        )}
      </div>

      {/* Unboxed clean metadata */}
      <div className="mt-2.5 sm:mt-3.5 flex flex-1 flex-col justify-between gap-1.5">
        <div>
          <p className="text-[11px] sm:text-[12px] text-[#5E5250] truncate">
            {product.categoryName || product.collectionTag || 'GM Fashion'}
          </p>
          <button
            type="button"
            onClick={() => onOpenProduct(product.slug)}
            className="mt-0.5 block text-left font-serif-display text-[15px] sm:text-[18px] lg:text-[19px] font-medium leading-snug text-[#171515] hover:text-[#987842] transition-colors line-clamp-2"
          >
            {product.name}
          </button>
        </div>

        <div className="space-y-2 pt-0.5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums text-[12px] sm:text-[14px]">
              <span className={hasPromo ? 'font-semibold text-[#987842]' : 'font-medium text-[#171515]'}>
                {formatPrice(displayPrice)}
              </span>
              {hasPromo && (
                <span className="text-[10px] sm:text-[12px] text-[#5E5250] line-through">
                  {formatPrice(product.priceCents)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1" aria-label="Cores disponíveis">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  style={{ backgroundColor: c.hex }}
                  className="h-2.5 w-2.5 rounded-full border border-[#171515]/15"
                />
              ))}
            </div>
          </div>

          {product.stock > 0 && (
            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              className="lg:hidden w-full min-h-[38px] border border-[#171515]/80 bg-[#FAF8F5] px-2 py-1.5 text-[11px] font-medium tracking-[0.04em] text-[#171515] active:bg-[#171515] active:text-[#FAF8F5] transition-colors"
            >
              Adicionar ao saco
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
