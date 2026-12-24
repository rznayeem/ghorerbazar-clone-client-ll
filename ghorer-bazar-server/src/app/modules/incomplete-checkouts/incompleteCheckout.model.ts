import mongoose, { Schema, Document } from 'mongoose';

export interface IIncompleteCheckout extends Document {
  checkoutId: string;
  sessionKey: string;
  customer: {
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    district?: string;
    thana?: string;
  };
  items: {
    productId?: string;
    slug?: string;
    title: string;
    quantity: number;
    unitPrice: number;
    image?: string;
  }[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  source: string;
  ipAddress?: string;
  userAgent?: string;
  status: 'open' | 'contacted' | 'converted' | 'abandoned';
  convertedOrderId?: string;
  note?: string;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const IncompleteCheckoutSchema = new Schema<IIncompleteCheckout>(
  {
    checkoutId: { type: String, required: true, unique: true },
    sessionKey: { type: String, required: true, index: true },
    customer: {
      name: { type: String, default: '' },
      phone: { type: String, default: '', index: true },
      email: { type: String, default: '' },
      address: { type: String, default: '' },
      district: { type: String, default: '' },
      thana: { type: String, default: '' },
    },
    items: [
      {
        productId: String,
        slug: String,
        title: String,
        quantity: { type: Number, default: 1 },
        unitPrice: { type: Number, default: 0 },
        image: String,
      },
    ],
    subtotal: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    source: { type: String, default: 'Checkout' },
    ipAddress: String,
    userAgent: String,
    status: {
      type: String,
      enum: ['open', 'contacted', 'converted', 'abandoned'],
      default: 'open',
    },
    convertedOrderId: String,
    note: { type: String, default: '' },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const IncompleteCheckout = mongoose.model<IIncompleteCheckout>(
  'IncompleteCheckout',
  IncompleteCheckoutSchema,
);
