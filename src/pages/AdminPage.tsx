import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  FolderOpen,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { authFetch } from '../lib/firebase';
import { formatDatePt, formatPrice, ORDER_STATUS_LABELS } from '../lib/format';
import type {
  AdminDashboardDTO,
  CampaignDTO,
  CategoryDTO,
  DiscountCodeDTO,
  OrderDTO,
  ProductColorOption,
  ProductDTO,
  UserProfileDTO,
} from '../types';

interface AdminPageProps {
  user: UserProfileDTO | null;
  authLoading: boolean;
  onSignIn: () => void;
  onRefreshStore: () => Promise<void>;
  onNavigate: (path: string) => void;
}

type AdminSection =
  | 'dashboard'
  | 'produtos'
  | 'categorias'
  | 'encomendas'
  | 'clientes'
  | 'campanhas'
  | 'descontos';

interface CustomerRow extends UserProfileDTO {
  orderCount: number;
  spentCents: number;
}

export function AdminPage({
  user,
  authLoading,
  onSignIn,
  onRefreshStore,
  onNavigate,
}: AdminPageProps) {
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [dashboard, setDashboard] = useState<AdminDashboardDTO | null>(null);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [discounts, setDiscounts] = useState<DiscountCodeDTO[]>([]);
  const [feedback, setFeedback] = useState('');

  // In-memory phone+password admin session (never stored in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [authSource, setAuthSource] = useState<'env' | 'db' | 'unset' | 'unconfigured' | null>(null);
  const [dbAvailable, setDbAvailable] = useState<boolean | null>(null);
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Product Form State
  const [editingProdId, setEditingProdId] = useState<number | null>(null);
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pPrice, setPPrice] = useState('65000');
  const [pPromo, setPPromo] = useState('');
  const [pStock, setPStock] = useState('10');
  const [pSizes, setPSizes] = useState('XS, S, M, L');
  const [pColors, setPColors] = useState('Rosa Nude:#E8D5D0, Champagne:#C5A46D, Preto:#171515');
  const [pImages, setPImages] = useState<string[]>([
    '/assets/aistudio/Fineza_f48ca4f2.jpeg',
  ]);
  const [pIsNew, setPIsNew] = useState(true);
  const [pIsBestseller, setPIsBestseller] = useState(false);
  const [pIsFeatured, setPIsFeatured] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catFeatured, setCatFeatured] = useState(false);

  // Campaign Form State
  const [campTitle, setCampTitle] = useState('');
  const [campSubtitle, setCampSubtitle] = useState('');
  const [campBadge, setCampBadge] = useState('Edição Especial');
  const [campCtaSlug, setCampCtaSlug] = useState('vestidos');
  const [campImg, setCampImg] = useState('/assets/aistudio/Fineza_f48ca4f2.jpeg');

  // Discount Form State
  const [discCode, setDiscCode] = useState('');
  const [discPercent, setDiscPercent] = useState('10');
  const [discMinEuros, setDiscMinEuros] = useState('0');
  const [discMaxUses, setDiscMaxUses] = useState('200');

  const isAuthenticatedAdmin = Boolean(adminToken) || user?.role === 'admin';

  const adminFetch = useCallback(
    async (input: string, init: RequestInit = {}): Promise<Response> => {
      if (adminToken) {
        const headers = new Headers(init.headers);
        headers.set('Authorization', `Bearer ${adminToken}`);
        if (typeof init.body === 'string' && !headers.has('Content-Type')) {
          headers.set('Content-Type', 'application/json');
        }
        return fetch(input, { ...init, headers });
      }
      return authFetch(input, init);
    },
    [adminToken],
  );

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setAuthConfigured(true);
          setAuthSource('unconfigured');
          return;
        }
        const data = await res.json();
        setAuthConfigured(Boolean(data.configured));
        setAuthSource(data.source ?? null);
        setDbAvailable(typeof data.dbAvailable === 'boolean' ? data.dbAvailable : null);
      })
      .catch(() => {
        setAuthConfigured(true);
        setAuthSource('unconfigured');
        setDbAvailable(false);
      });
  }, []);

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3500);
  };

  const loadAll = useCallback(async () => {
    if (!isAuthenticatedAdmin) return;
    try {
      const [dRes, pRes, cRes, oRes, uRes, mRes, xRes] = await Promise.all([
        adminFetch('/api/admin/dashboard'),
        fetch('/api/products?includeInactive=true'),
        fetch('/api/categories'),
        adminFetch('/api/admin/orders'),
        adminFetch('/api/admin/customers'),
        adminFetch('/api/admin/campaigns'),
        adminFetch('/api/admin/discounts'),
      ]);

      if (dRes.status === 401 && adminToken) {
        setAdminToken(null);
        return;
      }
      if (dRes.ok) setDashboard(await dRes.json());
      if (pRes.ok) setProducts((await pRes.json()).products ?? []);
      if (cRes.ok) setCategories((await cRes.json()).categories ?? []);
      if (oRes.ok) setOrders((await oRes.json()).orders ?? []);
      if (uRes.ok) setCustomers((await uRes.json()).customers ?? []);
      if (mRes.ok) setCampaigns((await mRes.json()).campaigns ?? []);
      if (xRes.ok) setDiscounts((await xRes.json()).discounts ?? []);
    } catch {
      flash('Erro ao sincronizar dados do painel.');
    }
  }, [isAuthenticatedAdmin, adminFetch, adminToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePhoneAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const endpoint =
        authConfigured === false && authSource === 'unset'
          ? '/api/admin/auth/setup'
          : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: loginPhone.trim(),
          password: loginPassword,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : null;
      if (!res.ok) {
        setLoginError(
          data?.error ||
            `A API de autenticação respondeu com erro HTTP ${res.status} sem JSON. Confirme que fez o último deploy na Vercel e que ADMIN_PHONE e ADMIN_PASSWORD estão definidos.`,
        );
        return;
      }
      if (!data?.token) {
        setLoginError('Resposta inesperada do servidor. Tente novamente.');
        return;
      }
      setAuthConfigured(true);
      setAuthSource(null);
      setAdminToken(data.token);
      setLoginPassword('');
    } catch {
      setLoginError(
        'Sem ligação ao servidor de autenticação. Verifique as variáveis de ambiente na Vercel.',
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleImageFileUpload = async (e: ChangeEvent<HTMLInputElement>, target: 'product' | 'campaign') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Falha ao ler ficheiro'));
        reader.readAsDataURL(file);
      });
      const res = await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro no upload');
      if (target === 'product') {
        setPImages((prev) => [data.url, ...prev]);
      } else {
        setCampImg(data.url);
      }
      flash('Fotografia carregada com sucesso.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Erro ao carregar fotografia.');
    } finally {
      setUploadingImg(false);
    }
  };

  const parseColors = (raw: string): ProductColorOption[] => {
    return raw
      .split(',')
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair) => {
        const [name, hex] = pair.split(':').map((s) => s.trim());
        return {
          name: name || 'Rosa Nude',
          hex: hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#E8D5D0',
        };
      });
  };

  const resetProductForm = () => {
    setEditingProdId(null);
    setPName('');
    setPDesc('');
    setPCatId('');
    setPPrice('65000');
    setPPromo('');
    setPStock('10');
    setPSizes('XS, S, M, L');
    setPColors('Rosa Nude:#E8D5D0, Champagne:#C5A46D, Preto:#171515');
    setPImages(['/assets/aistudio/Fineza_f48ca4f2.jpeg']);
    setPIsNew(true);
    setPIsBestseller(false);
    setPIsFeatured(false);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const priceCents = Math.round(Number(pPrice.replace(',', '.')) * 100);
    const promoPriceCents = pPromo.trim()
      ? Math.round(Number(pPromo.replace(',', '.')) * 100)
      : null;
    const payload = {
      name: pName.trim(),
      description: pDesc.trim(),
      categoryId: pCatId ? Number(pCatId) : null,
      priceCents,
      promoPriceCents,
      stock: Number(pStock),
      sizes: pSizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: parseColors(pColors),
      images: pImages.filter(Boolean),
      isNew: pIsNew,
      isBestseller: pIsBestseller,
      isFeatured: pIsFeatured,
      isActive: true,
    };

    const res = await adminFetch(
      editingProdId ? `/api/admin/products/${editingProdId}` : '/api/admin/products',
      {
        method: editingProdId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok) {
      flash('Verifique os campos do produto.');
      return;
    }
    resetProductForm();
    flash('Produto guardado.');
    await Promise.all([loadAll(), onRefreshStore()]);
  };

  const handleEditProduct = (p: ProductDTO) => {
    setEditingProdId(p.id);
    setPName(p.name);
    setPDesc(p.description);
    setPCatId(p.categoryId ? String(p.categoryId) : '');
    setPPrice((p.priceCents / 100).toFixed(0));
    setPPromo(p.promoPriceCents ? (p.promoPriceCents / 100).toFixed(0) : '');
    setPStock(String(p.stock));
    setPSizes(p.sizes.join(', '));
    setPColors(p.colors.map((c) => `${c.name}:${c.hex}`).join(', '));
    setPImages(p.images);
    setPIsNew(p.isNew);
    setPIsBestseller(p.isBestseller);
    setPIsFeatured(p.isFeatured);
  };

  const handleDeleteProduct = async (id: number) => {
    await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    flash('Produto removido.');
    await Promise.all([loadAll(), onRefreshStore()]);
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: catName, description: catDesc, isFeatured: catFeatured }),
    });
    if (!res.ok) {
      flash('Não foi possível criar a categoria.');
      return;
    }
    setCatName('');
    setCatDesc('');
    flash('Categoria criada.');
    await Promise.all([loadAll(), onRefreshStore()]);
  };

  const handleUpdateOrder = async (orderId: number, status: string, trackingCode: string) => {
    const res = await adminFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, trackingCode }),
    });
    if (res.ok) {
      flash('Encomenda atualizada.');
      await loadAll();
    }
  };

  const handleToggleRole = async (customerId: number, currentRole: string) => {
    const nextRole = currentRole === 'admin' ? 'customer' : 'admin';
    const res = await adminFetch(`/api/admin/customers/${customerId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      flash('Permissões atualizadas.');
      await loadAll();
    }
  };

  const handleAddCampaign = async (e: FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify({
        title: campTitle,
        subtitle: campSubtitle,
        badgeText: campBadge,
        ctaCategorySlug: campCtaSlug,
        imageUrl: campImg,
        isActive: true,
      }),
    });
    if (res.ok) {
      setCampTitle('');
      setCampSubtitle('');
      flash('Campanha publicada.');
      await Promise.all([loadAll(), onRefreshStore()]);
    } else {
      flash('Erro ao publicar campanha.');
    }
  };

  const handleAddDiscount = async (e: FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/discounts', {
      method: 'POST',
      body: JSON.stringify({
        code: discCode.toUpperCase(),
        discountPercent: Number(discPercent),
        minOrderCents: Math.round(Number(discMinEuros) * 100),
        maxUses: discMaxUses ? Number(discMaxUses) : null,
        isActive: true,
      }),
    });
    if (res.ok) {
      setDiscCode('');
      flash('Código de desconto criado.');
      await loadAll();
    } else {
      flash('Erro ao criar código (verifique se já existe).');
    }
  };

  if (authLoading || authConfigured === null) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-24 text-center text-sm text-[#5E5250]">
        A verificar permissões de administração...
      </main>
    );
  }

  if (!isAuthenticatedAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-20 space-y-6">
        <div className="text-center space-y-2">
          <Lock className="mx-auto h-7 w-7 text-[#C5A46D] stroke-[1.5]" />
          <p className="text-xs tracking-[0.14em] text-[#987842]">GM FASHION · Back-office Angola</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl text-[#171515]">
            {authConfigured === false ? 'Ativar Acesso Admin' : 'Painel Administrativo'}
          </h1>
          <p className="text-sm text-[#5E5250]">
            {authConfigured === false
              ? 'Define o número de telefone e a senha da administração para proteger o painel.'
              : 'Inicia sessão com o teu número de telefone e senha para gerir a loja.'}
          </p>
        </div>

        <form
          onSubmit={handlePhoneAdminSubmit}
          className="border border-[#C5A46D]/40 bg-[#FAF8F5] p-5 sm:p-8 space-y-4"
        >
          {authSource === 'unconfigured' && (
            <div className="border border-[#C5A46D]/50 bg-[#FBF2F0] px-4 py-3 text-xs leading-relaxed text-[#5E5250]">
              Para iniciar sessão no servidor da Vercel, adicione as variáveis{' '}
              <strong className="text-[#171515]">ADMIN_PHONE</strong> e{' '}
              <strong className="text-[#171515]">ADMIN_PASSWORD</strong> (e opcionalmente{' '}
              <strong className="text-[#171515]">SQL_*</strong>) nas definições do projeto.
            </div>
          )}
          <label className="block space-y-1.5">
            <span className="text-xs text-[#5E5250]">Número de telefone (Angola)</span>
            <input
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={loginPhone}
              onChange={(e) => setLoginPhone(e.target.value)}
              placeholder="938 618 968"
              className="w-full min-h-[46px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#5E5250]">Senha</span>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Introduza a senha"
              className="w-full min-h-[46px] border border-[#C5A46D]/45 bg-white px-4 py-2.5 text-base sm:text-sm focus:border-[#C5A46D] focus:outline-none"
            />
          </label>

          {loginError && <p className="text-xs text-red-700">{loginError}</p>}

          <button
            type="submit"
            disabled={loginBusy}
            className="w-full min-h-[46px] bg-[#171515] py-3 text-xs font-medium tracking-[0.08em] text-[#FAF8F5] border border-[#C5A46D]/60 hover:bg-[#987842] transition-colors disabled:opacity-60"
          >
            {loginBusy
              ? 'A validar...'
              : authConfigured === false
                ? 'Ativar e entrar no painel'
                : 'Entrar no painel'}
          </button>

          <div className="gold-hairline my-3" />

          <button
            type="button"
            onClick={onSignIn}
            className="w-full min-h-[44px] border border-[#E8D5D0] py-2.5 text-xs text-[#5E5250] hover:text-[#171515] transition-colors"
          >
            Entrar com conta Google
          </button>
        </form>
      </main>
    );
  }

  const maxCatCount = Math.max(1, ...(dashboard?.topCategories.map((c) => c.count) ?? [1]));

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#C5A46D]/30 pb-5">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#987842]">GM FASHION · Gestão</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl text-[#171515]">
            Painel Administrativo
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {feedback && (
            <span className="text-xs font-medium text-[#987842]">{feedback}</span>
          )}
          {adminToken && (
            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="inline-flex items-center gap-1.5 border border-[#E8D5D0] px-3 py-2 text-xs text-[#5E5250] hover:text-[#171515]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="border border-[#C5A46D]/60 px-4 py-2 text-xs text-[#171515] hover:bg-[#171515] hover:text-[#FAF8F5] transition-colors"
          >
            Ver loja
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="no-scrollbar lg:col-span-3 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {[
            { id: 'dashboard', label: 'Dashboard de Vendas', icon: BarChart3 },
            { id: 'produtos', label: `Produtos & Stock (${products.length})`, icon: ShoppingBag },
            { id: 'categorias', label: `Categorias (${categories.length})`, icon: FolderOpen },
            { id: 'encomendas', label: `Encomendas (${orders.length})`, icon: Package },
            { id: 'clientes', label: `Clientes (${customers.length})`, icon: Users },
            { id: 'campanhas', label: `Campanhas (${campaigns.length})`, icon: Megaphone },
            { id: 'descontos', label: `Descontos (${discounts.length})`, icon: Tag },
          ].map((nav) => {
            const Icon = nav.icon;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setSection(nav.id as AdminSection)}
                className={`flex min-h-[42px] shrink-0 items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 sm:px-4 text-left text-xs sm:text-sm transition-colors border-b-2 lg:border-b-0 lg:border-l-2 ${
                  section === nav.id
                    ? 'border-[#C5A46D] bg-[#FAF8F5] font-medium text-[#171515]'
                    : 'border-transparent text-[#5E5250] hover:text-[#171515]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-[#987842]" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <section className="min-w-0 lg:col-span-9 space-y-6 sm:space-y-8">
          {dbAvailable === false && (
            <div className="border border-[#C5A46D]/50 bg-[#FAF8F5] px-4 py-3.5 sm:px-5 sm:py-4 text-xs leading-relaxed text-[#5E5250]">
              <strong className="text-[#171515]">Sessão administrativa ativa em modo catálogo.</strong>{' '}
              Para guardar novos produtos, encomendas, campanhas e códigos de desconto na Vercel, adicione também as variáveis da base de dados PostgreSQL (<strong className="text-[#171515]">SQL_HOST</strong>, <strong className="text-[#171515]">SQL_USER</strong>, <strong className="text-[#171515]">SQL_PASSWORD</strong>, <strong className="text-[#171515]">SQL_DB_NAME</strong>) e faça Redeploy.
            </div>
          )}

          {/* 1. DASHBOARD */}
          {section === 'dashboard' && dashboard && (
            <div className="space-y-6 sm:space-y-8">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {[
                  { label: 'Receita Total', value: formatPrice(dashboard.metrics.totalRevenueCents) },
                  { label: 'Encomendas', value: String(dashboard.metrics.ordersCount) },
                  { label: 'Clientes Registadas', value: String(dashboard.metrics.customersCount) },
                  { label: 'Ticket Médio', value: formatPrice(dashboard.metrics.averageOrderCents) },
                  { label: 'Produtos no Catálogo', value: String(dashboard.metrics.productsCount) },
                  { label: 'Alertas de Stock Baixo', value: String(dashboard.metrics.lowStockCount) },
                  { label: 'Campanhas Ativas', value: String(dashboard.metrics.activeCampaignsCount) },
                  { label: 'Newsletter', value: String(dashboard.metrics.newsletterCount) },
                ].map((kpi) => (
                  <div key={kpi.label} className="min-w-0 border border-[#C5A46D]/30 bg-[#FAF8F5] p-3.5 sm:p-5">
                    <p className="text-[11px] sm:text-xs text-[#5E5250] leading-snug">{kpi.label}</p>
                    <p className="mt-1.5 sm:mt-2 break-words font-serif-display text-xl sm:text-3xl text-[#171515] tabular-nums leading-tight">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-6">
                  <h2 className="font-serif-display text-2xl text-[#171515] mb-4">
                    Peças por Categoria
                  </h2>
                  <div className="space-y-3">
                    {dashboard.topCategories.map((c) => (
                      <div key={c.categoryName} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#171515]">{c.categoryName}</span>
                          <span className="tabular-nums text-[#5E5250]">{c.count}</span>
                        </div>
                        <div className="h-2 w-full bg-[#E8D5D0]">
                          <div
                            className="h-full gold-metallic-bg"
                            style={{ width: `${(c.count / maxCatCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-6">
                  <h2 className="font-serif-display text-2xl text-[#171515] mb-4">
                    Alertas de Stock Baixo (≤ 6 un.)
                  </h2>
                  {dashboard.lowStockProducts.length === 0 ? (
                    <p className="text-sm text-[#5E5250]">Todo o stock está em níveis confortáveis.</p>
                  ) : (
                    <ul className="divide-y divide-[#E8D5D0] text-sm">
                      {dashboard.lowStockProducts.map((p) => (
                        <li key={p.id} className="flex items-center justify-between py-2.5 gap-3">
                          <span className="truncate text-[#171515]">{p.name}</span>
                          <span className="tabular-nums font-medium text-[#987842]">
                            {p.stock} un.
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUTOS */}
          {section === 'produtos' && (
            <div className="space-y-8">
              <form
                onSubmit={handleSaveProduct}
                className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-display text-2xl text-[#171515]">
                    {editingProdId ? 'Editar Produto' : 'Adicionar Novo Produto'}
                  </h2>
                  {editingProdId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-xs text-[#5E5250] underline"
                    >
                      Cancelar edição
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2">
                  <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Nome da peça" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <select value={pCatId} onChange={(e) => setPCatId(e.target.value)} className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm">
                    <option value="">Selecionar categoria</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input required inputMode="numeric" value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Preço Kz (ex: 65000)" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <input inputMode="numeric" value={pPromo} onChange={(e) => setPPromo(e.target.value)} placeholder="Preço promocional Kz (opcional)" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <input required type="number" inputMode="numeric" min={0} value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="Stock" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <input required value={pSizes} onChange={(e) => setPSizes(e.target.value)} placeholder="Tamanhos (XS, S, M, L)" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <input required value={pColors} onChange={(e) => setPColors(e.target.value)} placeholder="Cores (Nome:#HEX, Nome:#HEX)" className="min-h-[42px] sm:col-span-2 border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <textarea required rows={3} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Descrição editorial da peça" className="sm:col-span-2 border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                </div>

                {/* Image upload */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 border border-[#C5A46D]/55 bg-white px-4 py-2 text-xs text-[#171515] hover:bg-[#FBF2F0]">
                      <Upload className="h-3.5 w-3.5 text-[#987842]" />
                      <span>{uploadingImg ? 'A carregar...' : 'Carregar fotografia'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleImageFileUpload(e, 'product')}
                      />
                    </label>
                    <span className="text-xs text-[#5E5250]">PNG, JPG ou WebP até 3 MB</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pImages.map((img, i) => (
                      <div key={`${img}-${i}`} className="relative h-16 w-14 border border-[#C5A46D]/40 overflow-hidden">
                        <SafeImage src={img} alt="Preview" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute right-0 top-0 bg-[#171515]/80 px-1 text-[10px] text-white"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs text-[#171515]">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={pIsNew} onChange={(e) => setPIsNew(e.target.checked)} className="accent-[#C5A46D]" /> Novidade</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={pIsBestseller} onChange={(e) => setPIsBestseller(e.target.checked)} className="accent-[#C5A46D]" /> Mais vendido</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={pIsFeatured} onChange={(e) => setPIsFeatured(e.target.checked)} className="accent-[#C5A46D]" /> Destaque</label>
                </div>

                <button type="submit" className="inline-flex items-center gap-2 bg-[#171515] px-6 py-2.5 text-xs font-medium text-[#FAF8F5]">
                  <Plus className="h-3.5 w-3.5" />
                  <span>{editingProdId ? 'Guardar alterações' : 'Publicar produto'}</span>
                </button>
              </form>

              {/* Mobile card list */}
              <div className="space-y-3 md:hidden">
                {products.map((p) => (
                  <article key={p.id} className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-3.5 space-y-3">
                    <div className="flex items-start gap-3">
                      <SafeImage src={p.images[0]} alt={p.name} className="h-16 w-14 shrink-0 object-cover object-top" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-medium text-sm text-[#171515] leading-snug line-clamp-2">{p.name}</p>
                        <p className="text-xs text-[#5E5250]">{p.categoryName || '—'}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                          <span className="font-semibold text-[#171515]">{formatPrice(p.promoPriceCents ?? p.priceCents)}</span>
                          <span className="text-[#5E5250]">Stock: {p.stock}</span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 border-t border-[#E8D5D0] pt-2.5">
                      <button
                        type="button"
                        onClick={() => handleEditProduct(p)}
                        className="min-h-[38px] border border-[#C5A46D]/60 bg-white text-xs font-medium text-[#987842]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="min-h-[38px] border border-red-200 bg-white text-xs font-medium text-red-700"
                      >
                        Eliminar
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto border border-[#C5A46D]/30 bg-[#FAF8F5]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#C5A46D]/30 bg-[#F6E6E2] text-[#171515]">
                    <tr>
                      <th className="p-3">Peça</th>
                      <th className="p-3">Categoria</th>
                      <th className="p-3">Preço</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8D5D0]">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 flex items-center gap-3">
                          <SafeImage src={p.images[0]} alt={p.name} className="h-10 w-8 object-cover shrink-0" />
                          <span className="font-medium text-[#171515]">{p.name}</span>
                        </td>
                        <td className="p-3 text-[#5E5250]">{p.categoryName || '—'}</td>
                        <td className="p-3 tabular-nums">
                          {formatPrice(p.promoPriceCents ?? p.priceCents)}
                        </td>
                        <td className="p-3 tabular-nums">{p.stock}</td>
                        <td className="p-3 text-right whitespace-nowrap space-x-3">
                          <button type="button" onClick={() => handleEditProduct(p)} className="text-[#987842] hover:underline">Editar</button>
                          <button type="button" onClick={() => handleDeleteProduct(p.id)} className="text-red-700 hover:underline">Eliminar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. CATEGORIAS */}
          {section === 'categorias' && (
            <div className="space-y-6">
              <form onSubmit={handleAddCategory} className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-4 sm:p-6 grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-3">
                <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Nova categoria" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Descrição breve" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <div className="flex items-center justify-between gap-3">
                  <label className="flex min-h-[42px] items-center gap-2 text-xs"><input type="checkbox" checked={catFeatured} onChange={(e) => setCatFeatured(e.target.checked)} className="h-4 w-4 accent-[#C5A46D]" /> Destaque</label>
                  <button type="submit" className="min-h-[42px] bg-[#171515] px-5 py-2 text-xs font-medium text-[#FAF8F5]">Adicionar</button>
                </div>
              </form>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => (
                  <div key={c.id} className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-[#171515]">{c.name}</p>
                      <p className="text-xs text-[#5E5250] tabular-nums">{c.productCount ?? 0} peças</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await adminFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                        if (res.ok) {
                          flash('Categoria removida.');
                          await Promise.all([loadAll(), onRefreshStore()]);
                        } else {
                          flash('Erro ao remover categoria.');
                        }
                      }}
                      className="text-[#5E5250] hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. ENCOMENDAS */}
          {section === 'encomendas' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-10 text-center text-sm text-[#5E5250]">
                  Ainda não existem encomendas registadas.
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-[#171515] tabular-nums">{o.orderNumber}</p>
                        <p className="text-xs text-[#5E5250]">
                          {o.customerName} · {o.customerEmail} · {formatDatePt(o.createdAt)}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">{formatPrice(o.totalCents)}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2 border-t border-[#E8D5D0]">
                      <select
                        value={o.status}
                        onChange={(e) => handleUpdateOrder(o.id, e.target.value, o.trackingCode || '')}
                        className="min-h-[42px] border border-[#C5A46D]/45 bg-white px-3 py-1.5 text-base sm:text-xs"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>{lbl}</option>
                        ))}
                      </select>
                      <input
                        defaultValue={o.trackingCode || ''}
                        placeholder="Código de rastreio"
                        onBlur={(e) => {
                          if (e.target.value !== (o.trackingCode || '')) {
                            handleUpdateOrder(o.id, o.status, e.target.value);
                          }
                        }}
                        className="min-h-[42px] flex-1 border border-[#C5A46D]/45 bg-white px-3 py-1.5 text-base sm:text-xs"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 5. CLIENTES */}
          {section === 'clientes' && (
            <>
              <div className="space-y-3 md:hidden">
                {customers.map((c) => (
                  <article key={c.id} className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-[#171515] truncate">{c.fullName || '—'}</p>
                        <p className="text-[#5E5250] break-all">{c.email}</p>
                      </div>
                      <span className="shrink-0 border border-[#C5A46D]/40 bg-white px-2 py-0.5 text-[11px] text-[#987842]">
                        {c.role === 'admin' ? 'Admin' : 'Cliente'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8D5D0] pt-2 tabular-nums">
                      <span className="text-[#5E5250]">{c.orderCount} encomendas</span>
                      <span className="font-semibold text-[#171515]">{formatPrice(c.spentCents)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleRole(c.id, c.role)}
                      className="w-full min-h-[38px] border border-[#C5A46D]/60 bg-white font-medium text-[#987842]"
                    >
                      {c.role === 'admin' ? 'Tornar cliente' : 'Promover admin'}
                    </button>
                  </article>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto border border-[#C5A46D]/30 bg-[#FAF8F5]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#C5A46D]/30 bg-[#F6E6E2]">
                    <tr>
                      <th className="p-3">Cliente</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Encomendas</th>
                      <th className="p-3">Total Gasto</th>
                      <th className="p-3">Perfil</th>
                      <th className="p-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8D5D0]">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 font-medium">{c.fullName || '—'}</td>
                        <td className="p-3 text-[#5E5250]">{c.email}</td>
                        <td className="p-3 tabular-nums">{c.orderCount}</td>
                        <td className="p-3 tabular-nums">{formatPrice(c.spentCents)}</td>
                        <td className="p-3">{c.role === 'admin' ? 'Admin' : 'Cliente'}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleRole(c.id, c.role)}
                            className="text-[#987842] hover:underline"
                          >
                            {c.role === 'admin' ? 'Tornar cliente' : 'Promover admin'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* 6. CAMPANHAS */}
          {section === 'campanhas' && (
            <div className="space-y-6">
              <form onSubmit={handleAddCampaign} className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-4 sm:p-6 grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2">
                <input required value={campTitle} onChange={(e) => setCampTitle(e.target.value)} placeholder="Título da campanha" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <input value={campBadge} onChange={(e) => setCampBadge(e.target.value)} placeholder="Etiqueta (ex: Edição Especial)" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <input value={campSubtitle} onChange={(e) => setCampSubtitle(e.target.value)} placeholder="Subtítulo editorial" className="min-h-[42px] sm:col-span-2 border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <select value={campCtaSlug} onChange={(e) => setCampCtaSlug(e.target.value)} className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm">
                  <option value="">Toda a coleção</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
                <label className="inline-flex min-h-[42px] cursor-pointer items-center justify-center sm:justify-start gap-2 border border-[#C5A46D]/50 bg-white px-4 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5 shrink-0 text-[#987842]" />
                  <span>Carregar imagem da campanha</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleImageFileUpload(e, 'campaign')} />
                </label>
                <button type="submit" className="sm:col-span-2 min-h-[44px] bg-[#171515] py-2.5 text-xs font-medium text-[#FAF8F5]">
                  Publicar campanha
                </button>
              </form>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {campaigns.map((camp) => (
                  <div key={camp.id} className="border border-[#C5A46D]/30 bg-[#FAF8F5] overflow-hidden">
                    <SafeImage src={camp.imageUrl} alt={camp.title} className="h-40 w-full object-cover object-top" />
                    <div className="p-4 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-serif-display text-xl text-[#171515]">{camp.title}</p>
                        <p className="text-xs text-[#5E5250] mt-1">{camp.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await adminFetch(`/api/admin/campaigns/${camp.id}`, { method: 'DELETE' });
                          if (res.ok) {
                            flash('Campanha removida.');
                            await Promise.all([loadAll(), onRefreshStore()]);
                          } else {
                            flash('Erro ao remover campanha.');
                          }
                        }}
                        className="text-[#5E5250] hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. DESCONTOS */}
          {section === 'descontos' && (
            <div className="space-y-6">
              <form onSubmit={handleAddDiscount} className="border border-[#C5A46D]/35 bg-[#FAF8F5] p-4 sm:p-6 grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-4">
                <input required value={discCode} onChange={(e) => setDiscCode(e.target.value)} placeholder="CÓDIGO (ex: ROSA15)" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm uppercase" />
                <input required type="number" inputMode="numeric" min={1} max={90} value={discPercent} onChange={(e) => setDiscPercent(e.target.value)} placeholder="Desconto (%)" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <input type="number" inputMode="numeric" min={0} value={discMinEuros} onChange={(e) => setDiscMinEuros(e.target.value)} placeholder="Mínimo Kz" className="min-h-[42px] border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                <div className="flex gap-2">
                  <input type="number" inputMode="numeric" min={1} value={discMaxUses} onChange={(e) => setDiscMaxUses(e.target.value)} placeholder="Limite" className="min-h-[42px] w-24 border border-[#C5A46D]/40 bg-white px-3 py-2 text-base sm:text-sm" />
                  <button type="submit" className="min-h-[42px] flex-1 bg-[#171515] px-4 py-2 text-xs font-medium text-[#FAF8F5]">Criar</button>
                </div>
              </form>

              <div className="space-y-3 md:hidden">
                {discounts.map((d) => (
                  <article key={d.id} className="border border-[#C5A46D]/30 bg-[#FAF8F5] p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tracking-wider text-sm text-[#987842]">{d.code}</span>
                      <span className="tabular-nums font-semibold text-[#171515]">−{d.discountPercent}%</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-[#5E5250] tabular-nums">
                      <span>Mínimo: {formatPrice(d.minOrderCents)}</span>
                      <span>Uso: {d.usedCount} / {d.maxUses ?? '∞'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await adminFetch(`/api/admin/discounts/${d.id}`, { method: 'DELETE' });
                        if (res.ok) {
                          flash('Código removido.');
                          await loadAll();
                        } else {
                          flash('Erro ao remover código.');
                        }
                      }}
                      className="w-full min-h-[38px] border border-red-200 bg-white font-medium text-red-700"
                    >
                      Remover
                    </button>
                  </article>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto border border-[#C5A46D]/30 bg-[#FAF8F5]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#C5A46D]/30 bg-[#F6E6E2]">
                    <tr>
                      <th className="p-3">Código</th>
                      <th className="p-3">Desconto</th>
                      <th className="p-3">Mínimo</th>
                      <th className="p-3">Utilizações</th>
                      <th className="p-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8D5D0]">
                    {discounts.map((d) => (
                      <tr key={d.id}>
                        <td className="p-3 font-semibold tracking-wider text-[#987842]">{d.code}</td>
                        <td className="p-3 tabular-nums">−{d.discountPercent}%</td>
                        <td className="p-3 tabular-nums">{formatPrice(d.minOrderCents)}</td>
                        <td className="p-3 tabular-nums">
                          {d.usedCount} / {d.maxUses ?? '∞'}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await adminFetch(`/api/admin/discounts/${d.id}`, { method: 'DELETE' });
                              if (res.ok) {
                                flash('Código removido.');
                                await loadAll();
                              } else {
                                flash('Erro ao remover código.');
                              }
                            }}
                            className="text-red-700 hover:underline"
                          >
                            Remover
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
