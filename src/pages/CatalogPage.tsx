import { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import type { CategoryDTO, ProductDTO } from '../types';

interface CatalogPageProps {
  categories: CategoryDTO[];
  products: ProductDTO[];
  activeCategorySlug: string;
  initialSearch?: string;
  wishlistIds: Set<number>;
  onToggleWishlist: (productId: number) => void;
  onNavigate: (path: string) => void;
  onQuickAdd: (product: ProductDTO) => void;
}

export function CatalogPage({
  categories,
  products,
  activeCategorySlug,
  initialSearch = '',
  wishlistIds,
  onToggleWishlist,
  onNavigate,
  onQuickAdd,
}: CatalogPageProps) {
  const [search, setSearch] = useState(initialSearch);
  const [sizeFilter, setSizeFilter] = useState('');
  const [colorFilter, setColorFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(300000);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyPromo, setOnlyPromo] = useState(activeCategorySlug === 'promocoes');
  const [sort, setSort] = useState<'featured' | 'newest' | 'bestseller' | 'price_asc' | 'price_desc'>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    return Array.from(set);
  }, [products]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => p.colors.forEach((c) => map.set(c.name, c.hex)));
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const activeCategoryObj = categories.find((c) => c.slug === activeCategorySlug);
  const heading =
    activeCategorySlug === 'novidades'
      ? 'Novidades'
      : activeCategorySlug === 'mais-vendidos'
        ? 'Mais Vendidos'
        : activeCategorySlug === 'promocoes'
          ? 'Campanhas & Promoções'
          : activeCategoryObj?.name || 'Toda a Coleção';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategorySlug === 'novidades' && !p.isNew) return false;
      if (activeCategorySlug === 'mais-vendidos' && !p.isBestseller) return false;
      if (activeCategorySlug === 'promocoes' && !p.promoPriceCents) return false;
      if (
        activeCategorySlug &&
        !['todos', 'novidades', 'mais-vendidos', 'promocoes'].includes(activeCategorySlug) &&
        p.categorySlug !== activeCategorySlug
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.description} ${p.categoryName || ''} ${p.collectionTag || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (sizeFilter && !p.sizes.includes(sizeFilter)) return false;
      if (colorFilter && !p.colors.some((c) => c.name === colorFilter)) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyPromo && !p.promoPriceCents) return false;
      const effectivePrice = (p.promoPriceCents ?? p.priceCents) / 100;
      if (effectivePrice > maxPrice) return false;
      return true;
    });

    const sorted = [...list];
    if (sort === 'price_asc') {
      sorted.sort((a, b) => (a.promoPriceCents ?? a.priceCents) - (b.promoPriceCents ?? b.priceCents));
    } else if (sort === 'price_desc') {
      sorted.sort((a, b) => (b.promoPriceCents ?? b.priceCents) - (a.promoPriceCents ?? a.priceCents));
    } else if (sort === 'newest') {
      sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
    } else if (sort === 'bestseller') {
      sorted.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.id - a.id);
    } else {
      sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return sorted;
  }, [
    products,
    activeCategorySlug,
    search,
    sizeFilter,
    colorFilter,
    onlyInStock,
    onlyPromo,
    maxPrice,
    sort,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSizeFilter('');
    setColorFilter('');
    setMaxPrice(300000);
    setOnlyInStock(false);
    setOnlyPromo(false);
    onNavigate('/colecao');
  };

  const FiltersPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="font-serif-display text-lg text-[#171515] mb-3">Pesquisar</h3>
        <input
          type="search"
          inputMode="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nome ou tecido..."
          className="w-full min-h-[44px] border border-[#C5A46D]/40 bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm text-[#171515] placeholder:text-[#5E5250]/65 focus:border-[#C5A46D] focus:outline-none"
        />
      </div>

      {/* All 17 Women's Categories */}
      <div>
        <h3 className="font-serif-display text-lg text-[#171515] mb-3">Categorias</h3>
        <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              onNavigate('/colecao');
              setMobileFiltersOpen(false);
            }}
            className={`flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors ${
              !activeCategorySlug || activeCategorySlug === 'todos'
                ? 'font-semibold text-[#987842]'
                : 'text-[#5E5250] hover:text-[#171515]'
            }`}
          >
            <span>Todas as peças</span>
            <span className="text-xs tabular-nums">{products.length}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/colecao/novidades');
              setMobileFiltersOpen(false);
            }}
            className={`flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors ${
              activeCategorySlug === 'novidades'
                ? 'font-semibold text-[#987842]'
                : 'text-[#5E5250] hover:text-[#171515]'
            }`}
          >
            <span>Novidades</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('/colecao/promocoes');
              setMobileFiltersOpen(false);
            }}
            className={`flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors ${
              activeCategorySlug === 'promocoes'
                ? 'font-semibold text-[#987842]'
                : 'text-[#5E5250] hover:text-[#171515]'
            }`}
          >
            <span>Promoções</span>
          </button>
          <div className="my-2 border-t border-[#E8D5D0]" />
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                onNavigate(`/colecao/${cat.slug}`);
                setMobileFiltersOpen(false);
              }}
              className={`flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors ${
                activeCategorySlug === cat.slug
                  ? 'font-semibold text-[#987842]'
                  : 'text-[#5E5250] hover:text-[#171515]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs tabular-nums">{cat.productCount ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Size filter */}
      <div>
        <h3 className="font-serif-display text-lg text-[#171515] mb-3">Tamanho</h3>
        <div className="flex flex-wrap gap-2">
          {availableSizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSizeFilter(sizeFilter === s ? '' : s)}
              className={`min-w-[40px] border px-2.5 py-1.5 text-xs transition-colors ${
                sizeFilter === s
                  ? 'border-[#171515] bg-[#171515] text-[#FAF8F5]'
                  : 'border-[#C5A46D]/40 bg-[#FAF8F5] text-[#171515] hover:border-[#171515]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Color filter */}
      <div>
        <h3 className="font-serif-display text-lg text-[#171515] mb-3">Cor</h3>
        <div className="flex flex-wrap gap-2">
          {availableColors.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setColorFilter(colorFilter === c.name ? '' : c.name)}
              title={c.name}
              className={`inline-flex items-center gap-2 border px-2.5 py-1.5 text-xs transition-colors ${
                colorFilter === c.name
                  ? 'border-[#171515] bg-[#171515] text-[#FAF8F5]'
                  : 'border-[#C5A46D]/40 bg-[#FAF8F5] text-[#171515] hover:border-[#171515]'
              }`}
            >
              <span
                style={{ backgroundColor: c.hex }}
                className="h-3 w-3 rounded-full border border-black/15"
              />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-serif-display text-lg text-[#171515]">Preço máximo</h3>
          <span className="text-xs font-medium text-[#987842] tabular-nums">
            {new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(maxPrice)} Kz
          </span>
        </div>
        <input
          type="range"
          min={10000}
          max={300000}
          step={5000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#C5A46D]"
        />
      </div>

      {/* Availability */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-2.5 text-sm text-[#171515] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="h-4 w-4 accent-[#C5A46D]"
          />
          <span>Apenas disponíveis em stock</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#171515] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyPromo}
            onChange={(e) => setOnlyPromo(e.target.checked)}
            className="h-4 w-4 accent-[#C5A46D]"
          />
          <span>Apenas em promoção</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full border border-[#C5A46D]/60 py-2.5 text-xs font-medium text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
      >
        Limpar filtros
      </button>
    </div>
  );

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-12">
      <div className="mb-6 sm:mb-8 border-b border-[#C5A46D]/30 pb-5 sm:pb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] sm:text-[12px] tracking-[0.14em] text-[#987842]">Boutique GM FASHION</p>
          <h1 className="mt-1 font-serif-display text-3xl sm:text-5xl text-[#171515]">
            {heading}
          </h1>
          {activeCategoryObj?.description && (
            <p className="mt-2 max-w-xl text-sm text-[#5E5250]">{activeCategoryObj.description}</p>
          )}
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 border border-[#171515] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#171515] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filtros</span>
          </button>

          <select
            aria-label="Ordenar peças"
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="min-h-[44px] flex-1 sm:flex-none border border-[#C5A46D]/50 bg-[#FAF8F5] px-3 sm:px-4 py-2 text-xs text-[#171515] focus:border-[#C5A46D] focus:outline-none"
          >
            <option value="featured">Destaques</option>
            <option value="newest">Novidades</option>
            <option value="bestseller">Mais vendidos</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
          </select>
        </div>
      </div>

      {/* Horizontal quick category strip for mobile & tablet */}
      <div className="mb-5 flex gap-2 overflow-x-auto no-scrollbar pb-1 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('/colecao')}
          className={`min-h-[36px] whitespace-nowrap shrink-0 border px-3.5 text-xs transition-colors ${
            !activeCategorySlug || activeCategorySlug === 'todos'
              ? 'border-[#171515] bg-[#171515] text-[#FAF8F5]'
              : 'border-[#C5A46D]/45 bg-[#FAF8F5] text-[#171515]'
          }`}
        >
          Todas
        </button>
        {['novidades', 'promocoes'].map((special) => (
          <button
            key={special}
            type="button"
            onClick={() => onNavigate(`/colecao/${special}`)}
            className={`min-h-[36px] whitespace-nowrap shrink-0 border px-3.5 text-xs transition-colors ${
              activeCategorySlug === special
                ? 'border-[#171515] bg-[#171515] text-[#FAF8F5]'
                : 'border-[#C5A46D]/45 bg-[#FAF8F5] text-[#171515]'
            }`}
          >
            {special === 'novidades' ? 'Novidades' : 'Promoções'}
          </button>
        ))}
        {categories.slice(0, 10).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onNavigate(`/colecao/${cat.slug}`)}
            className={`min-h-[36px] whitespace-nowrap shrink-0 border px-3.5 text-xs transition-colors ${
              activeCategorySlug === cat.slug
                ? 'border-[#171515] bg-[#171515] text-[#FAF8F5]'
                : 'border-[#C5A46D]/45 bg-[#FAF8F5] text-[#171515]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <aside className="hidden lg:block lg:col-span-3 pr-4 border-r border-[#E8D5D0]">
          {FiltersPanel}
        </aside>

        <section className="lg:col-span-9">
          <p className="mb-5 text-xs text-[#5E5250] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'peça encontrada' : 'peças encontradas'}
          </p>

          {filtered.length === 0 ? (
            <div className="border border-[#C5A46D]/30 bg-[#FAF8F5] px-6 py-16 text-center">
              <p className="font-serif-display text-2xl text-[#171515]">
                Nenhuma peça corresponde à tua seleção
              </p>
              <p className="mt-2 text-sm text-[#5E5250]">
                Experimenta ajustar os filtros de tamanho, cor ou preço.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 min-h-[44px] bg-[#171515] px-6 py-2.5 text-xs font-medium text-[#FAF8F5]"
              >
                Ver toda a coleção
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4 lg:gap-7">
              {filtered.map((product) => (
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
          )}
        </section>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-[#171515]/45 backdrop-blur-[2px]"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside className="relative flex h-full w-[88vw] max-w-sm flex-col bg-[#FBF2F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/30 px-5 py-4">
              <h2 className="font-serif-display text-2xl text-[#171515]">Filtros</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Fechar filtros"
                className="flex h-10 w-10 items-center justify-center text-[#171515]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{FiltersPanel}</div>
            <div className="border-t border-[#C5A46D]/30 bg-[#FAF8F5] px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full min-h-[46px] bg-[#171515] text-xs font-medium tracking-[0.08em] text-[#FAF8F5]"
              >
                Ver {filtered.length} {filtered.length === 1 ? 'peça' : 'peças'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
