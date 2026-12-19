export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface CategoryDTO {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isFeatured: boolean;
  productCount?: number;
}

export interface ProductDTO {
  id: number;
  slug: string;
  name: string;
  description: string;
  categoryId: number | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  priceCents: number;
  promoPriceCents: number | null;
  stock: number;
  sizes: string[];
  colors: ProductColorOption[];
  images: string[];
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  collectionTag: string | null;
  careNotes: string | null;
  isActive: boolean;
}

export interface CampaignDTO {
  id: number;
  title: string;
  subtitle: string | null;
  ctaLabel: string;
  ctaCategorySlug: string | null;
  imageUrl: string | null;
  badgeText: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface DiscountCodeDTO {
  id: number;
  code: string;
  discountPercent: number;
  minOrderCents: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

export interface CartItem {
  key: string; // `${productId}-${size}-${color}`
  productId: number;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  unitPriceCents: number;
  originalPriceCents: number;
  quantity: number;
  maxStock: number;
}

export interface UserProfileDTO {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: 'customer' | 'admin' | string;
  createdAt?: string;
}

export interface AddressDTO {
  id: number;
  label: string;
  recipientName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

export interface OrderItemDTO {
  id: number;
  productId: number | null;
  productName: string;
  productImage: string | null;
  size: string;
  color: string;
  quantity: number;
  unitPriceCents: number;
}

export interface OrderDTO {
  id: number;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string | null;
  shippingAddress: {
    recipientName: string;
    street: string;
    city: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  deliveryMethod: string;
  paymentMethod: string;
  discountCode: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  status: string;
  trackingCode: string | null;
  createdAt: string;
  items?: OrderItemDTO[];
}

export interface AdminDashboardDTO {
  metrics: {
    totalRevenueCents: number;
    ordersCount: number;
    customersCount: number;
    productsCount: number;
    lowStockCount: number;
    activeCampaignsCount: number;
    newsletterCount: number;
    averageOrderCents: number;
  };
  revenueByStatus: Array<{ status: string; count: number; totalCents: number }>;
  topCategories: Array<{ categoryName: string; count: number }>;
  lowStockProducts: ProductDTO[];
  recentOrders: OrderDTO[];
}
