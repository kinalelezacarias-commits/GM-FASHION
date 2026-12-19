import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  campaigns,
  categories,
  discountCodes,
  products,
  type ProductColorOption,
} from './schema.ts';

export const IMG = {
  vestidoFloral: '/assets/aistudio/Fineza_f48ca4f2.jpeg',
  conjuntoCamadas: '/assets/aistudio/ff_85282e7e.jpeg',
  conjuntoBrancoPreto: '/assets/aistudio/Fnz_a24024e7.jpeg',
  topsMangaComprida: '/assets/aistudio/Finezap_7d890a1a.jpeg',
  saiasCetim: '/assets/aistudio/saias_90de76b4.jpeg',
} as const;

const SEED_CATEGORIES = [
  { slug: 'vestidos', name: 'Vestidos', description: 'Vestidos rodados florais e silhuetas marcantes para ocasiões especiais.', imageUrl: IMG.vestidoFloral, sortOrder: 1, isFeatured: true },
  { slug: 'conjuntos', name: 'Conjuntos', description: 'Conjuntos coordenados modernos com cortes femininos e elegantes.', imageUrl: IMG.conjuntoCamadas, sortOrder: 2, isFeatured: true },
  { slug: 'roupa-elegante', name: 'Roupa elegante', description: 'Peças sofisticadas com acabamentos de destaque para eventos e noites.', imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 3, isFeatured: true },
  { slug: 'tops', name: 'Tops', description: 'Essenciais versáteis de manga comprida em tons neutros e suaves.', imageUrl: IMG.topsMangaComprida, sortOrder: 4, isFeatured: true },
  { slug: 'saias', name: 'Saias', description: 'Saias midi em cetim luminoso disponíveis numa paleta exclusiva de cores.', imageUrl: IMG.saiasCetim, sortOrder: 5, isFeatured: true },
  { slug: 'blazers', name: 'Blazers', description: 'Estrutura impecável com detalhes refinados.', imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 6, isFeatured: false },
  { slug: 'bolsas', name: 'Bolsas', description: 'Carteiras e malas femininas selecionadas.', imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 7, isFeatured: false },
  { slug: 'calcado', name: 'Calçado', description: 'Sandálias e saltos finos para completar o visual.', imageUrl: IMG.conjuntoCamadas, sortOrder: 8, isFeatured: false },
  { slug: 'blusas', name: 'Blusas', description: 'Tecidos leves com caimento feminino suave.', imageUrl: IMG.topsMangaComprida, sortOrder: 9, isFeatured: false },
  { slug: 'camisas', name: 'Camisas', description: 'Clássicos intemporais reinterpretados.', imageUrl: IMG.topsMangaComprida, sortOrder: 10, isFeatured: false },
  { slug: 't-shirts', name: 'T-shirts', description: 'Básicos de corte limpo e conforto diário.', imageUrl: IMG.topsMangaComprida, sortOrder: 11, isFeatured: false },
  { slug: 'calcas', name: 'Calças', description: 'Cintura alta e fluidez elegante.', imageUrl: IMG.saiasCetim, sortOrder: 12, isFeatured: false },
  { slug: 'jeans', name: 'Jeans', description: 'Denim refinado com modelagem feminina.', imageUrl: IMG.topsMangaComprida, sortOrder: 13, isFeatured: false },
  { slug: 'macacoes', name: 'Macacões', description: 'Elegância numa única peça com detalhe cintado.', imageUrl: IMG.vestidoFloral, sortOrder: 14, isFeatured: false },
  { slug: 'casacos', name: 'Casacos', description: 'Sobretudos e casacos curtos de acabamento premium.', imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 15, isFeatured: false },
  { slug: 'roupa-casual', name: 'Roupa casual', description: 'Descontração sofisticada para o dia a dia.', imageUrl: IMG.conjuntoCamadas, sortOrder: 16, isFeatured: false },
  { slug: 'acessorios', name: 'Acessórios', description: 'Detalhes que completam a assinatura de cada look.', imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 17, isFeatured: false },
];

