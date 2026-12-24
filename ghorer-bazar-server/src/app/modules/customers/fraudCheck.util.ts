import { Order } from '../orders/order.model.js';
import { SiteSetting } from '../settings/setting.model.js';

export interface CourierBreakdownItem {
  name: string;
  total: number;
  delivered: number;
  cancelled: number;
  ratio: number;
}

export interface FraudCheckResult {
  phone: string;
  riskLevel: 'SAFE' | 'WARNING' | 'HIGH_RISK' | 'UNKNOWN';
  successRate: number;
  totalParcels: number;
  delivered: number;
  cancelled: number;
  checkedAt: Date;
  source: 'BDCOURIER_LIVE' | 'LOCAL_ONLY' | 'BDCOURIER_ERROR';
  externalApiConfigured: boolean;
  externalError?: string;
  localStats: {
    totalOrders: number;
    delivered: number;
    cancelled: number;
    pending: number;
    totalSpent: number;
  };
  couriers: CourierBreakdownItem[];
}

export function normalizeBdPhone(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D+/g, '');
  if (digits.startsWith('880') && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('1') && digits.length === 10) return `0${digits}`;
  return digits || String(rawPhone || '').trim();
}

function escapeRegex(val: string) {
  return val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function deriveRiskLevel(totalCompleted: number, successRate: number): FraudCheckResult['riskLevel'] {
  if (totalCompleted <= 0) return 'UNKNOWN';
  if (successRate >= 80) return 'SAFE';
  if (successRate >= 55) return 'WARNING';
  return 'HIGH_RISK';
}

function parseCourierPayload(payload: any): CourierBreakdownItem[] {
  const cd = payload?.courierData || payload?.data?.courierData || payload?.data || payload;
  if (!cd || typeof cd !== 'object') return [];

  const ignoredKeys = new Set([
    'summary',
    'status',
    'message',
    'error',
    'phone',
    'success',
    'total_parcel',
    'success_parcel',
    'cancelled_parcel',
    'success_ratio',
  ]);

  const list: CourierBreakdownItem[] = [];

  for (const [key, val] of Object.entries(cd)) {
    if (ignoredKeys.has(key.toLowerCase())) continue;
    if (!val || typeof val !== 'object') continue;
    const row = val as Record<string, any>;
    const hasParcelFields =
      row.total_parcel !== undefined ||
      row.success_parcel !== undefined ||
      row.cancelled_parcel !== undefined ||
      row.total !== undefined ||
      row.delivered !== undefined;
    if (!hasParcelFields) continue;

    const total = Number(row.total_parcel ?? row.total ?? 0) || 0;
    const delivered = Number(row.success_parcel ?? row.delivered ?? 0) || 0;
    const cancelled = Number(row.cancelled_parcel ?? row.cancelled ?? Math.max(0, total - delivered)) || 0;
    const ratio =
      row.success_ratio !== undefined && row.success_ratio !== null && row.success_ratio !== ''
        ? Math.round(Number(row.success_ratio))
        : total > 0
          ? Math.round((delivered / total) * 100)
          : 0;

    const displayName =
      row.name ||
      key
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

    list.push({ name: displayName, total, delivered, cancelled, ratio });
  }

  return list;
}

/**
 * Production fraud & delivery-ratio checker.
 * - Never fabricates synthetic/demo courier counts.
 * - Calls live BDCourier API when enabled and configured with an API key in Admin -> Integrations -> Couriers.
 * - Always queries real local store order history from MongoDB.
 * - Surfaces exact external API errors honestly instead of silently faking numbers.
 */
export async function computeFraudCheckForPhone(
  rawPhone: string,
  overrideConfig?: { apiKey?: string; baseUrl?: string; enabled?: boolean },
): Promise<FraudCheckResult> {
  const phone = normalizeBdPhone(rawPhone);
  const last10 = phone.length >= 10 ? phone.slice(-10) : phone;

  const localOrders = last10
    ? await Order.find({
        isDeleted: false,
        'customer.phone': new RegExp(escapeRegex(last10) + '$'),
      })
        .select('status financials.total')
        .lean()
    : [];

  const localDelivered = localOrders.filter((o) => o.status === 'DELIVERED').length;
  const localCancelled = localOrders.filter((o) => o.status === 'CANCELLED' || o.status === 'RETURNED').length;
  const localPending = localOrders.length - localDelivered - localCancelled;
  const localSpent = localOrders
    .filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED')
    .reduce((sum, o) => sum + Number(o.financials?.total || 0), 0);

  const localStats = {
    totalOrders: localOrders.length,
    delivered: localDelivered,
    cancelled: localCancelled,
    pending: localPending,
    totalSpent: localSpent,
  };

  const localCompleted = localDelivered + localCancelled;
  const localRatio = localCompleted > 0 ? Math.round((localDelivered / localCompleted) * 100) : 0;

  const courierCfg = await SiteSetting.findOne({ group: 'integrations_courier' }).lean();
  const bd = courierCfg?.data || {};
  const enabled = overrideConfig?.enabled !== undefined ? overrideConfig.enabled : Boolean(bd.bdcourierEnabled);
  const apiKey = String(overrideConfig?.apiKey ?? bd.bdcourierApiKey ?? '').trim();
  const baseUrl = String(overrideConfig?.baseUrl ?? bd.bdcourierBaseUrl ?? 'https://bdcourier.com/api/courier-check').trim();

  if (!enabled || !apiKey) {
    return {
      phone,
      riskLevel: deriveRiskLevel(localCompleted, localRatio),
      successRate: localRatio,
      totalParcels: localOrders.length,
      delivered: localDelivered,
      cancelled: localCancelled,
      checkedAt: new Date(),
      source: 'LOCAL_ONLY',
      externalApiConfigured: false,
      localStats,
      couriers: [],
    };
  }

  try {
    const endpoint = baseUrl.includes('phone=')
      ? baseUrl
      : `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}phone=${encodeURIComponent(phone)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'x-api-key': apiKey,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const rawText = await resp.text();
    let json: any = null;
    try {
      json = JSON.parse(rawText);
    } catch {
      throw new Error(`BDCourier returned non-JSON response (HTTP ${resp.status})`);
    }

    if (!resp.ok || json?.status === 'error' || json?.success === false) {
      const msg = json?.message || json?.error || `HTTP ${resp.status} from BDCourier API`;
      throw new Error(msg);
    }

    const couriers = parseCourierPayload(json);
    const summary = json?.courierData?.summary || json?.data?.summary || json?.summary;

    const totalParcels =
      summary?.total_parcel !== undefined
        ? Number(summary.total_parcel)
        : couriers.reduce((s, c) => s + c.total, 0);
    const delivered =
      summary?.success_parcel !== undefined
        ? Number(summary.success_parcel)
        : couriers.reduce((s, c) => s + c.delivered, 0);
    const cancelled =
      summary?.cancelled_parcel !== undefined
        ? Number(summary.cancelled_parcel)
        : couriers.reduce((s, c) => s + c.cancelled, 0);

    const completed = delivered + cancelled;
    const successRate =
      summary?.success_ratio !== undefined && summary.success_ratio !== ''
        ? Math.round(Number(summary.success_ratio))
        : totalParcels > 0
          ? Math.round((delivered / totalParcels) * 100)
          : 0;

    return {
      phone,
      riskLevel: deriveRiskLevel(totalParcels || completed, successRate),
      successRate,
      totalParcels,
      delivered,
      cancelled,
      checkedAt: new Date(),
      source: 'BDCOURIER_LIVE',
      externalApiConfigured: true,
      localStats,
      couriers,
    };
  } catch (err: any) {
    const errMsg =
      err?.name === 'AbortError'
        ? 'BDCourier API request timed out after 12s'
        : err?.message || 'Failed to reach BDCourier API';

    return {
      phone,
      riskLevel: deriveRiskLevel(localCompleted, localRatio),
      successRate: localRatio,
      totalParcels: localOrders.length,
      delivered: localDelivered,
      cancelled: localCancelled,
      checkedAt: new Date(),
      source: 'BDCOURIER_ERROR',
      externalApiConfigured: true,
      externalError: errMsg,
      localStats,
      couriers: [],
    };
  }
}
