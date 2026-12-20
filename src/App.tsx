import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FallingFlowers } from './components/FallingFlowers';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { WelcomeSplash } from './components/WelcomeSplash';
import { WhatsAppFloatingButton } from './components/WhatsAppButton';
import {
  auth,
  authFetch,
  logOut,
  mapFirebaseAuthError,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from './lib/firebase';
import { buildFallbackStorefront } from './db/catalog-defaults';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import type {
  AddressDTO,
  CampaignDTO,
  CartItem,
  CategoryDTO,
  OrderDTO,
  ProductDTO,
  UserProfileDTO,
} from './types';

const CART_STORAGE_KEY = 'gm_fashion_cart_v1';
const WISHLIST_LOCAL_KEY = 'gm_fashion_wishlist_v1';
const WELCOME_SEEN_KEY = 'gm_fashion_welcome_seen_v1';

function parseRoute(pathname: string) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'home' as const };
  if (clean === '/colecao') return { view: 'catalog' as const, categorySlug: 'todos' };
  if (clean.startsWith('/colecao/')) {
    return { view: 'catalog' as const, categorySlug: decodeURIComponent(clean.slice('/colecao/'.length)) };
  }
  if (clean.startsWith('/produto/')) {
    return { view: 'product' as const, slug: decodeURIComponent(clean.slice('/produto/'.length)) };
  }
  if (clean === '/checkout') return { view: 'checkout' as const };
  if (clean === '/conta') return { view: 'account' as const };
  if (clean === '/admin') return { view: 'admin' as const };
  return { view: 'home' as const };
}

