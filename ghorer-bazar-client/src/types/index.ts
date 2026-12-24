export interface ProductVariation {
  _id?: string;
  label: string;
  color?: string;
  colorImage?: string;
  size?: string;
  customValue?: string;
  price: number;
  stock: number;
  sku?: string;
  active: boolean;
}

export interface Product {
  _id: string;
  title: string;
  slug: string;
  sku?: string;
  categorySlug: string;
  categoryName?: string;
  brandSlug?: string;
  brandName?: string;
  collections?: string[];
  shortDescription?: string;
  description?: string;
  keyFeatures?: string[];
  benefits?: string[];
  origin?: string;
  weight?: string;
  price: number;
  regularPrice: number;
  salePrice?: number | null;
  costPrice?: number;
  discountBadge?: string;
  badgeText?: string;
  badges?: string[];
  image: string;
  images?: string[];
  stock: number;
  lowStockThreshold?: number;
  hasVariations?: boolean;
  customAttributeLabel?: string;
  colors?: { name: string; hex?: string; image?: string }[];
  sizes?: string[];
  customValues?: string[];
  variations?: ProductVariation[];
  isFeatured?: boolean;
  isTopSelling?: boolean;
  isOffer?: boolean;
  isPreOrder?: boolean;
  sortOrder?: number;
  status?: 'active' | 'draft' | 'archived';
  rating?: number;
  reviewCount?: number;
  salesCount?: number;
  metaTitle?: string;
  metaKeywords?: string;
  metaDescription?: string;
  createdAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentSlug?: string | null;
  sortOrder: number;
  homeSortOrder: number;
  homeVisible: boolean;
  status: 'active' | 'inactive';
  productCount?: number;
}

export interface Brand {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  sortOrder: number;
  status: 'active' | 'inactive';
  productCount?: number;
}

export interface Combo {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  image: string;
  price: number;
  originalPrice: number;
  saveBadge?: string;
  items?: { productSlug?: string; title: string; quantity: number }[];
  stock: number;
  sortOrder: number;
  status: 'active' | 'inactive';
}

export interface HeroSlide {
  _id: string;
  title: string;
  subtitle?: string;
  desktopImage: string;
  mobileImage: string;
  buttonText?: string;
  buttonLink: string;
  sortOrder: number;
  isActive: boolean;
}

export interface HeroBadge {
  _id: string;
  icon: string;
  text: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Testimonial {
  _id: string;
  name: string;
  role: string;
  quote: string;
  avatar?: string;
  slideImage?: string;
  rating?: number;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  _id: string;
  location: 'mobile' | 'header' | 'catnav';
  label: string;
  href: string;
  children?: { label: string; href: string }[];
  sortOrder: number;
  isActive: boolean;
}

export interface HomepageSection {
  _id: string;
  key: string;
  type: string;
  title: string;
  subtitle?: string;
  collectionSlug?: string;
  viewAllHref?: string;
  sortOrder: number;
  isActive: boolean;
  config?: Record<string, any>;
  products?: Product[];
}

export interface CmsPage {
  _id: string;
  title: string;
  slug: string;
  content: string;
  showInFooter: boolean;
  footerGroup: string;
  sortOrder: number;
  status: 'published' | 'draft';
  updatedAt?: string;
}

export interface Faq {
  _id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
}

export interface FeatureItem {
  _id: string;
  icon: string;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PopupAd {
  _id: string;
  title: string;
  body: string;
  imageUrl?: string;
  buttonText?: string;
  buttonLink?: string;
  delaySeconds: number;
  autoCloseSeconds: number;
  frequency: 'once_per_session' | 'once_per_day' | 'always';
  targetPages: string[];
  targetDevices: 'all' | 'desktop' | 'mobile';
  startsAt?: string | null;
  endsAt?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface LandingPage {
  _id: string;
  productId?: any;
  productSlug?: string;
  title: string;
  slug: string;
  badgeText?: string;
  shortDescription?: string;
  description?: string;
  regularPrice?: number | null;
  salePrice?: number | null;
  discountText?: string;
  stockText?: string;
  stockQuantity?: number | null;
  heroImage?: string;
  gallery?: { url: string; alt?: string; sortOrder?: number }[];
  features?: { icon?: string; title: string; body: string }[];
  highlights?: { icon?: string; title: string; body: string }[];
  specs?: { icon?: string; title: string; body: string }[];
  reassurances?: { icon?: string; title: string; body: string }[];
  ctaText: string;
  ctaNote?: string;
  shippingInfo?: string;
  deliveryInfo?: string;
  sections?: {
    benefits: boolean;
    details: boolean;
    gallery: boolean;
    pricing: boolean;
    delivery: boolean;
    order: boolean;
    extra: boolean;
  };
  metaTitle?: string;
  metaDescription?: string;
  status: 'published' | 'draft';
  createdAt?: string;
  updatedAt?: string;
}

export interface StorefrontHomeData {
  sections: HomepageSection[];
  heroSlides: HeroSlide[];
  heroBadges: HeroBadge[];
  categories: Category[];
  brands: Brand[];
  topSelling: Product[];
  combos: Combo[];
  testimonials: Testimonial[];
  features: FeatureItem[];
  popups: PopupAd[];
  cartUpsells: Product[];
  menus: {
    header: MenuItem[];
    catnav: MenuItem[];
    mobile: MenuItem[];
  };
  settings: Record<string, any>;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: 'admin' | 'manager' | 'staff' | 'customer';
  roles?: string[];
  permissions?: string[];
  avatarUrl?: string;
  referralCode?: string;
  addresses?: any[];
  wishlist?: Product[];
  specialDays?: any[];
}
