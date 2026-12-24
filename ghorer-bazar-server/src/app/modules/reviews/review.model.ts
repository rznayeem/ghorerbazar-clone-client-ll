import mongoose, { Schema, Document } from 'mongoose';

export interface IProductReview extends Document {
  productId?: mongoose.Types.ObjectId | null;
  productSlug: string;
  productTitle: string;
  userId?: mongoose.Types.ObjectId | null;
  authorName: string;
  authorEmail?: string;
  rating: number;
  title?: string;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  isVerifiedPurchase: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductReviewSchema = new Schema<IProductReview>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    productSlug: { type: String, required: true, index: true },
    productTitle: { type: String, default: '' },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, required: true, trim: true },
    authorEmail: { type: String, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '' },
    comment: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    isVerifiedPurchase: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const ProductReview = mongoose.model<IProductReview>('ProductReview', ProductReviewSchema);

export interface IStockLog extends Document {
  productId: mongoose.Types.ObjectId;
  productTitle: string;
  previousStock: number;
  change: number;
  newStock: number;
  reason: 'ORDER_PLACED' | 'ORDER_CANCELLED' | 'POS_SALE' | 'MANUAL_ADJUST' | 'RESTOCK';
  orderId?: string;
  updatedBy?: string;
  note?: string;
  createdAt: Date;
}

const StockLogSchema = new Schema<IStockLog>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    productTitle: { type: String, required: true },
    previousStock: { type: Number, required: true },
    change: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: {
      type: String,
      enum: ['ORDER_PLACED', 'ORDER_CANCELLED', 'POS_SALE', 'MANUAL_ADJUST', 'RESTOCK'],
      default: 'MANUAL_ADJUST',
    },
    orderId: String,
    updatedBy: { type: String, default: 'System' },
    note: String,
  },
  { timestamps: true },
);

export const StockLog = mongoose.model<IStockLog>('StockLog', StockLogSchema);
