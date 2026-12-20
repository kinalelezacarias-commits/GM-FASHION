import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Heart, LogOut, MapPin, Package, Search, Shield, Trash2, User } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { authFetch } from '../lib/firebase';
import { formatDatePt, formatPrice, ORDER_STATUS_LABELS } from '../lib/format';
import type { AddressDTO, OrderDTO, ProductDTO, UserProfileDTO } from '../types';

interface AccountPageProps {
  initialTab?: string;
  user: UserProfileDTO | null;
  authLoading: boolean;
  addresses: AddressDTO[];
  orders: OrderDTO[];
  allProducts: ProductDTO[];
  wishlistIds: Set<number>;
  onSignIn: () => Promise<string | null>;
  onEmailSignIn: (email: string, password: string) => Promise<string | null>;
  onEmailSignUp: (email: string, password: string, fullName: string) => Promise<string | null>;
  onPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>;
  onSignOut: () => void;
  onRefreshAccount: () => Promise<void>;
  onToggleWishlist: (productId: number) => void;
  onNavigate: (path: string) => void;
  onQuickAdd: (product: ProductDTO) => void;
}

const ORDER_STEPS = ['confirmada', 'em_preparacao', 'enviada', 'entregue'] as const;

export function AccountPage({
  initialTab = 'perfil',
  user,
  authLoading,
  addresses,
  orders,
  allProducts,
  wishlistIds,
  onSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onPasswordReset,
  onSignOut,
  onRefreshAccount,
  onToggleWishlist,
  onNavigate,
  onQuickAdd,
}: AccountPageProps) {
  const [tab, setTab] = useState<'perfil' | 'encomendas' | 'favoritos' | 'moradas'>(
    initialTab === 'encomendas' || initialTab === 'favoritos' || initialTab === 'moradas'
      ? initialTab
      : 'perfil',
  );

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');

  // Address form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Casa');
  const [addrName, setAddrName] = useState(user?.fullName || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrDefault, setAddrDefault] = useState(false);
  const [addressMsg, setAddressMsg] = useState('');

  // Public tracking state
  const [trackNum, setTrackNum] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderDTO | null>(null);
  const [trackError, setTrackError] = useState('');

  // Sync form fields when user signs in or profile updates
  useEffect(() => {
    setFullName(user?.fullName || '');
    setPhone(user?.phone || '');
    setAddrName((prev) => prev || user?.fullName || '');
  }, [user]);

  const wishlistProducts = allProducts.filter((p) => wishlistIds.has(p.id));
  const isLocalOnlyAccount = Boolean(user && user.id === 0);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (!authEmail.trim()) {
      setAuthError('Indique o teu email.');
      return;
    }
    if (authMode === 'signup' && authName.trim().length < 2) {
      setAuthError('Indique o teu nome completo.');
      return;
    }
    if (authPassword.length < 6) {
      setAuthError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setAuthBusy(true);
    try {
      const err =
        authMode === 'signup'
          ? await onEmailSignUp(authEmail, authPassword, authName)
          : await onEmailSignIn(authEmail, authPassword);
      if (err) {
        setAuthError(err);
      } else {
        setAuthPassword('');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthNotice('');
    setAuthBusy(true);
    try {
      const err = await onSignIn();
      if (err) setAuthError(err);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthNotice('');
    if (!authEmail.trim()) {
      setAuthError('Escreve primeiro o teu email para enviarmos o link de recuperação.');
      return;
    }
    setAuthBusy(true);
    try {
      const result = await onPasswordReset(authEmail);
      if (result.ok) {
        setAuthNotice(result.message);
      } else {
        setAuthError(result.message);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    if (isLocalOnlyAccount) {
      setProfileMsg('A tua conta está ativa. A sincronização completa de dados ficará disponível assim que a base de dados estiver ligada no servidor.');
      return;
    }
    try {
      const res = await authFetch('/api/account/me', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: fullName.trim(), phone: phone.trim() }),
      });
      if (!res.ok) throw new Error('Erro ao guardar.');
      await onRefreshAccount();
      setProfileMsg('Dados atualizados com sucesso.');
    } catch {
      setProfileMsg('Não foi possível atualizar os dados.');
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    setAddressMsg('');
    if (isLocalOnlyAccount) {
      setAddressMsg('Para guardar moradas no servidor, liga primeiro a base de dados. Podes continuar a finalizar encomendas normalmente.');
      return;
    }
    try {
      const res = await authFetch('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          recipientName: addrName,
          street: addrStreet,
          city: addrCity,
          postalCode: addrPostal,
          country: 'Angola',
          phone: addrPhone,
          isDefault: addrDefault,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAddressMsg(data.error || 'Não foi possível guardar a morada.');
        return;
      }
      setShowAddressForm(false);
      setAddrStreet('');
      setAddrCity('');
      setAddrPostal('');
      await onRefreshAccount();
    } catch {
      setAddressMsg('Não foi possível guardar a morada.');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    if (isLocalOnlyAccount) return;
    await authFetch(`/api/account/addresses/${id}`, { method: 'DELETE' });
    await onRefreshAccount();
  };

  const handleTrackOrder = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(trackNum.trim())}&email=${encodeURIComponent(trackEmail.trim())}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || 'Encomenda não encontrada.');
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setTrackError('Erro ao pesquisar encomenda.');
    }
  };

  const renderTrackingBar = (status: string) => {
    if (status === 'cancelada') {
      return <p className="text-xs font-medium text-red-700">Encomenda cancelada</p>;
    }
    const currentIdx = ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number]);
    return (
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-2">
        {ORDER_STEPS.map((st, idx) => {
          const done = idx <= currentIdx;
          return (
            <div key={st} className="space-y-1.5">
              <div className={`h-1 w-full ${done ? 'gold-metallic-bg' : 'bg-[#E8D5D0]'}`} />
              <p className={`text-[11px] leading-tight ${done ? 'font-medium text-[#171515]' : 'text-[#5E5250]/65'}`}>
                {ORDER_STATUS_LABELS[st]}
              </p>
            </div>
          );
        })}
      </div>
    );
  };

  if (authLoading) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-24 text-center text-sm text-[#5E5250]">
        A verificar a tua sessão...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-12 lg:px-12">
      <div className="mb-10 flex flex-col gap-4 border-b border-[#C5A46D]/30 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] tracking-[0.14em] text-[#987842]">Área da Cliente</p>
          <h1 className="mt-1 font-serif-display text-3xl sm:text-4xl text-[#171515]">
            {user ? `Olá, ${user.fullName || user.email.split('@')[0]}` : 'Bem-vinda à GM FASHION'}
          </h1>
        </div>
        {user && (
          <div className="flex flex-wrap items-center gap-3">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="inline-flex items-center gap-2 border border-[#C5A46D] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#987842] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Painel Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 border border-[#E8D5D0] px-4 py-2 text-xs text-[#5E5250] hover:text-[#171515]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Terminar sessão</span>
            </button>
          </div>
        )}
      </div>

      {!user ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
          <section className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-4 sm:p-10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8D5D0] pb-4">
              <h2 className="font-serif-display text-2xl sm:text-3xl text-[#171515]">
                {authMode === 'signup' ? 'Criar Conta' : 'Iniciar Sessão'}
              </h2>
              <div className="flex shrink-0 border border-[#C5A46D]/40 bg-[#FBF2F0] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`px-3 py-1.5 transition-colors ${
                    authMode === 'signup'
                      ? 'bg-[#171515] font-medium text-[#FAF8F5]'
                      : 'text-[#5E5250] hover:text-[#171515]'
                  }`}
                >
                  Criar conta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`px-3 py-1.5 transition-colors ${
                    authMode === 'login'
                      ? 'bg-[#171515] font-medium text-[#FAF8F5]'
                      : 'text-[#5E5250] hover:text-[#171515]'
                  }`}
                >
                  Entrar
                </button>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#5E5250]">
              Acede ao teu histórico de compras, guarda moradas para um checkout mais rápido e cria a tua lista de desejos personalizada.
            </p>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'signup' && (
                <label className="block space-y-1">
                  <span className="text-xs text-[#5E5250]">Nome completo</span>
                  <input
                    required
                    type="text"
                    autoComplete="name"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Ex: Maria Silva"
                    className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-xs text-[#5E5250]">Email</span>
                <input
                  required
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="exemplo@email.com"
                  className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[#5E5250]">Senha</span>
                <div className="relative">
                  <input
                    required
                    type={showAuthPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 pr-11 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPassword((v) => !v)}
                    aria-label={showAuthPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[#5E5250] hover:text-[#171515]"
                  >
                    {showAuthPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {authError && (
                <p className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-700">
                  {authError}
                </p>
              )}

              {authNotice && (
                <p className="border border-[#C5A46D]/40 bg-[#FBF2F0] px-3.5 py-2.5 text-xs leading-relaxed text-[#171515]">
                  {authNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full bg-[#171515] px-8 py-3.5 text-xs font-medium tracking-[0.08em] text-[#FAF8F5] border border-[#C5A46D]/60 hover:bg-[#987842] disabled:opacity-60 transition-colors"
              >
                {authBusy
                  ? 'A processar...'
                  : authMode === 'signup'
                    ? 'Criar conta gratuita'
                    : 'Entrar na minha conta'}
              </button>

              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={authBusy}
                  className="text-xs text-[#987842] underline underline-offset-4 hover:text-[#171515]"
                >
                  Esqueci-me da senha
                </button>
              )}
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E8D5D0]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#FAF8F5] px-3 text-[11px] uppercase tracking-[0.12em] text-[#5E5250]">
                  ou
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-3 border border-[#171515] bg-white px-8 py-3 text-xs font-medium tracking-[0.08em] text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] disabled:opacity-60 transition-colors"
            >
              <User className="h-4 w-4" />
              <span>Continuar com Google</span>
            </button>
          </section>

          <section className="border border-[#C5A46D]/35 bg-[#F6E6E2] p-4 sm:p-10 space-y-5">
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[#171515]">Acompanhar Encomenda</h2>
            <p className="text-sm text-[#5E5250]">
              Mesmo sem iniciar sessão, podes consultar o estado da tua encomenda com o número e email utilizados.
            </p>
            <form onSubmit={handleTrackOrder} className="space-y-3">
              <input
                required
                value={trackNum}
                onChange={(e) => setTrackNum(e.target.value)}
                placeholder="Número (ex: GM-2026-123456)"
                className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
              />
              <input
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="Email da encomenda"
                className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-[#FAF8F5] px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex w-full sm:w-auto min-h-[44px] items-center justify-center gap-2 border border-[#171515] px-6 py-2.5 text-xs font-medium text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Consultar estado</span>
              </button>
            </form>
            {trackError && <p className="text-xs text-red-700">{trackError}</p>}
            {trackedOrder && (
              <div className="border-t border-[#C5A46D]/30 pt-4 text-sm">
                <div className="flex justify-between font-medium">
                  <span className="tabular-nums">{trackedOrder.orderNumber}</span>
                  <span className="tabular-nums">{formatPrice(trackedOrder.totalCents)}</span>
                </div>
                <p className="text-xs text-[#5E5250] mt-1">
                  Código de rastreio: {trackedOrder.trackingCode || 'Em preparação'}
                </p>
                {renderTrackingBar(trackedOrder.status)}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Account nav tabs */}
          <nav className="no-scrollbar lg:col-span-3 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {[
              { id: 'perfil', label: 'Dados pessoais', icon: User },
              { id: 'encomendas', label: `Encomendas (${orders.length})`, icon: Package },
              { id: 'favoritos', label: `Lista de desejos (${wishlistProducts.length})`, icon: Heart },
              { id: 'moradas', label: `Moradas (${addresses.length})`, icon: MapPin },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap px-4 py-2.5 text-left text-sm transition-colors border-b-2 lg:border-b-0 lg:border-l-2 ${
                    tab === item.id
                      ? 'border-[#C5A46D] bg-[#FAF8F5] font-medium text-[#171515]'
                      : 'border-transparent text-[#5E5250] hover:text-[#171515]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#987842]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content */}
          <section className="lg:col-span-9">
            {tab === 'perfil' && (
              <form
                onSubmit={handleSaveProfile}
                className="max-w-xl border border-[#C5A46D]/35 bg-[#FAF8F5] p-4 sm:p-8 space-y-5"
              >
                <h2 className="font-serif-display text-2xl text-[#171515]">Atualizar Dados Pessoais</h2>
                <label className="block space-y-1.5">
                  <span className="text-xs text-[#5E5250]">Email da conta</span>
                  <input
                    disabled
                    value={user.email}
                    className="w-full min-h-[44px] border border-[#E8D5D0] bg-[#FBF2F0] px-4 py-2.5 text-base sm:text-sm text-[#5E5250]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs text-[#5E5250]">Nome completo</span>
                  <input
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs text-[#5E5250]">Telemóvel</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
                  />
                </label>
                {profileMsg && <p className="text-xs text-[#987842]">{profileMsg}</p>}
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[46px] bg-[#171515] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#FAF8F5] hover:bg-[#987842] transition-colors"
                >
                  Guardar alterações
                </button>
              </form>
            )}

            {tab === 'encomendas' && (
              <div className="space-y-4">
                <h2 className="font-serif-display text-2xl text-[#171515]">Histórico de Compras &amp; Rastreio</h2>
                {orders.length === 0 ? (
                  <div className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-10 text-center text-sm text-[#5E5250]">
                    Ainda não realizaste nenhuma encomenda.
                  </div>
                ) : (
                  orders.map((order) => (
                    <article key={order.id} className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8D5D0] pb-3">
                        <div>
                          <p className="font-medium text-[#171515] tabular-nums">{order.orderNumber}</p>
                          <p className="text-xs text-[#5E5250]">
                            {formatDatePt(order.createdAt)} · Rastreio: {order.trackingCode || 'Em emissão'}
                          </p>
                        </div>
                        <span className="text-base font-semibold tabular-nums text-[#171515]">
                          {formatPrice(order.totalCents)}
                        </span>
                      </div>
                      {renderTrackingBar(order.status)}
                      {order.items && order.items.length > 0 && (
                        <ul className="mt-4 space-y-1.5 text-xs text-[#5E5250]">
                          {order.items.map((i) => (
                            <li key={i.id} className="flex justify-between">
                              <span>
                                {i.quantity}× {i.productName} ({i.size} · {i.color})
                              </span>
                              <span className="tabular-nums">{formatPrice(i.unitPriceCents * i.quantity)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  ))
                )}
              </div>
            )}

            {tab === 'favoritos' && (
              <div>
                <h2 className="mb-6 font-serif-display text-2xl text-[#171515]">A Tua Lista de Desejos</h2>
                {wishlistProducts.length === 0 ? (
                  <div className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-10 text-center text-sm text-[#5E5250]">
                    Ainda não adicionaste peças aos favoritos.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                    {wishlistProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isWishlisted
                        onToggleWishlist={onToggleWishlist}
                        onOpenProduct={(slug) => onNavigate(`/produto/${slug}`)}
                        onQuickAdd={onQuickAdd}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'moradas' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-display text-2xl text-[#171515]">Moradas Guardadas</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm((v) => !v)}
                    className="border border-[#171515] px-4 py-2 text-xs font-medium text-[#171515]"
                  >
                    {showAddressForm ? 'Cancelar' : 'Adicionar morada'}
                  </button>
                </div>

                {showAddressForm && (
                  <form
                    onSubmit={handleAddAddress}
                    className="grid grid-cols-1 gap-3.5 sm:gap-4 border border-[#C5A46D]/40 bg-[#FAF8F5] p-4 sm:p-6 sm:grid-cols-2"
                  >
                    <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Etiqueta (ex: Casa)" className="min-h-[44px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                    <input required autoComplete="name" value={addrName} onChange={(e) => setAddrName(e.target.value)} placeholder="Destinatária" className="min-h-[44px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                    <input required autoComplete="street-address" value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} placeholder="Rua, número, andar" className="min-h-[44px] sm:col-span-2 border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                    <input required autoComplete="address-level1" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="Província / Cidade (ex: Luanda)" className="min-h-[44px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                    <input value={addrPostal} onChange={(e) => setAddrPostal(e.target.value)} placeholder="Bairro / Ponto de referência" className="min-h-[44px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                    <input type="tel" inputMode="tel" autoComplete="tel" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Telemóvel (+244)" className="min-h-[44px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                    <label className="flex min-h-[44px] items-center gap-2 text-xs text-[#171515]">
                      <input type="checkbox" checked={addrDefault} onChange={(e) => setAddrDefault(e.target.checked)} className="h-4 w-4 accent-[#C5A46D]" />
                      <span>Definir como principal</span>
                    </label>
                    {addressMsg && (
                      <p className="sm:col-span-2 text-xs text-[#987842]">{addressMsg}</p>
                    )}
                    <button type="submit" className="sm:col-span-2 min-h-[46px] bg-[#171515] py-2.5 text-xs font-medium text-[#FAF8F5]">
                      Guardar morada
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <article key={addr.id} className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-5 flex justify-between gap-3">
                      <div className="text-sm space-y-1">
                        <p className="font-medium text-[#171515]">
                          {addr.label} {addr.isDefault ? '· Principal' : ''}
                        </p>
                        <p className="text-[#5E5250]">{addr.recipientName}</p>
                        <p className="text-[#5E5250]">{addr.street}</p>
                        <p className="text-[#5E5250]">
                          {addr.postalCode} {addr.city}, {addr.country}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label="Remover morada"
                        className="self-start text-[#5E5250] hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
