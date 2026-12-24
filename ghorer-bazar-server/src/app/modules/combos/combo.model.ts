import mongoose, { Schema, Document } from 'mongoose';

export interface ICombo extends Document {
  title: string;
  slug: string;
  description?: string;
  image: string;
  price: number;
  originalPrice: number;
  saveBadge?: string;
  items: { productSlug?: string; title: string; quantity: number }[];
  stock: number;
  sortOrder: number;
  status: 'active' | 'inactive';
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ComboSchema = new Schema<ICombo>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    image: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    saveBadge: { type: String, default: '' },
    items: [
      {
        productSlug: String,
        title: String,
        quantity: { type: Number, default: 1 },
      },
    ],
    stock: { type: Number, default: 50, min: 0 },
    sortOrder: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Combo = mongoose.model<ICombo>('Combo', ComboSchema);
