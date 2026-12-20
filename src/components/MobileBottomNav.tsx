import { Grid2X2, Heart, Home, ShoppingBag, User } from 'lucide-react';

interface MobileBottomNavProps {
  activeView: 'home' | 'catalog' | 'product' | 'checkout' | 'account' | 'admin';
  activeAccountTab?: string;
  cartCount: number;
  wishlistCount: number;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

export function MobileBottomNav({
  activeView,
  activeAccountTab,
  cartCount,
  wishlistCount,
  onNavigate,
  onOpenCart,
}: MobileBottomNavProps) {
  const isHome = activeView === 'home';
  const isCategories = activeView === 'catalog' || activeView === 'product';
  const isWishlist = activeView === 'account' && activeAccountTab === 'favoritos';
  const isAccount = (activeView === 'account' && activeAccountTab !== 'favoritos') || activeView === 'admin';

  const itemClass = (active: boolean) =>
    `relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 min-h-[54px] text-[10px] font-medium tracking-[0.02em] transition-colors ${
      active ? 'text-[#987842]' : 'text-[#5E5250] active:text-[#171515]'
    }`;

  return (
    <nav
      aria-label="Navegação rápida mobile"
      className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-[#C5A46D]/35 bg-[#FAF8F5]/96 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden shadow-[0_-4px_20px_rgba(23,21,21,0.06)]"
    >
      <button type="button" onClick={() => onNavigate('/')} className={itemClass(isHome)}>
        {isHome && <span className="absolute top-0 inset-x-4 h-[2px] gold-metallic-bg" />}
        <Home className="h-[19px] w-[19px] stroke-[1.6]" />
        <span>Início</span>
      </button>

      <button type="button" onClick={() => onNavigate('/colecao')} className={itemClass(isCategories)}>
        {isCategories && <span className="absolute top-0 inset-x-4 h-[2px] gold-metallic-bg" />}
        <Grid2X2 className="h-[19px] w-[19px] stroke-[1.6]" />
        <span>Coleção</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('/conta?tab=favoritos')}
        className={itemClass(isWishlist)}
      >
        {isWishlist && <span className="absolute top-0 inset-x-4 h-[2px] gold-metallic-bg" />}
        <span className="relative">
          <Heart className={`h-[19px] w-[19px] stroke-[1.6] ${isWishlist ? 'fill-[#C5A46D]/25' : ''}`} />
          {wishlistCount > 0 && (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5A46D] px-1 text-[9px] font-semibold text-white tabular-nums">
              {wishlistCount > 9 ? '9+' : wishlistCount}
            </span>
          )}
        </span>
        <span>Favoritos</span>
      </button>

      <button type="button" onClick={onOpenCart} className={itemClass(activeView === 'checkout')}>
        {activeView === 'checkout' && <span className="absolute top-0 inset-x-4 h-[2px] gold-metallic-bg" />}
        <span className="relative">
          <ShoppingBag className="h-[19px] w-[19px] stroke-[1.6]" />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#171515] px-1 text-[9px] font-semibold text-[#FAF8F5] tabular-nums">
              {cartCount > 9 ? '9+' : cartCount}
            </span>
          )}
        </span>
        <span>Carrinho</span>
      </button>

      <button type="button" onClick={() => onNavigate('/conta')} className={itemClass(isAccount)}>
        {isAccount && <span className="absolute top-0 inset-x-4 h-[2px] gold-metallic-bg" />}
        <User className="h-[19px] w-[19px] stroke-[1.6]" />
        <span>Conta</span>
      </button>
    </nav>
  );
}
