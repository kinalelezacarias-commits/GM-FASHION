import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Heart, Ruler, ShieldCheck, Truck, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { buildWhatsAppUrl, WhatsAppIcon } from '../components/WhatsAppButton';
import { formatPrice } from '../lib/format';
import type { ProductDTO } from '../types';

interface ProductDetailPageProps {
  slug: string;
  allProducts: ProductDTO[];
  wishlistIds: Set<number>;
  onToggleWishlist: (productId: number) => void;
  onAddToCart: (product: ProductDTO, size: string, color: string, quantity: number) => void;
  onNavigate: (path: string) => void;
}

export function ProductDetailPage({
  slug,
  allProducts,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [similar, setSimilar] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const found: ProductDTO | undefined =
          data?.product ?? allProducts.find((p) => p.slug === slug);
        if (found) {
          setProduct(found);
          setSelectedSize(found.sizes[0] ?? 'Único');
          setSelectedColor(found.colors[0]?.name ?? 'Padrão');
          setSelectedImageIdx(0);
          setQuantity(1);
          setSimilar(
            data?.similar ??
              allProducts.filter((p) => p.id !== found.id).slice(0, 4),
          );
        } else {
          setProduct(null);
        }
      })
      .catch(() => {
        if (!active) return;
        const fallback = allProducts.find((p) => p.slug === slug) ?? null;
        setProduct(fallback);
        if (fallback) {
          setSelectedSize(fallback.sizes[0] ?? 'Único');
          setSelectedColor(fallback.colors[0]?.name ?? 'Padrão');
          setSimilar(allProducts.filter((p) => p.id !== fallback.id).slice(0, 4));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, allProducts]);

  if (loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-20 lg:px-12 text-center text-sm text-[#5E5250]">
        A carregar detalhes da peça...
      </main>
    );
  }

  if (!product) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-24 text-center">
        <h1 className="font-serif-display text-4xl text-[#171515]">Peça não encontrada</h1>
        <button
          type="button"
          onClick={() => onNavigate('/colecao')}
          className="mt-6 bg-[#171515] px-7 py-3 text-xs font-medium text-[#FAF8F5]"
        >
          Voltar à coleção
        </button>
      </main>
    );
  }

  const hasPromo =
    product.promoPriceCents !== null && product.promoPriceCents < product.priceCents;
  const activePrice = hasPromo ? product.promoPriceCents! : product.priceCents;
  const images = product.images.length > 0 ? product.images : [''];
  const wishlisted = wishlistIds.has(product.id);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      setSelectedImageIdx((i) => (i + 1) % images.length);
    } else {
      setSelectedImageIdx((i) => (i - 1 + images.length) % images.length);
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10 lg:px-12 pb-24 lg:pb-12">
      <button
        type="button"
        onClick={() => onNavigate('/colecao')}
        className="mb-5 sm:mb-8 inline-flex min-h-[40px] items-center gap-2 text-xs text-[#5E5250] hover:text-[#171515] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Voltar à coleção</span>
      </button>

      <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Gallery with touch swipe */}
        <div className="lg:col-span-7 flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
          {images.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 sm:w-20 shrink-0 overflow-x-auto no-scrollbar">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`Ver imagem ${idx + 1}`}
                  className={`aspect-[3/4] w-16 shrink-0 sm:w-full overflow-hidden border transition-colors ${
                    selectedImageIdx === idx
                      ? 'border-[#C5A46D]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} vista ${idx + 1}`}
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#F6E6E2] touch-pan-y"
          >
            <SafeImage
              src={images[selectedImageIdx] ?? images[0]}
              alt={product.name}
              loading="eager"
              fetchPriority="high"
              className="h-full w-full object-cover object-top"
            />
            {images.length > 1 && (
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 sm:hidden">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Ir para foto ${idx + 1}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      selectedImageIdx === idx ? 'w-5 bg-[#FAF8F5]' : 'w-1.5 bg-[#FAF8F5]/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Purchase Module */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28 space-y-6">
            <div>
              <p className="text-[12px] tracking-[0.12em] text-[#987842]">
                {product.categoryName || 'GM FASHION'} · {product.collectionTag || 'Essência'}
              </p>
              <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl leading-tight text-[#171515]">
                {product.name}
              </h1>
              <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                <span className={`text-2xl ${hasPromo ? 'text-[#987842] font-semibold' : 'text-[#171515]'}`}>
                  {formatPrice(activePrice)}
                </span>
                {hasPromo && (
                  <span className="text-base text-[#5E5250] line-through">
                    {formatPrice(product.priceCents)}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-[#5E5250]">
                {product.stock > 6
                  ? `Em stock (${product.stock} unidades disponíveis)`
                  : product.stock > 0
                    ? `Últimas ${product.stock} unidades em stock`
                    : 'Momentaneamente esgotado'}
              </p>
            </div>

            <p className="text-[15px] leading-relaxed text-[#5E5250]">{product.description}</p>

            {/* Color selector */}
            <div>
              <p className="mb-2.5 text-xs font-medium text-[#171515]">
                Cor selecionada: <span className="font-normal text-[#5E5250]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    aria-label={c.name}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                      selectedColor === c.name
                        ? 'border-[#171515] scale-105 ring-1 ring-[#C5A46D] ring-offset-2 ring-offset-[#FBF2F0]'
                        : 'border-[#171515]/20 hover:border-[#171515]'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: c.hex }}
                      className="h-7 w-7 rounded-full border border-black/10"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-medium text-[#171515]">Tamanho</p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#987842] hover:text-[#171515] transition-colors"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Guia de tamanhos</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[48px] border px-3 py-2.5 text-xs font-medium transition-colors ${
                      selectedSize === s
                        ? 'border-[#171515] bg-[#171515] text-[#FAF8F5]'
                        : 'border-[#C5A46D]/45 bg-[#FAF8F5] text-[#171515] hover:border-[#171515]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-stretch gap-3 pt-2">
              <div className="inline-flex items-center border border-[#C5A46D]/50 bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-sm text-[#171515] hover:bg-[#FBF2F0]"
                >
                  −
                </button>
                <span className="w-8 text-center text-sm tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="px-3.5 py-3 text-sm text-[#171515] hover:bg-[#FBF2F0]"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                className="flex-1 bg-[#171515] py-3.5 text-xs font-medium tracking-[0.1em] text-[#FAF8F5] border border-[#C5A46D]/60 hover:bg-[#987842] transition-colors disabled:opacity-45"
              >
                {product.stock > 0 ? 'Adicionar ao saco' : 'Esgotado'}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Adicionar à lista de desejos"
                className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#C5A46D]/50 bg-[#FAF8F5] text-[#171515] hover:border-[#171515]"
              >
                <Heart
                  className={`h-4 w-4 ${wishlisted ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`}
                />
              </button>
            </div>

            <a
              href={buildWhatsAppUrl(
                `Olá GM FASHION! Tenho interesse na peça "${product.name}" (${formatPrice(activePrice)}), tamanho ${selectedSize}, cor ${selectedColor}. Está disponível?`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex w-full items-center justify-center gap-2.5 border border-[#25D366]/60 bg-[#FAF8F5] py-3 text-xs font-medium tracking-[0.06em] text-[#171515] hover:bg-[#25D366] hover:text-white transition-colors"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#25D366] group-hover:text-white transition-colors" />
              <span>Encomendar ou tirar dúvidas no WhatsApp</span>
            </a>

            {/* Expandable Product Information Sections */}
            <div className="divide-y divide-[#C5A46D]/25 border-y border-[#C5A46D]/25">
              <details open className="group py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium uppercase tracking-[0.08em] text-[#171515]">
                  <span>Descrição &amp; Detalhes</span>
                  <ChevronDown className="h-4 w-4 text-[#987842] transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#5E5250]">{product.description}</p>
              </details>

              <details className="group py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium uppercase tracking-[0.08em] text-[#171515]">
                  <span>Entrega &amp; Trocas</span>
                  <ChevronDown className="h-4 w-4 text-[#987842] transition-transform group-open:rotate-180" />
                </summary>
                <div className="mt-2.5 space-y-2.5 text-xs text-[#5E5250]">
                  <div className="flex items-center gap-2.5">
                    <Truck className="h-4 w-4 text-[#987842] shrink-0" />
                    <span>Entregas em Luanda e todo o país · Gratuito acima de 80 000 Kz.</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-[#987842] shrink-0" />
                    <span>Trocas e devoluções facilitadas em 30 dias.</span>
                  </div>
                </div>
              </details>

              {product.careNotes && (
                <details className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium uppercase tracking-[0.08em] text-[#171515]">
                    <span>Cuidados da Peça</span>
                    <ChevronDown className="h-4 w-4 text-[#987842] transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5E5250]">{product.careNotes}</p>
                </details>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Similar Products */}
      {similar.length > 0 && (
        <section className="mt-16 sm:mt-24 border-t border-[#C5A46D]/30 pt-10 sm:pt-16">
          <h2 className="mb-6 sm:mb-8 font-serif-display text-2xl sm:text-3xl text-[#171515]">
            Também vais adorar
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4 lg:gap-8">
            {similar.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                isWishlisted={wishlistIds.has(item.id)}
                onToggleWishlist={onToggleWishlist}
                onOpenProduct={(s) => onNavigate(`/produto/${s}`)}
                onQuickAdd={(p) =>
                  onAddToCart(p, p.sizes[0] ?? 'Único', p.colors[0]?.name ?? 'Padrão', 1)
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky mobile Buy Bar (sits right above MobileBottomNav) */}
      <div className="fixed inset-x-0 bottom-[62px] z-30 flex items-center justify-between gap-3 border-t border-[#C5A46D]/35 bg-[#FAF8F5]/96 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-[11px] text-[#5E5250]">{product.name}</p>
          <p className="text-sm font-semibold tabular-nums text-[#171515]">{formatPrice(activePrice)}</p>
        </div>
        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
          className="min-h-[44px] shrink-0 bg-[#171515] px-5 py-2.5 text-[11px] font-medium tracking-[0.08em] text-[#FAF8F5] disabled:opacity-45"
        >
          {product.stock > 0 ? 'Adicionar ao saco' : 'Esgotado'}
        </button>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#171515]/50"
            onClick={() => setSizeGuideOpen(false)}
          />
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto border border-[#C5A46D]/45 bg-[#FAF8F5] p-5 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E8D5D0] pb-4">
              <h2 className="font-serif-display text-2xl text-[#171515]">Guia de Tamanhos</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Fechar guia"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-xs text-[#5E5250]">
              Medidas aproximadas em centímetros (cm). Em caso de dúvida entre dois tamanhos, recomendamos escolher o maior para um caimento mais fluido.
            </p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#C5A46D]/40 text-[#987842]">
                    <th className="py-2 pr-3 font-medium">Tamanho</th>
                    <th className="py-2 px-3 font-medium">Peito</th>
                    <th className="py-2 px-3 font-medium">Cintura</th>
                    <th className="py-2 pl-3 font-medium">Anca</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D5D0] text-[#171515]">
                  {[
                    ['XS (34)', '80–84', '60–64', '86–90'],
                    ['S (36)', '84–88', '64–68', '90–94'],
                    ['M (38)', '88–92', '68–72', '94–98'],
                    ['L (40)', '92–97', '72–77', '98–103'],
                    ['XL (42)', '97–102', '77–82', '103–108'],
                  ].map((row) => (
                    <tr key={row[0]}>
                      <td className="py-2.5 pr-3 font-medium">{row[0]}</td>
                      <td className="py-2.5 px-3">{row[1]}</td>
                      <td className="py-2.5 px-3">{row[2]}</td>
                      <td className="py-2.5 pl-3">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
