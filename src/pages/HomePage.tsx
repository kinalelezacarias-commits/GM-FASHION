import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { formatPrice } from '../lib/format';
import type { CampaignDTO, CategoryDTO, ProductDTO } from '../types';

const HERO_FALLBACK = '/assets/aistudio/Fineza_f48ca4f2.jpeg';
const SECONDARY_FALLBACK = '/assets/aistudio/saias_90de76b4.jpeg';

interface HomePageProps {
  categories: CategoryDTO[];
  products: ProductDTO[];
  campaigns: CampaignDTO[];
  wishlistIds: Set<number>;
  onToggleWishlist: (productId: number) => void;
  onNavigate: (path: string) => void;
  onQuickAdd: (product: ProductDTO) => void;
}

export function HomePage({
  categories,
  products,
  campaigns,
  wishlistIds,
  onToggleWishlist,
  onNavigate,
  onQuickAdd,
}: HomePageProps) {
  const [selectedLookIdx, setSelectedLookIdx] = useState(0);

  const heroCampaign = campaigns[0];
  const secondaryCampaign = campaigns[1];
  const newArrivals = products.slice(0, 5);
  const featuredCategories = categories.filter((c) => c.isFeatured).slice(0, 5);

  const lookProducts = products.slice(0, 3);
  const activeLook = lookProducts[selectedLookIdx] ?? products[0];
  const companionPieces = products.filter((p) => p.id !== activeLook?.id).slice(0, 2);

  return (
    <main className="w-full">
      {/* 1. Split Editorial Hero — showcases the user's real portrait photos without cropping */}
      <section className="w-full bg-gradient-to-br from-[#FBF2F0] via-[#F6E6E2] to-[#F2EAE2] border-b border-[#C5A46D]/25">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-7 px-4 py-8 sm:gap-10 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:px-16 lg:py-16">
          <div className="lg:col-span-6 animate-fade-up">
            <p className="text-[11px] sm:text-[12px] font-medium tracking-[0.16em] text-[#987842]">
              GM FASHION · {heroCampaign?.badgeText || 'Nova Coleção'}
            </p>
            <h1
              className="mt-2.5 sm:mt-4 font-serif-display font-medium leading-[1.06] tracking-[0.02em] text-[#171515]"
              style={{ fontSize: 'clamp(2.05rem, 5.2vw, 4.5rem)', textWrap: 'balance' }}
            >
              A ELEGÂNCIA COMEÇA EM TI.
            </h1>
            <p className="mt-3.5 sm:mt-5 max-w-md text-[14px] sm:text-[15px] leading-relaxed text-[#5E5250]">
              A tua elegância, a tua essência. Vestidos florais, conjuntos elegantes, tops essenciais e saias em cetim disponíveis em Angola.
            </p>
            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/colecao')}
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 bg-[#171515] px-7 py-3.5 text-xs font-medium tracking-[0.12em] text-[#FAF8F5] border border-[#C5A46D]/60 hover:bg-[#987842] hover:border-[#987842] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Descobrir coleção</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/colecao/novidades')}
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center px-4 py-2.5 text-xs font-medium tracking-[0.08em] text-[#171515] border border-[#C5A46D]/45 sm:border-0 sm:border-b sm:border-[#C5A46D] hover:text-[#987842] transition-colors whitespace-nowrap shrink-0"
              >
                Explorar novidades
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-12 gap-2.5 sm:gap-4 items-stretch">
            <div className="col-span-7 overflow-hidden border border-[#C5A46D]/35 bg-[#FAF8F5] aspect-[3/4]">
              <SafeImage
                src={heroCampaign?.imageUrl || HERO_FALLBACK}
                alt="Destaque GM FASHION"
                loading="eager"
                fetchPriority="high"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="col-span-5 grid grid-rows-2 gap-2.5 sm:gap-4 min-h-0">
              <div className="overflow-hidden border border-[#C5A46D]/35 bg-[#FAF8F5] min-h-0">
                <SafeImage
                  src="/assets/aistudio/Fnz_a24024e7.jpeg"
                  alt="Conjunto Elegance Branco e Preto"
                  loading="eager"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div className="overflow-hidden border border-[#C5A46D]/35 bg-[#FAF8F5] min-h-0">
                <SafeImage
                  src="/assets/aistudio/ff_85282e7e.jpeg"
                  alt="Conjunto Top e Saia em Camadas"
                  loading="eager"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Coleções em Destaque */}
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-12 lg:py-20">
        <div className="mb-6 sm:mb-10 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] sm:text-[12px] tracking-[0.14em] text-[#987842]">Universo GM</p>
            <h2 className="mt-1 font-serif-display text-2xl sm:text-4xl text-[#171515]">
              Coleções em destaque
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/colecao')}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-[#171515] border-b border-[#C5A46D]/60 pb-1 hover:text-[#987842] transition-colors self-start sm:self-auto"
          >
            <span>Ver as {categories.length} categorias</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 lg:gap-6">
          {featuredCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate(`/colecao/${cat.slug}`)}
              className="group text-left flex flex-col"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F6E6E2] border border-[#C5A46D]/20">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171515]/65 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 font-serif-display text-lg sm:text-2xl leading-tight text-[#FAF8F5]">
                  {cat.name}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Novidades / Catálogo Real */}
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-12 lg:py-14">
        <div className="mb-6 sm:mb-10 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] sm:text-[12px] tracking-[0.14em] text-[#987842]">Chegadas recentes</p>
            <h2 className="mt-1 font-serif-display text-2xl sm:text-4xl text-[#171515]">
              Novidades &amp; Mais Vendidos
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/colecao')}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-[#171515] border-b border-[#C5A46D]/60 pb-1 hover:text-[#987842] transition-colors self-start sm:self-auto"
          >
            <span>Explorar toda a loja</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5 lg:gap-6">
          {newArrivals.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.has(product.id)}
              onToggleWishlist={onToggleWishlist}
              onOpenProduct={(slug) => onNavigate(`/produto/${slug}`)}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* 4. Seleção de Looks (Editorial Split) */}
      {activeLook && (
        <section className="my-10 sm:my-12 bg-[#F6E6E2] border-y border-[#C5A46D]/25">
          <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-16 lg:px-12 lg:py-20">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
              <div className="lg:col-span-6 relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto lg:min-h-[520px] overflow-hidden bg-[#E8D5D0] border border-[#C5A46D]/25">
                <SafeImage
                  src={activeLook.images[0]}
                  alt={activeLook.name}
                  className="h-full w-full object-cover object-center"
                />
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between gap-6 sm:gap-8 lg:pl-8">
                <div>
                  <p className="text-[11px] sm:text-[12px] tracking-[0.14em] text-[#987842]">Curadoria GM</p>
                  <h2 className="mt-1.5 font-serif-display text-3xl sm:text-5xl leading-[1.08] text-[#171515]">
                    Seleção de looks
                  </h2>
                  <p className="mt-3 sm:mt-4 max-w-md text-[14px] sm:text-[15px] leading-relaxed text-[#5E5250]">
                    Combinações femininas prontas para encomendar em Angola — com entrega em Luanda e províncias.
                  </p>

                  <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {lookProducts.map((lp, idx) => (
                      <button
                        key={lp.id}
                        type="button"
                        onClick={() => setSelectedLookIdx(idx)}
                        className={`min-h-[40px] whitespace-nowrap shrink-0 px-4 py-2 text-xs font-medium transition-colors border ${
                          selectedLookIdx === idx
                            ? 'bg-[#171515] text-[#FAF8F5] border-[#171515]'
                            : 'bg-transparent text-[#171515] border-[#C5A46D]/45 hover:border-[#171515]'
                        }`}
                      >
                        Look 0{idx + 1} · {lp.categoryName || 'Essência'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3.5 border-t border-[#C5A46D]/30 pt-5">
                  {[activeLook, ...companionPieces].map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b border-[#C5A46D]/20 pb-3.5 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-16 w-14 shrink-0 overflow-hidden bg-[#FAF8F5]">
                          <SafeImage
                            src={item.images[0]}
                            alt={item.name}
                            className="h-full w-full object-cover object-center"
                          />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/produto/${item.slug}`)}
                            className="line-clamp-1 block font-serif-display text-base sm:text-lg text-[#171515] hover:text-[#987842] transition-colors text-left"
                          >
                            {item.name}
                          </button>
                          <p className="text-xs text-[#5E5250] tabular-nums">
                            {formatPrice(item.promoPriceCents ?? item.priceCents)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        className="min-h-[38px] whitespace-nowrap shrink-0 border border-[#171515] px-3.5 sm:px-4 py-2 text-[11px] font-medium tracking-[0.04em] text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
                      >
                        Adicionar
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Campanha Especial */}
      <section className="mx-auto max-w-[1440px] px-4 pt-2 sm:px-6 sm:pt-4 lg:px-12">
        <div className="grid grid-cols-1 overflow-hidden border border-[#C5A46D]/35 bg-[#FAF8F5] lg:grid-cols-12">
          <div className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-12 lg:p-16">
            <p className="text-[11px] sm:text-[12px] tracking-[0.14em] text-[#987842]">
              {secondaryCampaign?.badgeText || 'Destaque da Boutique'}
            </p>
            <h2 className="mt-2.5 font-serif-display text-3xl sm:text-5xl leading-[1.08] text-[#171515]">
              {secondaryCampaign?.title || 'Saias em Cetim & Conjuntos Chic'}
            </h2>
            <p className="mt-3.5 max-w-lg text-[14px] sm:text-[15px] leading-relaxed text-[#5E5250]">
              {secondaryCampaign?.subtitle ||
                'Peças versáteis com caimento impecável e cores vibrantes para realçar a tua presença em qualquer ocasião.'}
            </p>
            <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    secondaryCampaign?.ctaCategorySlug
                      ? `/colecao/${secondaryCampaign.ctaCategorySlug}`
                      : '/colecao/saias',
                  )
                }
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2.5 gold-metallic-bg px-7 py-3.5 text-xs font-semibold tracking-[0.08em] text-[#171515] hover:opacity-90 transition-opacity"
              >
                <span>{secondaryCampaign?.ctaLabel || 'Ver saias em cetim'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[380px] bg-[#E8D5D0]">
            <SafeImage
              src={secondaryCampaign?.imageUrl || SECONDARY_FALLBACK}
              alt={secondaryCampaign?.title || 'Saias em cetim GM FASHION'}
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