interface SeedProduct {
  slug: string;
  name: string;
  description: string;
  categorySlug: string;
  priceCents: number;
  promoPriceCents: number | null;
  stock: number;
  sizes: string[];
  colors: ProductColorOption[];
  images: string[];
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  collectionTag: string;
  careNotes: string;
}

const SEED_PRODUCTS: SeedProduct[] = [
  {
    slug: 'vestido-floral-riscas-gm',
    name: 'Vestido Floral às Riscas',
    description: 'Vestido rodado elegante com corpete estruturado, decote frente única com abertura delicada em V e estampa floral sobre riscas verticais. Disponível nas versões rosa com flores e verde lima com flores azuis.',
    categorySlug: 'vestidos',
    priceCents: 4500000, // 45 000 Kz
    promoPriceCents: 3800000, // 38 000 Kz
    stock: 12,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Rosa Floral', hex: '#D98AB3' },
      { name: 'Verde Lima Floral', hex: '#A8BD52' },
    ],
    images: [IMG.vestidoFloral],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: 'Destaque GM',
    careNotes: 'Lavar a frio com sabão neutro. Engomar suavemente pelo avesso.',
  },
  {
    slug: 'conjunto-top-saia-camadas',
    name: 'Conjunto Top & Saia em Camadas',
    description: 'Conjunto vibrante e feminino composto por top curto de alças largas franzidas e saia comprida volumosa em camadas fluidas. Ideal para dias de sol, passeios e celebrações ao ar livre.',
    categorySlug: 'conjuntos',
    priceCents: 3600000, // 36 000 Kz
    promoPriceCents: null,
    stock: 14,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Azul Celeste', hex: '#6EA8E5' },
      { name: 'Vermelho Intenso', hex: '#C81D25' },
    ],
    images: [IMG.conjuntoCamadas],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: 'Coleção Sol',
    careNotes: 'Lavar a 30°C em ciclo suave. Secar à sombra.',
  },
  {
    slug: 'conjunto-elegance-pesponto',
    name: 'Conjunto Elegance Branco & Preto',
    description: 'Conjunto sofisticado de duas peças em malha canelada encorpada branca com pesponto preto contrastante, bolsos frontais com lapela e botões metálicos. Corte ajustado que valoriza a silhueta.',
    categorySlug: 'roupa-elegante',
    priceCents: 4200000, // 42 000 Kz
    promoPriceCents: 3500000, // 35 000 Kz
    stock: 9,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Branco com Preto', hex: '#F6F5F2' },
    ],
    images: [IMG.conjuntoBrancoPreto],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: 'Assinatura GM',
    careNotes: 'Lavar delicadamente em água fria com cores semelhantes.',
  },
  {
    slug: 'tops-manga-comprida-essencia',
    name: 'Top Manga Comprida Essência',
    description: 'Top ajustado de gola redonda e manga comprida em malha macia e confortável. Peça essencial e versátil para combinar com saias em cetim, jeans ou calças de alfaiataria.',
    categorySlug: 'tops',
    priceCents: 1800000, // 18 000 Kz
    promoPriceCents: null,
    stock: 25,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Preto', hex: '#171515' },
      { name: 'Branco', hex: '#FAF8F5' },
      { name: 'Azul Bebé', hex: '#B9D6F2' },
    ],
    images: [IMG.topsMangaComprida],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: 'Essenciais',
    careNotes: 'Lavar a 30°C. Não usar lixívia.',
  },
  {
    slug: 'saia-midi-cetim-luminoso',
    name: 'Saia Midi em Cetim Luminoso',
    description: 'Saia midi cortada em viés em cetim fluido de brilho sedoso e movimento impecável. Disponível numa ampla paleta de cores para criar looks casuais ou sofisticados.',
    categorySlug: 'saias',
    priceCents: 2400000, // 24 000 Kz
    promoPriceCents: 1950000, // 19 500 Kz
    stock: 20,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Preto', hex: '#171515' },
      { name: 'Rosa Suave', hex: '#DFA5B2' },
      { name: 'Verde Esmeralda', hex: '#0F4C4C' },
      { name: 'Azul Marinho', hex: '#1B2D52' },
      { name: 'Verde Oliva', hex: '#7D8B52' },
      { name: 'Vinho', hex: '#5D1521' },
      { name: 'Champagne', hex: '#D8CCB8' },
      { name: 'Azul Celeste', hex: '#94B8DC' },
      { name: 'Castanho', hex: '#432B1E' },
      { name: 'Vermelho', hex: '#8F161B' },
    ],
    images: [IMG.saiasCetim],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: 'Paleta Cetim',
    careNotes: 'Passar suavemente a vapor pelo avesso.',
  },
];

