import mongoose, { Schema, Document } from 'mongoose';

export interface IBlockedCustomer extends Document {
  phone?: string;
  email?: string;
  ipAddress?: string;
  name?: string;
  reason: string;
  blockedBy?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BlockedCustomerSchema = new Schema<IBlockedCustomer>(
  {
    phone: { type: String, trim: true, index: true },
    email: { type: String, trim: true, lowercase: true },
    ipAddress: { type: String, trim: true },
    name: { type: String, trim: true },
    reason: { type: String, default: 'High courier cancellation / fake order risk' },
    blockedBy: { type: String, default: 'Admin' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const BlockedCustomer = mongoose.model<IBlockedCustomer>(
  'BlockedCustomer',
  BlockedCustomerSchema,
);
