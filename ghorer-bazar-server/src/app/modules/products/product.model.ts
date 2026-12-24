import mongoose, { Schema, Document } from 'mongoose';

export interface IProductVariation {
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

export interface IProduct extends Document {
  title: string;
  slug: string;
  sku?: string;
  categorySlug: string;
  categoryName?: string;
  categoryId?: mongoose.Types.ObjectId | null;
  brandSlug?: string;
  brandName?: string;
  brandId?: mongoose.Types.ObjectId | null;
  collections: string[];
  shortDescription?: string;
  description?: string;
  keyFeatures: string[];
  benefits: string[];
  origin?: string;
  weight?: string;
  price: number;
  regularPrice: number;
  salePrice?: number | null;
  costPrice: number;
  discountBadge?: string;
  badgeText?: string;
  badges: string[];
  image: string;
  images: string[];
  stock: number;
  lowStockThreshold: number;
  hasVariations: boolean;
  customAttributeLabel?: string;
  colors: { name: string; hex?: string; image?: string }[];
  sizes: string[];
  customValues: string[];
  variations: IProductVariation[];
  isFeatured: boolean;
  isTopSelling: boolean;
  isOffer: boolean;
  isPreOrder: boolean;
  sortOrder: number;
  status: 'active' | 'draft' | 'archived';
  rating: number;
  reviewCount: number;
  salesCount: number;
  metaTitle?: string;
  metaKeywords?: string;
  metaDescription?: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductVariationSchema = new Schema<IProductVariation>(
  {
    label: { type: String, required: true },
    color: { type: String, default: '' },
    colorImage: { type: String, default: '' },
    size: { type: String, default: '' },
    customValue: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    sku: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { _id: true },
);

const ProductSchema = new Schema<IProduct>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, sparse: true, trim: true },
    categorySlug: { type: String, required: true, index: true },
    categoryName: { type: String, default: '' },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    brandSlug: { type: String, default: 'ghorer-bazar', index: true },
    brandName: { type: String, default: 'Ghorer Bazar' },
    brandId: { type: Schema.Types.ObjectId, ref: 'Brand', default: null },
    collections: { type: [String], default: [], index: true },
    shortDescription: { type: String, default: '' },
    description: { type: String, default: '' },
    keyFeatures: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    origin: { type: String, default: 'Bangladesh' },
    weight: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    regularPrice: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, default: null },
    costPrice: { type: Number, default: 0, min: 0 },
    discountBadge: { type: String, default: '' },
    badgeText: { type: String, default: '' },
    badges: { type: [String], default: [] },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    stock: { type: Number, default: 100, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    hasVariations: { type: Boolean, default: false },
    customAttributeLabel: { type: String, default: 'Weight / Pack' },
    colors: [{ name: String, hex: String, image: String }],
    sizes: { type: [String], default: [] },
    customValues: { type: [String], default: [] },
    variations: { type: [ProductVariationSchema], default: [] },
    isFeatured: { type: Boolean, default: false },
    isTopSelling: { type: Boolean, default: false },
    isOffer: { type: Boolean, default: false },
    isPreOrder: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'draft', 'archived'], default: 'active' },
    rating: { type: Number, default: 4.9 },
    reviewCount: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
    metaTitle: { type: String, default: '' },
    metaKeywords: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

ProductSchema.index({ isDeleted: 1, status: 1, sortOrder: 1, createdAt: -1 });
ProductSchema.index({ title: 'text', shortDescription: 'text', categoryName: 'text' });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);
