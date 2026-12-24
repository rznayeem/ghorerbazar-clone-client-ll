import mongoose, { Schema, Document } from 'mongoose';

// 1. Homepage Sections (Drag & Drop Section Manager)
export interface IHomepageSection extends Document {
  key: string;
  type: 'hero' | 'categories' | 'top_selling' | 'brands' | 'product_slider' | 'combos' | 'banner_grid' | 'just_for_you' | 'testimonials' | 'features' | 'custom_html';
  title: string;
  subtitle?: string;
  collectionSlug?: string;
  viewAllHref?: string;
  sortOrder: number;
  isActive: boolean;
  config?: Record<string, any>;
}

export const HomepageSection = mongoose.model<IHomepageSection>(
  'HomepageSection',
  new Schema<IHomepageSection>(
    {
      key: { type: String, required: true, unique: true },
      type: { type: String, required: true },
      title: { type: String, default: '' },
      subtitle: { type: String, default: '' },
      collectionSlug: { type: String, default: '' },
      viewAllHref: { type: String, default: '' },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
      config: { type: Schema.Types.Mixed, default: {} },
    },
    { timestamps: true },
  ),
);

// 2. Hero Slides
export interface IHeroSlide extends Document {
  title: string;
  subtitle?: string;
  desktopImage: string;
  mobileImage: string;
  buttonText?: string;
  buttonLink: string;
  sortOrder: number;
  isActive: boolean;
}

