import mongoose, { Schema, Document } from 'mongoose';

export interface IAddress {
  _id?: string;
  label: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  district: string;
  thana?: string;
  country?: string;
  isDefault?: boolean;
}

export interface ISpecialDay {
  _id?: string;
  title: string;
  date: string;
  relation?: string;
  note?: string;
}

export interface IUser extends Document {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  avatarUrl?: string;
  role: 'admin' | 'manager' | 'staff' | 'customer';
  roles: string[];
  isActive: boolean;
  lastLoginAt?: Date;
  addresses: IAddress[];
  wishlist: mongoose.Types.ObjectId[];
  specialDays: ISpecialDay[];
  referralCode?: string;
  referredBy?: string;
  otpCode?: string;
  otpExpiresAt?: Date;
  otpAttempts?: number;
  failedLoginAttempts?: number;
  lockedUntil?: Date;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AddressSchema = new Schema<IAddress>(
  {
    label: { type: String, default: 'Home' },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    address: { type: String, required: true },
    district: { type: String, required: true },
    thana: { type: String },
    country: { type: String, default: 'BANGLADESH' },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

const SpecialDaySchema = new Schema<ISpecialDay>(
  {
    title: { type: String, required: true },
    date: { type: String, required: true },
    relation: { type: String },
    note: { type: String },
  },
  { _id: true },
);

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, index: true },
    password: { type: String, required: true, select: false },
    avatarUrl: { type: String, default: '' },
    role: {
      type: String,
      enum: ['admin', 'manager', 'staff', 'customer'],
      default: 'customer',
    },
    roles: { type: [String], default: ['customer'] },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    addresses: { type: [AddressSchema], default: [] },
    wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    specialDays: { type: [SpecialDaySchema], default: [] },
    referralCode: { type: String, unique: true, sparse: true },
    referredBy: { type: String },
    otpCode: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, select: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const User = mongoose.model<IUser>('User', UserSchema);