const SEED_CAMPAIGNS = [
  {
    title: 'A Elegância Começa em Ti',
    subtitle: 'Descobre os nossos novos vestidos florais, conjuntos em camadas e saias midi em cetim luminoso — disponíveis em Angola.',
    ctaLabel: 'Descobrir coleção',
    ctaCategorySlug: 'vestidos',
    imageUrl: IMG.vestidoFloral,
    badgeText: 'Nova Coleção',
    isActive: true,
    sortOrder: 1,
  },
  {
    title: 'Saias em Cetim & Conjuntos Chic',
    subtitle: 'Peças versáteis com caimento impecável e cores vibrantes para realçar a tua presença em qualquer ocasião.',
    ctaLabel: 'Ver saias em cetim',
    ctaCategorySlug: 'saias',
    imageUrl: IMG.saiasCetim,
    badgeText: 'Destaque da Boutique',
    isActive: true,
    sortOrder: 2,
  },
];

const SEED_DISCOUNTS = [
  { code: 'GM10', discountPercent: 10, minOrderCents: 0, maxUses: 500, isActive: true },
  { code: 'ELEGANCIA15', discountPercent: 15, minOrderCents: 8000000, maxUses: 200, isActive: true },
  { code: 'BEMVINDA20', discountPercent: 20, minOrderCents: 12000000, maxUses: 100, isActive: true },
];

export async function ensureSeedData(): Promise<void> {
  try {
    const existingCats = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(categories);
    if ((existingCats[0]?.count ?? 0) === 0) {
      for (const cat of SEED_CATEGORIES) {
        await db.insert(categories).values(cat).onConflictDoNothing({ target: categories.slug });
      }
    }

    const existingProds = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products);
    if ((existingProds[0]?.count ?? 0) === 0) {
      const allCats = await db.select().from(categories);
      const catIdBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

      for (const p of SEED_PRODUCTS) {
        const categoryId = catIdBySlug.get(p.categorySlug) ?? null;
        await db
          .insert(products)
          .values({
            slug: p.slug,
            name: p.name,
            description: p.description,
            categoryId,
            priceCents: p.priceCents,
            promoPriceCents: p.promoPriceCents,
            stock: p.stock,
            sizes: p.sizes,
            colors: p.colors,
            images: p.images,
            isNew: p.isNew,
            isBestseller: p.isBestseller,
            isFeatured: p.isFeatured,
            collectionTag: p.collectionTag,
            careNotes: p.careNotes,
            isActive: true,
          })
          .onConflictDoNothing({ target: products.slug });
      }
    }

    const existingCampaigns = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campaigns);
    if ((existingCampaigns[0]?.count ?? 0) === 0) {
      for (const c of SEED_CAMPAIGNS) {
        await db.insert(campaigns).values(c);
      }
    }

    const existingDiscounts = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(discountCodes);
    if ((existingDiscounts[0]?.count ?? 0) === 0) {
      for (const d of SEED_DISCOUNTS) {
        await db
          .insert(discountCodes)
          .values(d)
          .onConflictDoNothing({ target: discountCodes.code });
      }
    }
  } catch (err) {
    console.error('Seed check error:', err);
  }
}

export async function getCategoryBySlug(slug: string) {
  const [cat] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return cat ?? null;
}