export default function App() {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname,
    search: window.location.search,
  }));

  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [storeLoading, setStoreLoading] = useState(true);
  const [storeError, setStoreError] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);

  const [localWishlist, setLocalWishlist] = useState<number[]>(() => {
    try {
      const saved = window.localStorage.getItem(WISHLIST_LOCAL_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [flowersEnabled, setFlowersEnabled] = useState(true);
  const [toast, setToast] = useState('');
  const [showWelcome, setShowWelcome] = useState(() => {
    try {
      if (parseRoute(window.location.pathname).view !== 'home') return false;
      return window.sessionStorage.getItem(WELCOME_SEEN_KEY) !== '1';
    } catch {
      return parseRoute(window.location.pathname).view === 'home';
    }
  });

  // Auth / Account state
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<UserProfileDTO | null>(null);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [serverWishlistIds, setServerWishlistIds] = useState<number[] | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  }, []);

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setLocationState({ pathname: window.location.pathname, search: window.location.search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setLocationState({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_LOCAL_KEY, JSON.stringify(localWishlist));
    } catch {
      // ignore
    }
  }, [localWishlist]);

  const loadBootstrap = useCallback(async () => {
    try {
      setStoreError('');
      const res = await fetch('/api/bootstrap');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Fallback');
      }
      const data = await res.json();
      if (!Array.isArray(data.products) || data.products.length === 0) {
        const fallback = buildFallbackStorefront();
        setCategories(data.categories?.length ? data.categories : fallback.categories);
        setProducts(fallback.products);
        setCampaigns(data.campaigns?.length ? data.campaigns : fallback.campaigns);
        return;
      }
      setCategories(data.categories ?? []);
      setProducts(data.products ?? []);
      setCampaigns(data.campaigns ?? []);
    } catch {
      const fallback = buildFallbackStorefront();
      setCategories(fallback.categories);
      setProducts(fallback.products);
      setCampaigns(fallback.campaigns);
      setStoreError('');
    } finally {
      setStoreLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const loadAccount = useCallback(async (fbUserOverride?: FirebaseUser | null) => {
    const activeFbUser = fbUserOverride ?? auth.currentUser;
    if (!activeFbUser) return;

    const fallbackProfile: UserProfileDTO = {
      id: 0,
      uid: activeFbUser.uid,
      email: activeFbUser.email ?? '',
      fullName: activeFbUser.displayName ?? '',
      phone: activeFbUser.phoneNumber ?? '',
      role: 'customer',
    };

    try {
      const res = await authFetch('/api/account/me');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        // Keep the customer signed in via Firebase even if the backend DB is not connected yet
        setUser(fallbackProfile);
        setAddresses([]);
        setOrders([]);
        setServerWishlistIds(null);
        return;
      }
      const data = await res.json();
      setUser(data.user ?? fallbackProfile);
      setAddresses(data.addresses ?? []);
      setOrders(data.orders ?? []);
      setServerWishlistIds(data.wishlistProductIds ?? []);
    } catch {
      setUser(fallbackProfile);
      setAddresses([]);
      setOrders([]);
      setServerWishlistIds(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await loadAccount(fbUser);
      } else {
        setUser(null);
        setAddresses([]);
        setOrders([]);
        setServerWishlistIds(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [loadAccount]);

  const handleSignIn = async (): Promise<string | null> => {
    try {
      const cred = await signInWithGoogle();
      await loadAccount(cred.user);
      showToast('Sessão iniciada com sucesso.');
      return null;
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      showToast(msg);
      return msg;
    }
  };

  const handleEmailSignIn = async (email: string, password: string): Promise<string | null> => {
    try {
      const cred = await signInWithEmail(email, password);
      await loadAccount(cred.user);
      showToast('Sessão iniciada com sucesso.');
      return null;
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      return msg;
    }
  };

  const handleEmailSignUp = async (
    email: string,
    password: string,
    fullName: string,
  ): Promise<string | null> => {
    try {
      const cred = await signUpWithEmail(email, password, fullName);
      await loadAccount(cred.user);
      showToast('Conta criada com sucesso. Bem-vinda à GM FASHION.');
      return null;
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      return msg;
    }
  };

  const handlePasswordReset = async (email: string): Promise<{ ok: boolean; message: string }> => {
    try {
      await resetPassword(email);
      return {
        ok: true,
        message: 'Enviámos um email para redefinir a tua senha. Verifica a caixa de entrada.',
      };
    } catch (error) {
      return {
        ok: false,
        message: mapFirebaseAuthError(error),
      };
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setUser(null);
    setAddresses([]);
    setOrders([]);
    setServerWishlistIds(null);
    showToast('Sessão terminada.');
  };

  const wishlistSet = useMemo(
    () => new Set(serverWishlistIds ?? localWishlist),
    [serverWishlistIds, localWishlist],
  );

  const handleToggleWishlist = async (productId: number) => {
    if (user && user.id > 0) {
      try {
        const res = await authFetch('/api/account/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        if (res.ok) {
          const data = await res.json();
          setServerWishlistIds(data.wishlistProductIds ?? []);
          showToast('Lista de desejos atualizada.');
          return;
        }
      } catch {
        // fall through to local wishlist toggle
      }
    }

    setLocalWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
    showToast('Lista de desejos atualizada.');
  };

  const handleAddToCart = (
    product: ProductDTO,
    size: string,
    color: string,
    quantity = 1,
  ) => {
    if (product.stock <= 0) return;
    const key = `${product.id}-${size}-${color}`;
    const unitPriceCents = product.promoPriceCents ?? product.priceCents;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
            : i,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.images[0] ?? '',
          size,
          color,
          unitPriceCents,
          originalPriceCents: product.priceCents,
          quantity: Math.min(product.stock, quantity),
          maxStock: product.stock,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleQuickAdd = (product: ProductDTO) => {
    handleAddToCart(product, product.sizes[0] ?? 'Único', product.colors[0]?.name ?? 'Padrão', 1);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(item.maxStock, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  };

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const route = parseRoute(locationState.pathname);
  const searchParams = new URLSearchParams(locationState.search);
  const initialSearch = searchParams.get('q') ?? '';
  const initialAccountTab = searchParams.get('tab') ?? 'perfil';

  const handleEnterStore = useCallback(() => {
    try {
      window.sessionStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowWelcome(false);
    window.scrollTo({ top: 0 });
  }, []);

  const shouldRenderWelcome = showWelcome && route.view === 'home';

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen flex flex-col bg-[#FBF2F0] text-[#171515] pb-[62px] lg:pb-0">
        {shouldRenderWelcome && <WelcomeSplash onEnter={handleEnterStore} />}
        <FallingFlowers enabled={flowersEnabled && !shouldRenderWelcome} />

      <Header
        categories={categories}
        cartCount={cartCount}
        wishlistCount={wishlistSet.size}
        user={user}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
        onSearch={(q) => navigate(q ? `/colecao?q=${encodeURIComponent(q)}` : '/colecao')}
      />

      <div className="flex-1">
        {storeError && (
          <div className="mx-auto max-w-[1440px] px-6 py-6">
            <div className="border border-red-300 bg-red-50 px-5 py-3 text-sm text-red-800">
              {storeError}
            </div>
          </div>
        )}

        {storeLoading && route.view !== 'admin' && route.view !== 'account' ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-center space-y-2">
              <p className="font-serif-display text-3xl text-[#171515]">GM FASHION</p>
              <p className="text-xs tracking-[0.2em] text-[#987842]">A preparar a boutique...</p>
            </div>
          </div>
        ) : route.view === 'home' ? (
          <HomePage
            categories={categories}
            products={products}
            campaigns={campaigns}
            wishlistIds={wishlistSet}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={navigate}
            onQuickAdd={handleQuickAdd}
          />
        ) : route.view === 'catalog' ? (
          <CatalogPage
            key={`${route.categorySlug}-${initialSearch}`}
            categories={categories}
            products={products}
            activeCategorySlug={route.categorySlug}
            initialSearch={initialSearch}
            wishlistIds={wishlistSet}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={navigate}
            onQuickAdd={handleQuickAdd}
          />
        ) : route.view === 'product' ? (
          <ProductDetailPage
            slug={route.slug}
            allProducts={products}
            wishlistIds={wishlistSet}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onNavigate={navigate}
          />
        ) : route.view === 'checkout' ? (
          <CheckoutPage
            items={cart}
            user={user}
            savedAddresses={addresses}
            onOrderSuccess={async () => {
              setCart([]);
              await loadBootstrap();
              if (user) await loadAccount();
            }}
            onNavigate={navigate}
          />
        ) : route.view === 'account' ? (
          <AccountPage
            initialTab={initialAccountTab}
            user={user}
            authLoading={authLoading}
            addresses={addresses}
            orders={orders}
            allProducts={products}
            wishlistIds={wishlistSet}
            onSignIn={handleSignIn}
            onEmailSignIn={handleEmailSignIn}
            onEmailSignUp={handleEmailSignUp}
            onPasswordReset={handlePasswordReset}
            onSignOut={handleSignOut}
            onRefreshAccount={async () => {
              await loadAccount();
            }}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={navigate}
            onQuickAdd={handleQuickAdd}
          />
        ) : (
          <AdminPage
            user={user}
            authLoading={authLoading}
            onSignIn={() => {
              void handleSignIn();
            }}
            onRefreshStore={loadBootstrap}
            onNavigate={navigate}
          />
        )}
      </div>

      <Footer
        categories={categories}
        flowersEnabled={flowersEnabled}
        onToggleFlowers={() => setFlowersEnabled((v) => !v)}
        onReplayWelcome={() => {
          try {
            window.sessionStorage.removeItem(WELCOME_SEEN_KEY);
          } catch {
            // ignore
          }
          navigate('/');
          setShowWelcome(true);
        }}
        onNavigate={navigate}
      />

      <WhatsAppFloatingButton elevated={route.view === 'product'} />

      {!shouldRenderWelcome && (
        <MobileBottomNav
          activeView={route.view}
          activeAccountTab={initialAccountTab}
          cartCount={cartCount}
          wishlistCount={wishlistSet.size}
          onNavigate={navigate}
          onOpenCart={() => setCartOpen(true)}
        />
      )}

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onCheckout={() => {
          setCartOpen(false);
          navigate('/checkout');
        }}
      />

      {toast && (
        <div
          role="status"
          className={`fixed left-1/2 z-50 w-[90vw] max-w-sm -translate-x-1/2 text-center border border-[#C5A46D]/60 bg-[#171515] px-5 py-3 text-xs tracking-[0.04em] text-[#FAF8F5] shadow-lg lg:bottom-6 ${
            route.view === 'product' ? 'bottom-[138px]' : 'bottom-20'
          }`}
        >
          {toast}
        </div>
      )}
      <Analytics />
      <SpeedInsights />
      </div>
    </ErrorBoundary>
  );
}