export const HeroSlide = mongoose.model<IHeroSlide>(
  'HeroSlide',
  new Schema<IHeroSlide>(
    {
      title: { type: String, default: 'Banner' },
      subtitle: { type: String, default: '' },
      desktopImage: { type: String, required: true },
      mobileImage: { type: String, required: true },
      buttonText: { type: String, default: '' },
      buttonLink: { type: String, default: '/collections/offer-zone' },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// 3. Hero Trust Badges
export interface IHeroBadge extends Document {
  icon: string;
  text: string;
  sortOrder: number;
  isActive: boolean;
}

export const HeroBadge = mongoose.model<IHeroBadge>(
  'HeroBadge',
  new Schema<IHeroBadge>(
    {
      icon: { type: String, default: 'shield-check' },
      text: { type: String, required: true },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// 4. Testimonial / Review Slides
export interface ITestimonial extends Document {
  name: string;
  role: string;
  quote: string;
  avatar?: string;
  slideImage?: string;
  rating: number;
  sortOrder: number;
  isActive: boolean;
}

export const Testimonial = mongoose.model<ITestimonial>(
  'Testimonial',
  new Schema<ITestimonial>(
    {
      name: { type: String, required: true },
      role: { type: String, default: 'Customer' },
      quote: { type: String, default: '' },
      avatar: { type: String, default: '' },
      slideImage: { type: String, default: '' },
      rating: { type: Number, default: 5 },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// 5. Menu Manager (mobile, header, catnav)
export interface IMenuItem extends Document {
  location: 'mobile' | 'header' | 'catnav';
  label: string;
  href: string;
  children: { label: string; href: string }[];
  sortOrder: number;
  isActive: boolean;
}

export const MenuItem = mongoose.model<IMenuItem>(
  'MenuItem',
  new Schema<IMenuItem>(
    {
      location: { type: String, enum: ['mobile', 'header', 'catnav'], required: true, index: true },
      label: { type: String, required: true },
      href: { type: String, required: true },
      children: [{ label: String, href: String }],
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// 6. Popup Ads
export interface IPopupAd extends Document {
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
  startsAt?: Date | null;
  endsAt?: Date | null;
  sortOrder: number;
  isActive: boolean;
}

export const PopupAd = mongoose.model<IPopupAd>(
  'PopupAd',
  new Schema<IPopupAd>(
    {
      title: { type: String, required: true },
      body: { type: String, default: '' },
      imageUrl: { type: String, default: '' },
      buttonText: { type: String, default: 'Shop Now' },
      buttonLink: { type: String, default: '/collections/offer-zone' },
      delaySeconds: { type: Number, default: 3 },
      autoCloseSeconds: { type: Number, default: 0 },
      frequency: { type: String, enum: ['once_per_session', 'once_per_day', 'always'], default: 'once_per_session' },
      targetPages: { type: [String], default: ['home'] },
      targetDevices: { type: String, enum: ['all', 'desktop', 'mobile'], default: 'all' },
      startsAt: { type: Date, default: null },
      endsAt: { type: Date, default: null },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: false },
    },
    { timestamps: true },
  ),
);

// 7. FAQs
export interface IFaq extends Document {
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
}

export const Faq = mongoose.model<IFaq>(
  'Faq',
  new Schema<IFaq>(
    {
      question: { type: String, required: true },
      answer: { type: String, required: true },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// 8. Features (USP Strip)
export interface IFeatureItem extends Document {
  icon: string;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export const FeatureItem = mongoose.model<IFeatureItem>(
  'FeatureItem',
  new Schema<IFeatureItem>(
    {
      icon: { type: String, default: 'shield-check' },
      title: { type: String, required: true },
      description: { type: String, default: '' },
      sortOrder: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// 9. CMS Pages (/page/[slug])
export interface ICmsPage extends Document {
  title: string;
  slug: string;
  content: string;
  showInFooter: boolean;
  footerGroup: 'information' | 'support' | 'policy' | 'none';
  sortOrder: number;
  status: 'published' | 'draft';
}

export const CmsPage = mongoose.model<ICmsPage>(
  'CmsPage',
  new Schema<ICmsPage>(
    {
      title: { type: String, required: true },
      slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
      content: { type: String, default: '' },
      showInFooter: { type: Boolean, default: true },
      footerGroup: { type: String, enum: ['information', 'support', 'policy', 'none'], default: 'information' },
      sortOrder: { type: Number, default: 0 },
      status: { type: String, enum: ['published', 'draft'], default: 'published' },
    },
    { timestamps: true },
  ),
);

// 10. Landing Pages (/lp/[slug])
export interface ILandingPage extends Document {
  productId?: mongoose.Types.ObjectId | null;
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
  gallery: { url: string; alt?: string; sortOrder?: number }[];
  features: { icon?: string; title: string; body: string }[];
  highlights: { icon?: string; title: string; body: string }[];
  specs: { icon?: string; title: string; body: string }[];
  reassurances: { icon?: string; title: string; body: string }[];
  ctaText: string;
  ctaNote?: string;
  shippingInfo?: string;
  deliveryInfo?: string;
  sections: {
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
}

export const LandingPage = mongoose.model<ILandingPage>(
  'LandingPage',
  new Schema<ILandingPage>(
    {
      productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
      productSlug: { type: String, default: '' },
      title: { type: String, required: true },
      slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
      badgeText: { type: String, default: 'Special Offer' },
      shortDescription: { type: String, default: '' },
      description: { type: String, default: '' },
      regularPrice: { type: Number, default: null },
      salePrice: { type: Number, default: null },
      discountText: { type: String, default: '' },
      stockText: { type: String, default: 'In Stock' },
      stockQuantity: { type: Number, default: 100 },
      heroImage: { type: String, default: '' },
      gallery: [{ url: String, alt: String, sortOrder: Number }],
      features: [{ icon: String, title: String, body: String }],
      highlights: [{ icon: String, title: String, body: String }],
      specs: [{ icon: String, title: String, body: String }],
      reassurances: [{ icon: String, title: String, body: String }],
      ctaText: { type: String, default: 'অর্ডার করুন — Order Now' },
      ctaNote: { type: String, default: 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা' },
      shippingInfo: { type: String, default: 'ঢাকার ভিতরে ১-২ দিন, ঢাকার বাইরে ২-৪ দিন' },
      deliveryInfo: { type: String, default: 'Inside Dhaka ৳70 | Outside Dhaka ৳130' },
      sections: {
        benefits: { type: Boolean, default: true },
        details: { type: Boolean, default: true },
        gallery: { type: Boolean, default: true },
        pricing: { type: Boolean, default: true },
        delivery: { type: Boolean, default: true },
        order: { type: Boolean, default: true },
        extra: { type: Boolean, default: true },
      },
      metaTitle: { type: String, default: '' },
      metaDescription: { type: String, default: '' },
      status: { type: String, enum: ['published', 'draft'], default: 'published' },
    },
    { timestamps: true },
  ),
);

// 11. Customer Support Tickets & Agent Applications
export const SupportTicket = mongoose.model(
  'SupportTicket',
  new Schema(
    {
      ticketNumber: { type: String, required: true, unique: true },
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      subject: { type: String, required: true },
      message: { type: String, required: true },
      orderId: { type: String, default: '' },
      status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
      replies: [{ sender: String, message: String, at: { type: Date, default: Date.now } }],
    },
    { timestamps: true },
  ),
);

export const AgentApplication = mongoose.model(
  'AgentApplication',
  new Schema(
    {
      userId: { type: Schema.Types.ObjectId, ref: 'User' },
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, default: '' },
      district: { type: String, required: true },
      businessName: { type: String, default: '' },
      experience: { type: String, default: '' },
      status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    },
    { timestamps: true },
  ),
);
