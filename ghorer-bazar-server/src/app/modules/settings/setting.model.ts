import mongoose, { Schema, Document } from 'mongoose';

export interface ISiteSetting extends Document {
  group: string; // general, logos, hero_buttons, hero_options, footer_cta, footer, store, shop, shipping, payment, invoice, seo, security, maintenance, backup, integrations_payments, integrations_auth, integrations_email, integrations_sms, integrations_courier, integrations_meta, integrations_webhooks, telegram
  data: Record<string, any>;
  updatedBy?: string;
  updatedAt: Date;
}

const SiteSettingSchema = new Schema<ISiteSetting>(
  {
    group: { type: String, required: true, unique: true, index: true },
    data: { type: Schema.Types.Mixed, default: {} },
    updatedBy: { type: String, default: 'System' },
  },
  { timestamps: true },
);

export const SiteSetting = mongoose.model<ISiteSetting>('SiteSetting', SiteSettingSchema);

export interface IActivityLog extends Document {
  channel: 'auth' | 'orders' | 'products' | 'inventory' | 'customers' | 'cms' | 'settings' | 'integrations' | 'system';
  severity: 'info' | 'warning' | 'error';
  action: string;
  details: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  ipAddress?: string;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    channel: { type: String, default: 'system', index: true },
    severity: { type: String, enum: ['info', 'warning', 'error'], default: 'info', index: true },
    action: { type: String, required: true, index: true },
    details: { type: String, default: '' },
    userId: String,
    userName: { type: String, default: 'System' },
    userEmail: String,
    ipAddress: { type: String, default: '127.0.0.1' },
  },
  { timestamps: true },
);

ActivityLogSchema.index({ createdAt: -1 });

export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);

export async function logActivity(params: {
  channel: IActivityLog['channel'];
  severity?: IActivityLog['severity'];
  action: string;
  details: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  ipAddress?: string;
}) {
  try {
    await ActivityLog.create({
      channel: params.channel,
      severity: params.severity || 'info',
      action: params.action,
      details: params.details,
      userId: params.userId,
      userName: params.userName || 'System',
      userEmail: params.userEmail,
      ipAddress: params.ipAddress || '127.0.0.1',
    });
  } catch {
    // Non-blocking audit logger
  }
}
