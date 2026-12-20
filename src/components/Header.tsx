import { useState, type FormEvent } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { CategoryDTO, UserProfileDTO } from '../types';

interface HeaderProps {
  categories: CategoryDTO[];
  cartCount: number;
  wishlistCount: number;
  user: UserProfileDTO | null;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
  onSearch: (query: string) => void;
}

export function Header({
  categories,
  cartCount,
  wishlistCount,
  user,
  onNavigate,
  onOpenCart,
  onSearch,
}: HeaderProps) {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    onSearch(q);
  };

  const navClick = (path: string) => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {bannerVisible && (
        <div className="flex min-h-8 w-full items-center justify-center bg-[#171515] px-8 py-1 text-center text-[10px] sm:text-[11px] leading-tight tracking-[0.04em] sm:tracking-[0.06em] text-[#FAF8F5] relative">
          <p className="truncate">
            <span className="sm:hidden">Entregas Angola · Grátis +80 000 Kz · </span>
            <span className="hidden sm:inline">Entregas em Luanda e Angola · Gratuito acima de 80 000 Kz · Código </span>
            <span className="font-semibold text-[#E0C387]">GM10</span> (−10%)
          </p>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Fechar aviso"
            className="absolute right-1.5 sm:right-3 flex h-7 w-7 items-center justify-center text-[#FAF8F5]/75 hover:text-[#E0C387] transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="border-b border-[#C5A46D]/30 bg-[#FBF2F0]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[60px] sm:h-[68px] max-w-[1440px] items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-12">
          {/* Mobile menu button + Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="flex h-11 w-11 -ml-1 items-center justify-center text-[#171515] lg:hidden"
            >
              <Menu className="h-5 w-5 stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={() => navClick('/')}
              aria-label="GM FASHION Página Inicial"
              className="focus-visible:outline-2 focus-visible:outline-[#C5A46D] focus-visible:outline-offset-4"
            >
              <span className="sm:hidden">
                <BrandLogo size="sm" />
              </span>
              <span className="hidden sm:inline-flex">
                <BrandLogo size="md" />
              </span>
            </button>
          </div>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-8 text-[13px] font-medium tracking-[0.04em] text-[#171515]"
          >
            <button
              type="button"
              onClick={() => navClick('/colecao')}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C5A46D] hover:text-[#987842] transition-colors"
            >
              Coleção
            </button>
            <button
              type="button"
              onClick={() => navClick('/colecao/novidades')}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C5A46D] hover:text-[#987842] transition-colors"
            >
              Novidades
            </button>
            <button
              type="button"
              onClick={() => navClick('/colecao/vestidos')}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C5A46D] hover:text-[#987842] transition-colors"
            >
              Vestidos
            </button>
            <button
              type="button"
              onClick={() => navClick('/colecao/roupa-elegante')}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C5A46D] hover:text-[#987842] transition-colors"
            >
              Elegante
            </button>
            <button
              type="button"
              onClick={() => navClick('/colecao/bolsas')}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C5A46D] hover:text-[#987842] transition-colors"
            >
              Bolsas &amp; Acessórios
            </button>
          </nav>

          {/* Zone 3: Functional shopper controls */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Pesquisar peças"
              className="flex h-10 w-10 items-center justify-center text-[#171515] hover:text-[#987842] transition-colors"
            >
              <Search className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={() => navClick('/conta?tab=favoritos')}
              aria-label="Lista de desejos"
              className="relative hidden sm:flex h-10 w-10 items-center justify-center text-[#171515] hover:text-[#987842] transition-colors"
            >
              <Heart className="h-[18px] w-[18px] stroke-[1.5]" />
              {wishlistCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5A46D] px-1 text-[10px] font-semibold text-white tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navClick('/conta')}
              aria-label={user ? 'A minha conta' : 'Iniciar sessão'}
              className="flex h-10 w-10 items-center justify-center text-[#171515] hover:text-[#987842] transition-colors"
            >
              <User className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Saco de compras"
              className="relative flex h-10 items-center gap-1.5 px-2 text-[#171515] hover:text-[#987842] transition-colors"
            >
              <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
              <span className="text-[12px] font-medium tabular-nums">{cartCount}</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#C5A46D]/25 bg-[#FAF8F5] px-4 py-4 sm:px-8 lg:px-12">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-2xl items-center gap-3 border-b border-[#C5A46D]/60 pb-2"
            >
              <Search className="h-4 w-4 text-[#987842] shrink-0" />
              <input
                type="search"
                inputMode="search"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Procurar vestidos, conjuntos, tops..."
                className="w-full bg-transparent text-base sm:text-sm text-[#171515] placeholder:text-[#5E5250]/70 focus:outline-none"
              />
              <button
                type="submit"
                className="whitespace-nowrap shrink-0 text-xs font-medium text-[#987842] hover:text-[#171515] transition-colors"
              >
                Pesquisar
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Fechar pesquisa"
                className="text-[#5E5250] hover:text-[#171515]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile Drawer with all 17 categories */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#171515]/40 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-[86%] max-w-sm flex-col bg-[#FBF2F0] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/30 px-6 py-4">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="flex h-10 w-10 items-center justify-center text-[#171515]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="mb-6 space-y-1 border-b border-[#C5A46D]/25 pb-4">
                <button type="button" onClick={() => navClick('/')} className="flex w-full min-h-[44px] items-center text-left text-sm font-medium text-[#171515]">Início</button>
                <button type="button" onClick={() => navClick('/colecao')} className="flex w-full min-h-[44px] items-center text-left text-sm font-medium text-[#171515]">Toda a Coleção</button>
                <button type="button" onClick={() => navClick('/colecao/novidades')} className="flex w-full min-h-[44px] items-center text-left text-sm font-medium text-[#171515]">Novidades</button>
                <button type="button" onClick={() => navClick('/colecao/promocoes')} className="flex w-full min-h-[44px] items-center text-left text-sm font-medium text-[#987842]">Campanhas &amp; Promoções</button>
              </div>

              <p className="mb-2 text-xs font-medium text-[#5E5250]">Categorias Femininas</p>
              <div className="grid grid-cols-1 gap-0.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navClick(`/colecao/${cat.slug}`)}
                    className="flex min-h-[42px] items-center justify-between text-left text-sm text-[#171515] hover:text-[#987842] transition-colors"
                  >
                    <span>{cat.name}</span>
                    {typeof cat.productCount === 'number' && (
                      <span className="text-xs text-[#5E5250] tabular-nums">{cat.productCount}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#C5A46D]/30 bg-[#FAF8F5] px-6 py-4 space-y-2">
              <button
                type="button"
                onClick={() => navClick('/conta')}
                className="block w-full py-2 text-left text-sm font-medium text-[#171515]"
              >
                {user ? 'A Minha Conta' : 'Iniciar Sessão / Registar'}
              </button>
              <button
                type="button"
                onClick={() => navClick('/conta?tab=favoritos')}
                className="block w-full py-2 text-left text-sm text-[#5E5250]"
              >
                Favoritos ({wishlistCount})
              </button>
              {user?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => navClick('/admin')}
                  className="block w-full py-2 text-left text-sm font-medium text-[#987842]"
                >
                  Painel Administrativo
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
