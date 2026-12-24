import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderItem {
  productId?: mongoose.Types.ObjectId | null;
  slug?: string;
  title: string;
  sku?: string;
  variation?: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  image?: string;
}

export interface IOrder extends Document {
  orderId: string;
  invoiceNumber: string;
  userId?: mongoose.Types.ObjectId | null;
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    district: string;
    thana?: string;
    country?: string;
  };
  billing?: {
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    district?: string;
    thana?: string;
    country?: string;
  };
  items: IOrderItem[];
  coupon?: {
    code?: string;
    discount: number;
  };
  financials: {
    subtotal: number;
    deliveryCharge: number;
    discount: number;
    paymentPlanDiscount: number;
    partialAmount: number;
    dueAmount: number;
    paidAmount: number;
    total: number;
  };
  payment: {
    method: 'COD' | 'ONLINE' | 'BKASH' | 'NAGAD' | 'SSLCOMMERZ' | 'DESHIPAY' | 'UDDOKTAPAY' | 'ZINIPAY' | 'CASH';
    plan: 'COD' | 'PARTIAL_50' | 'PARTIAL_75' | 'FULL_ADVANCE';
    status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'REFUNDED';
    transactionId?: string;
    senderPhone?: string;
    gatewayUrl?: string;
    verifiedAt?: Date;
  };
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'RETURNED' | 'CANCELLED';
  courier: {
    provider: 'STEADFAST' | 'PATHAO' | 'REDX' | 'MANUAL';
    consignmentId?: string;
    trackingCode?: string;
    courierStatus?: string;
    isDispatched: boolean;
    dispatchedAt?: Date;
    deliveryFee?: number;
  };
  fraudCheck?: {
    riskLevel: 'SAFE' | 'WARNING' | 'HIGH_RISK' | 'UNKNOWN';
    successRate: number;
    totalParcels: number;
    delivered: number;
    cancelled: number;
    checkedAt?: Date;
    source?: 'BDCOURIER_LIVE' | 'LOCAL_ONLY' | 'BDCOURIER_ERROR';
    externalApiConfigured?: boolean;
    externalError?: string;
    localStats?: {
      totalOrders: number;
      delivered: number;
      cancelled: number;
      pending: number;
      totalSpent: number;
    };
    couriers?: { name: string; total: number; delivered: number; cancelled: number; ratio: number }[];
  };
  source: 'WEB' | 'POS' | 'LANDING_PAGE' | 'FACEBOOK' | 'WHATSAPP' | 'PHONE';
  landingPageSlug?: string;
  customerNote?: string;
  internalNote?: string;
  statusHistory: { status: string; note?: string; updatedBy?: string; at: Date }[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true, index: true },
      email: { type: String, default: '' },
      address: { type: String, required: true },
      district: { type: String, default: 'Dhaka', index: true },
      thana: { type: String, default: '' },
      country: { type: String, default: 'BANGLADESH' },
    },
    billing: {
      name: String,
      phone: String,
      email: String,
      address: String,
      district: String,
      thana: String,
      country: String,
    },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
        slug: String,
        title: { type: String, required: true },
        sku: String,
        variation: String,
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
        unitCost: { type: Number, default: 0, min: 0 },
        image: String,
      },
    ],
    coupon: {
      code: String,
      discount: { type: Number, default: 0 },
    },
    financials: {
      subtotal: { type: Number, required: true, min: 0 },
      deliveryCharge: { type: Number, default: 0, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      paymentPlanDiscount: { type: Number, default: 0, min: 0 },
      partialAmount: { type: Number, default: 0, min: 0 },
      dueAmount: { type: Number, default: 0, min: 0 },
      paidAmount: { type: Number, default: 0, min: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    payment: {
      method: {
        type: String,
        enum: ['COD', 'ONLINE', 'BKASH', 'NAGAD', 'SSLCOMMERZ', 'DESHIPAY', 'UDDOKTAPAY', 'ZINIPAY', 'CASH'],
        default: 'COD',
      },
      plan: {
        type: String,
        enum: ['COD', 'PARTIAL_50', 'PARTIAL_75', 'FULL_ADVANCE'],
        default: 'COD',
      },
      status: {
        type: String,
        enum: ['UNPAID', 'PARTIAL', 'PAID', 'REFUNDED'],
        default: 'UNPAID',
      },
      transactionId: String,
      senderPhone: String,
      gatewayUrl: String,
      verifiedAt: Date,
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'RETURNED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    courier: {
      provider: {
        type: String,
        enum: ['STEADFAST', 'PATHAO', 'REDX', 'MANUAL'],
        default: 'STEADFAST',
      },
      consignmentId: String,
      trackingCode: String,
      courierStatus: String,
      isDispatched: { type: Boolean, default: false },
      dispatchedAt: Date,
      deliveryFee: Number,
    },
    fraudCheck: {
      riskLevel: {
        type: String,
        enum: ['SAFE', 'WARNING', 'HIGH_RISK', 'UNKNOWN'],
        default: 'UNKNOWN',
      },
      successRate: { type: Number, default: 0 },
      totalParcels: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      cancelled: { type: Number, default: 0 },
      checkedAt: Date,
      source: String,
      externalApiConfigured: Boolean,
      externalError: String,
      localStats: {
        totalOrders: Number,
        delivered: Number,
        cancelled: Number,
        pending: Number,
        totalSpent: Number,
      },
      couriers: [
        {
          name: String,
          total: Number,
          delivered: Number,
          cancelled: Number,
          ratio: Number,
        },
      ],
    },
    source: {
      type: String,
      enum: ['WEB', 'POS', 'LANDING_PAGE', 'FACEBOOK', 'WHATSAPP', 'PHONE'],
      default: 'WEB',
    },
    landingPageSlug: String,
    customerNote: { type: String, default: '' },
    internalNote: { type: String, default: '' },
    statusHistory: [
      {
        status: String,
        note: String,
        updatedBy: String,
        at: { type: Date, default: Date.now },
      },
    ],
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

OrderSchema.index({ isDeleted: 1, createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
