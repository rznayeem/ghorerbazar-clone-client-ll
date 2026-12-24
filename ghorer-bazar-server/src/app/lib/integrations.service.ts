import crypto from 'crypto';
import nodemailer from 'nodemailer';
import AppError from '../errors/AppError.js';
import { SiteSetting, logActivity } from '../modules/settings/setting.model.js';
import { normalizeBdPhone } from '../modules/customers/fraudCheck.util.js';

async function getSettingGroup(group: string): Promise<Record<string, any>> {
  const doc = await SiteSetting.findOne({ group }).lean();
  return (doc?.data as Record<string, any>) || {};
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function interpolateTemplate(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ''));
}

// ─── 1. REAL SMTP EMAIL SERVICE (Nodemailer) ─────────────────────────────────
export async function sendEmail(
  opts: { to: string; subject: string; html: string; text?: string },
  overrideCfg?: Record<string, any>,
) {
  const cfg = { ...(await getSettingGroup('integrations_email')), ...(overrideCfg || {}) };
  if (!cfg.host || !cfg.username || !cfg.password) {
    throw new AppError(
      400,
      'SMTP email is not configured. Add Host, Username, and Password in Admin → Integrations → Email (SMTP).',
    );
  }

  const port = Number(cfg.port || 587);
  const secure = String(cfg.encryption || '').toLowerCase() === 'ssl' || port === 465;

  const transporter = nodemailer.createTransport({
    host: String(cfg.host).trim(),
    port,
    secure,
    auth: {
      user: String(cfg.username).trim(),
      pass: String(cfg.password),
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });

  await transporter.verify();
  const fromName = cfg.fromName || 'Ghorer Bazar';
  const fromEmail = cfg.fromEmail || cfg.username;

  const info = await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
  });

  return { messageId: info.messageId, accepted: info.accepted };
}

// ─── 2. REAL SMS GATEWAY SERVICE (BulkSMSBD / SSLWireless / Generic HTTP) ────
export async function sendSms(phone: string, message: string, overrideCfg?: Record<string, any>) {
  const cfg = { ...(await getSettingGroup('integrations_sms')), ...(overrideCfg || {}) };
  const apiKey = String(cfg.apiKey || '').trim();
  const baseUrl = String(cfg.baseUrl || '').trim();
  const provider = String(cfg.provider || 'bulksmsbd').toLowerCase().trim();
  const senderId = String(cfg.senderId || '').trim();

  if (!apiKey || !baseUrl) {
    throw new AppError(
      503,
      'SMS gateway is not configured. Configure Provider, API Key, Sender ID, and Base URL in Admin → Integrations → SMS.',
    );
  }

  const normalized = normalizeBdPhone(phone);
  const msisdn = normalized.startsWith('880') ? normalized : `88${normalized}`;

  if (provider === 'sslwireless') {
    const resp = await fetchWithTimeout(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        api_token: apiKey,
        sid: senderId,
        msisdn,
        sms: message,
        csms_id: `GB${Date.now()}`,
      }),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || (data.status && String(data.status).toUpperCase() !== 'SUCCESS')) {
      throw new AppError(502, data.error_message || data.message || `SSLWireless SMS error (HTTP ${resp.status})`);
    }
    return { provider, phone: msisdn, response: data };
  }

  // Default: BulkSMSBD / standard Bangladesh HTTP SMS API
  const url = new URL(baseUrl);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('type', 'text');
  url.searchParams.set('number', msisdn);
  if (senderId) url.searchParams.set('senderid', senderId);
  url.searchParams.set('message', message);

  const resp = await fetchWithTimeout(url.toString(), { method: 'POST' });
  const raw = await resp.text();
  let data: any = raw;
  try {
    data = JSON.parse(raw);
  } catch {
    // Some SMS gateways return plain text status codes
  }

  if (!resp.ok) {
    throw new AppError(502, `SMS gateway HTTP ${resp.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  }
  if (typeof data === 'object' && data.response_code && Number(data.response_code) !== 202 && Number(data.response_code) !== 200) {
    throw new AppError(502, data.error_message || `SMS gateway error code ${data.response_code}`);
  }
  return { provider, phone: msisdn, response: data };
}

// ─── 3. REAL TELEGRAM BOT NOTIFICATION SERVICE ──────────────────────────────
export async function sendTelegramMessage(text: string, overrideCfg?: Record<string, any>) {
  const cfg = { ...(await getSettingGroup('telegram')), ...(overrideCfg || {}) };
  const botToken = String(cfg.botToken || '').trim();
  const chatId = String(cfg.chatId || '').trim();

  if (!botToken || !chatId) {
    throw new AppError(
      400,
      'Telegram Bot Token and Chat ID are required. Configure them in Admin → Telegram.',
    );
  }

  const resp = await fetchWithTimeout(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  const data: any = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.ok) {
    throw new AppError(502, data?.description || `Telegram API error (HTTP ${resp.status})`);
  }
  return { messageId: data.result?.message_id, chatId };
}

// ─── 4. REAL OUTBOUND HMAC-SHA256 WEBHOOKS ──────────────────────────────────
export async function dispatchWebhooks(
  event: string,
  payload: Record<string, any>,
  overrideCfg?: Record<string, any>,
) {
  const cfg = { ...(await getSettingGroup('integrations_webhooks')), ...(overrideCfg || {}) };
  if (!cfg.webhooksEnabled && !overrideCfg?.force) {
    return { skipped: true, reason: 'Webhooks disabled', deliveries: [] };
  }

  const endpoints = Array.isArray(cfg.endpoints) ? cfg.endpoints : [];
  const targets = endpoints.filter(
    (ep: any) => ep?.active && ep?.url && (overrideCfg?.force || !ep.events?.length || ep.events.includes(event)),
  );
  if (targets.length === 0) {
    return { skipped: false, deliveries: [] };
  }

  const secret = String(cfg.webhookSecret || '');
  const timestamp = new Date().toISOString();
  const body = JSON.stringify({ event, timestamp, data: payload });
  const signature = secret
    ? `sha256=${crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`
    : '';

  const deliveries = await Promise.all(
    targets.map(async (ep: any) => {
      try {
        const resp = await fetchWithTimeout(
          ep.url,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-GhorerBazar-Event': event,
              'X-GhorerBazar-Timestamp': timestamp,
              ...(signature ? { 'X-GhorerBazar-Signature': signature } : {}),
            },
            body,
          },
          10000,
        );
        return { label: ep.label || ep.url, url: ep.url, ok: resp.ok, status: resp.status };
      } catch (err: any) {
        return { label: ep.label || ep.url, url: ep.url, ok: false, status: 0, error: err?.message || 'Network error' };
      }
    }),
  );

  return { skipped: false, deliveries };
}

// ─── 5. REAL COURIER DISPATCH & LIVE TRACKING (Steadfast / Pathao / RedX) ───
async function getPathaoAccessToken(cfg: Record<string, any>): Promise<string> {
  const baseUrl = String(cfg.pathaoBaseUrl || 'https://api-hermes.pathao.com').replace(/\/$/, '');
  const resp = await fetchWithTimeout(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: cfg.pathaoClientId,
      client_secret: cfg.pathaoClientSecret,
      grant_type: 'password',
      username: cfg.pathaoUsername,
      password: cfg.pathaoPassword,
    }),
  });
  const data: any = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.access_token) {
    throw new AppError(502, data?.message || `Pathao authentication failed (HTTP ${resp.status})`);
  }
  return data.access_token;
}

export async function testCourierConnection(provider: 'steadfast' | 'pathao' | 'redx') {
  const cfg = await getSettingGroup('integrations_courier');

  if (provider === 'steadfast') {
    if (!cfg.steadfastApiKey || !cfg.steadfastSecretKey) {
      throw new AppError(400, 'Steadfast API Key and Secret Key are not configured.');
    }
    const baseUrl = String(cfg.steadfastBaseUrl || 'https://portal.packzy.com/api/v1').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/get_balance`, {
      headers: {
        'Api-Key': String(cfg.steadfastApiKey).trim(),
        'Secret-Key': String(cfg.steadfastSecretKey).trim(),
        'Content-Type': 'application/json',
      },
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || data?.status === 401 || data?.status === 403) {
      throw new AppError(502, data?.message || `Steadfast rejected credentials (HTTP ${resp.status})`);
    }
    return { provider: 'STEADFAST', balance: data?.current_balance ?? data?.balance ?? null, raw: data };
  }

  if (provider === 'pathao') {
    if (!cfg.pathaoClientId || !cfg.pathaoClientSecret || !cfg.pathaoUsername || !cfg.pathaoPassword) {
      throw new AppError(400, 'Pathao Client ID, Secret, Username, and Password are required.');
    }
    await getPathaoAccessToken(cfg);
    return { provider: 'PATHAO', authenticated: true };
  }

  if (provider === 'redx') {
    if (!cfg.redxApiKey) {
      throw new AppError(400, 'RedX API Access Token is not configured.');
    }
    const baseUrl = String(cfg.redxBaseUrl || 'https://openapi.redx.com.bd').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/v1.0.0-beta/areas`, {
      headers: {
        'API-ACCESS-TOKEN': `Bearer ${String(cfg.redxApiKey).trim()}`,
        Accept: 'application/json',
      },
    });
    if (!resp.ok) {
      throw new AppError(502, `RedX API rejected token (HTTP ${resp.status})`);
    }
    return { provider: 'REDX', authenticated: true };
  }

  throw new AppError(400, `Unsupported courier provider: ${provider}`);
}

export async function dispatchOrderToCourier(
  order: any,
  provider: 'STEADFAST' | 'PATHAO' | 'REDX' | 'MANUAL',
  opts: {
    trackingCode?: string;
    consignmentId?: string;
    recipientCity?: number;
    recipientZone?: number;
    recipientArea?: number;
    deliveryAreaId?: number;
    weightKg?: number;
  } = {},
) {
  if (provider === 'MANUAL') {
    const manualTracking = String(opts.trackingCode || '').trim();
    const manualConsignment = String(opts.consignmentId || '').trim();
    return {
      provider: 'MANUAL' as const,
      consignmentId: manualConsignment || undefined,
      trackingCode: manualTracking || undefined,
      courierStatus: 'dispatched_manually',
      deliveryFee: order.financials?.deliveryCharge || 0,
    };
  }

  const cfg = await getSettingGroup('integrations_courier');
  const codAmount = Math.max(0, Number(order.financials?.dueAmount ?? order.financials?.total ?? 0));
  const fullAddress = [order.customer?.address, order.customer?.thana, order.customer?.district]
    .filter(Boolean)
    .join(', ');
  const itemSummary = (order.items || []).map((i: any) => `${i.title} x${i.quantity}`).join(', ').slice(0, 200);

  if (provider === 'STEADFAST') {
    if (!cfg.steadfastEnabled || !cfg.steadfastApiKey || !cfg.steadfastSecretKey) {
      throw new AppError(
        400,
        'Steadfast Courier API is not configured. Add your API Key & Secret Key in Admin → Integrations → Couriers, or choose Manual Rider dispatch.',
      );
    }
    const baseUrl = String(cfg.steadfastBaseUrl || 'https://portal.packzy.com/api/v1').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/create_order`, {
      method: 'POST',
      headers: {
        'Api-Key': String(cfg.steadfastApiKey).trim(),
        'Secret-Key': String(cfg.steadfastSecretKey).trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        invoice: order.orderId,
        recipient_name: order.customer?.name,
        recipient_phone: normalizeBdPhone(order.customer?.phone),
        recipient_address: fullAddress,
        cod_amount: codAmount,
        note: order.customerNote || itemSummary,
      }),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || Number(data?.status) !== 200 || !data?.consignment) {
      const errDetail =
        data?.message ||
        (data?.errors ? JSON.stringify(data.errors) : `Steadfast API error (HTTP ${resp.status})`);
      throw new AppError(502, `Steadfast dispatch failed: ${errDetail}`);
    }
    return {
      provider: 'STEADFAST' as const,
      consignmentId: String(data.consignment.consignment_id),
      trackingCode: String(data.consignment.tracking_code),
      courierStatus: String(data.consignment.status || 'in_review'),
      deliveryFee: order.financials?.deliveryCharge || 0,
    };
  }

  if (provider === 'PATHAO') {
    if (!cfg.pathaoEnabled || !cfg.pathaoClientId || !cfg.pathaoClientSecret || !cfg.pathaoUsername || !cfg.pathaoPassword || !cfg.pathaoStoreId) {
      throw new AppError(
        400,
        'Pathao Courier API is not fully configured (Client ID, Secret, Username, Password, Store ID required in Admin → Integrations → Couriers).',
      );
    }
    const token = await getPathaoAccessToken(cfg);
    const baseUrl = String(cfg.pathaoBaseUrl || 'https://api-hermes.pathao.com').replace(/\/$/, '');
    const totalQty = (order.items || []).reduce((s: number, i: any) => s + Number(i.quantity || 1), 0);

    const resp = await fetchWithTimeout(`${baseUrl}/aladdin/api/v1/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        store_id: Number(cfg.pathaoStoreId),
        merchant_order_id: order.orderId,
        recipient_name: order.customer?.name,
        recipient_phone: normalizeBdPhone(order.customer?.phone),
        recipient_address: fullAddress,
        ...(opts.recipientCity ? { recipient_city: Number(opts.recipientCity) } : {}),
        ...(opts.recipientZone ? { recipient_zone: Number(opts.recipientZone) } : {}),
        ...(opts.recipientArea ? { recipient_area: Number(opts.recipientArea) } : {}),
        delivery_type: 48,
        item_type: 2,
        special_instruction: order.customerNote || '',
        item_quantity: Math.max(1, totalQty),
        item_weight: Number(opts.weightKg || 1),
        amount_to_collect: codAmount,
        item_description: itemSummary,
      }),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.data?.consignment_id) {
      throw new AppError(502, `Pathao dispatch failed: ${data?.message || JSON.stringify(data?.errors || data)}`);
    }
    return {
      provider: 'PATHAO' as const,
      consignmentId: String(data.data.consignment_id),
      trackingCode: String(data.data.consignment_id),
      courierStatus: String(data.data.order_status || 'Pending'),
      deliveryFee: Number(data.data.delivery_fee || order.financials?.deliveryCharge || 0),
    };
  }

  if (provider === 'REDX') {
    if (!cfg.redxEnabled || !cfg.redxApiKey) {
      throw new AppError(
        400,
        'RedX Courier API is not configured. Add your RedX Access Token in Admin → Integrations → Couriers, or choose Manual Rider dispatch.',
      );
    }
    const baseUrl = String(cfg.redxBaseUrl || 'https://openapi.redx.com.bd').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/v1.0.0-beta/parcel`, {
      method: 'POST',
      headers: {
        'API-ACCESS-TOKEN': `Bearer ${String(cfg.redxApiKey).trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customer_name: order.customer?.name,
        customer_phone: normalizeBdPhone(order.customer?.phone),
        delivery_area: order.customer?.thana || order.customer?.district || 'Dhaka',
        delivery_area_id: Number(opts.deliveryAreaId || 1),
        customer_address: fullAddress,
        merchant_invoice_id: order.orderId,
        cash_collection_amount: codAmount,
        parcel_weight: Math.round(Number(opts.weightKg || 1) * 1000),
        instruction: order.customerNote || itemSummary,
        value: Number(order.financials?.total || codAmount),
      }),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.tracking_id) {
      throw new AppError(502, `RedX dispatch failed: ${data?.message || JSON.stringify(data)}`);
    }
    return {
      provider: 'REDX' as const,
      consignmentId: String(data.tracking_id),
      trackingCode: String(data.tracking_id),
      courierStatus: 'pickup-pending',
      deliveryFee: order.financials?.deliveryCharge || 0,
    };
  }

  throw new AppError(400, `Unsupported courier provider: ${provider}`);
}

export async function syncCourierDeliveryStatus(
  order: any,
): Promise<{ courierStatus: string; mappedOrderStatus?: 'DELIVERED' | 'RETURNED' }> {
  const provider = order?.courier?.provider;
  const cid = order?.courier?.consignmentId || order?.courier?.trackingCode;
  if (!provider || provider === 'MANUAL' || !cid) {
    throw new AppError(400, 'Order is not dispatched via an automated courier API.');
  }

  const cfg = await getSettingGroup('integrations_courier');

  if (provider === 'STEADFAST') {
    if (!cfg.steadfastApiKey || !cfg.steadfastSecretKey) {
      throw new AppError(400, 'Steadfast API credentials are not configured.');
    }
    const baseUrl = String(cfg.steadfastBaseUrl || 'https://portal.packzy.com/api/v1').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/status_by_cid/${encodeURIComponent(cid)}`, {
      headers: {
        'Api-Key': String(cfg.steadfastApiKey).trim(),
        'Secret-Key': String(cfg.steadfastSecretKey).trim(),
      },
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.delivery_status) {
      throw new AppError(502, data?.message || `Unable to fetch Steadfast status (HTTP ${resp.status})`);
    }
    const st = String(data.delivery_status);
    const mappedOrderStatus =
      st === 'delivered' ? 'DELIVERED' : st === 'cancelled' || st === 'returned' ? 'RETURNED' : undefined;
    return { courierStatus: st, mappedOrderStatus };
  }

  if (provider === 'PATHAO') {
    const token = await getPathaoAccessToken(cfg);
    const baseUrl = String(cfg.pathaoBaseUrl || 'https://api-hermes.pathao.com').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/aladdin/api/v1/orders/${encodeURIComponent(cid)}/info`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.data?.order_status) {
      throw new AppError(502, data?.message || `Unable to fetch Pathao status (HTTP ${resp.status})`);
    }
    const st = String(data.data.order_status);
    const low = st.toLowerCase();
    const mappedOrderStatus = low.includes('deliver')
      ? 'DELIVERED'
      : low.includes('return') || low.includes('cancel')
        ? 'RETURNED'
        : undefined;
    return { courierStatus: st, mappedOrderStatus };
  }

  if (provider === 'REDX') {
    if (!cfg.redxApiKey) throw new AppError(400, 'RedX API token is not configured.');
    const baseUrl = String(cfg.redxBaseUrl || 'https://openapi.redx.com.bd').replace(/\/$/, '');
    const resp = await fetchWithTimeout(`${baseUrl}/v1.0.0-beta/parcel/info/${encodeURIComponent(cid)}`, {
      headers: { 'API-ACCESS-TOKEN': `Bearer ${String(cfg.redxApiKey).trim()}` },
    });
    const data: any = await resp.json().catch(() => ({}));
    const st = data?.parcel?.status || data?.status;
    if (!resp.ok || !st) throw new AppError(502, `Unable to fetch RedX status (HTTP ${resp.status})`);
    const low = String(st).toLowerCase();
    const mappedOrderStatus = low.includes('delivered')
      ? 'DELIVERED'
      : low.includes('returned') || low.includes('cancelled')
        ? 'RETURNED'
        : undefined;
    return { courierStatus: String(st), mappedOrderStatus };
  }

  throw new AppError(400, `Live tracking sync is not supported for ${provider}`);
}

// ─── 6. LIVE PAYMENT GATEWAY INITIATION (SSLCommerz) ────────────────────────
export async function initiateSslCommerzSession(
  order: any,
  amountToPay: number,
  apiBaseUrl: string,
): Promise<string | null> {
  const cfg = await getSettingGroup('integrations_payments');
  if (!cfg.sslEnabled || !cfg.sslStoreId || !cfg.sslStorePassword) {
    return null;
  }

  const endpoint = cfg.sslSandbox
    ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
    : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

  const cleanBase = apiBaseUrl.replace(/\/$/, '');
  const form = new URLSearchParams({
    store_id: String(cfg.sslStoreId).trim(),
    store_passwd: String(cfg.sslStorePassword).trim(),
    total_amount: String(amountToPay),
    currency: 'BDT',
    tran_id: order.orderId,
    success_url: `${cleanBase}/api/v1/orders/payment/sslcommerz/success`,
    fail_url: `${cleanBase}/api/v1/orders/payment/sslcommerz/fail`,
    cancel_url: `${cleanBase}/api/v1/orders/payment/sslcommerz/cancel`,
    ipn_url: `${cleanBase}/api/v1/orders/payment/sslcommerz/ipn`,
    shipping_method: 'Courier',
    product_name: (order.items || []).map((i: any) => i.title).join(', ').slice(0, 200) || 'Ghorer Bazar Order',
    product_category: 'Food & Organic',
    product_profile: 'physical-goods',
    cus_name: order.customer?.name || 'Customer',
    cus_email: order.customer?.email || 'customer@ghorerbazar.com',
    cus_add1: order.customer?.address || 'Dhaka',
    cus_city: order.customer?.district || 'Dhaka',
    cus_country: 'Bangladesh',
    cus_phone: normalizeBdPhone(order.customer?.phone || '01700000000'),
    ship_name: order.customer?.name || 'Customer',
    ship_add1: order.customer?.address || 'Dhaka',
    ship_city: order.customer?.district || 'Dhaka',
    ship_country: 'Bangladesh',
  });

  const resp = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data: any = await resp.json().catch(() => ({}));
  if (data?.status === 'SUCCESS' && data?.GatewayPageURL) {
    return String(data.GatewayPageURL);
  }
  throw new AppError(502, data?.failedreason || 'SSLCommerz session initialization failed');
}

export async function validateSslCommerzTransaction(valId: string) {
  const cfg = await getSettingGroup('integrations_payments');
  if (!cfg.sslStoreId || !cfg.sslStorePassword) {
    throw new AppError(400, 'SSLCommerz credentials missing');
  }
  const base = cfg.sslSandbox
    ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
    : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php';

  const url = `${base}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(cfg.sslStoreId)}&store_passwd=${encodeURIComponent(cfg.sslStorePassword)}&format=json`;
  const resp = await fetchWithTimeout(url);
  const data: any = await resp.json().catch(() => ({}));
  if (!resp.ok || (data?.status !== 'VALID' && data?.status !== 'VALIDATED')) {
    throw new AppError(400, `SSLCommerz validation failed: ${data?.status || resp.status}`);
  }
  return data;
}

// ─── 7. ORDER EVENT ORCHESTRATOR (Telegram + Email + SMS + Webhooks) ────────
export async function notifyOrderCreated(order: any) {
  const itemsText = (order.items || [])
    .map((i: any) => `• ${i.title}${i.variation ? ` (${i.variation})` : ''} × ${i.quantity} — ৳${i.unitPrice * i.quantity}`)
    .join('\n');

  // 1. Telegram Alert
  try {
    const tg = await getSettingGroup('telegram');
    if (tg.enabled && tg.orderEnabled && tg.botToken && tg.chatId) {
      const fraudLine =
        order.fraudCheck?.source === 'BDCOURIER_LIVE'
          ? `🛡 Courier Ratio: ${order.fraudCheck.successRate}% (${order.fraudCheck.delivered}/${order.fraudCheck.totalParcels})`
          : `🛡 Local Orders: ${order.fraudCheck?.localStats?.totalOrders ?? 0}`;
      const msg = [
        `🛒 <b>New Order: ${order.orderId}</b> (${order.source})`,
        `👤 ${order.customer?.name} — <code>${order.customer?.phone}</code>`,
        `📍 ${order.customer?.address}, ${order.customer?.district}`,
        `💳 ${order.payment?.method} (${order.payment?.status}) — <b>৳${order.financials?.total}</b>`,
        fraudLine,
        `\n${itemsText}`,
      ].join('\n');
      await sendTelegramMessage(msg, tg);
    }
  } catch (err: any) {
    await logActivity({
      channel: 'integrations',
      severity: 'warning',
      action: 'telegram.order_alert_failed',
      details: `Telegram notification failed for ${order.orderId}: ${err?.message}`,
    });
  }

  // 2. Order Confirmation SMS
  try {
    const sms = await getSettingGroup('integrations_sms');
    if (sms.orderSmsEnabled && sms.apiKey && sms.baseUrl && order.customer?.phone) {
      const text = interpolateTemplate(
        sms.orderTemplate ||
          'Dear {{name}}, your Ghorer Bazar order {{orderId}} (৳{{total}}) is received. Track at ghorerbazar.com/track/order',
        {
          name: order.customer.name,
          orderId: order.orderId,
          total: order.financials?.total ?? 0,
        },
      );
      await sendSms(order.customer.phone, text, sms);
    }
  } catch (err: any) {
    await logActivity({
      channel: 'integrations',
      severity: 'warning',
      action: 'sms.order_failed',
      details: `Order SMS failed for ${order.orderId}: ${err?.message}`,
    });
  }

  // 3. Order Confirmation Email
  try {
    const emailCfg = await getSettingGroup('integrations_email');
    if (emailCfg.host && emailCfg.username && emailCfg.password && order.customer?.email) {
      await sendEmail(
        {
          to: order.customer.email,
          subject: `Order Confirmed: ${order.orderId} — Ghorer Bazar`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
              <h2 style="color:#f48721;margin:0 0 8px;">Thank you for your order, ${order.customer.name}!</h2>
              <p style="color:#334155;font-size:14px;">Your order <strong>${order.orderId}</strong> (Invoice ${order.invoiceNumber}) has been received.</p>
              <pre style="background:#f8fafc;padding:12px;border-radius:8px;font-size:13px;">${itemsText}</pre>
              <p style="font-size:15px;"><strong>Total: ৳${order.financials?.total}</strong> (${order.payment?.method} · ${order.payment?.status})</p>
              <p style="font-size:12px;color:#64748b;">Delivery Address: ${order.customer.address}, ${order.customer.district}</p>
            </div>
          `,
        },
        emailCfg,
      );
    }
  } catch (err: any) {
    await logActivity({
      channel: 'integrations',
      severity: 'warning',
      action: 'email.order_failed',
      details: `Order email failed for ${order.orderId}: ${err?.message}`,
    });
  }

  // 4. Outbound Webhooks
  await dispatchWebhooks('order.created', {
    orderId: order.orderId,
    invoiceNumber: order.invoiceNumber,
    status: order.status,
    customer: order.customer,
    financials: order.financials,
    payment: order.payment,
    items: order.items,
  }).catch(() => {});
}

export async function notifyOrderDispatched(order: any) {
  try {
    const sms = await getSettingGroup('integrations_sms');
    if (sms.deliverySmsEnabled && sms.apiKey && sms.baseUrl && order.customer?.phone) {
      const text = interpolateTemplate(
        sms.deliveryTemplate ||
          'Your Ghorer Bazar parcel {{orderId}} has been dispatched via {{courier}} ({{tracking}}).',
        {
          name: order.customer.name,
          orderId: order.orderId,
          courier: order.courier?.provider || 'Courier',
          tracking: order.courier?.trackingCode || order.orderId,
        },
      );
      await sendSms(order.customer.phone, text, sms);
    }
  } catch (err: any) {
    await logActivity({
      channel: 'integrations',
      severity: 'warning',
      action: 'sms.dispatch_failed',
      details: `Dispatch SMS failed for ${order.orderId}: ${err?.message}`,
    });
  }

  await dispatchWebhooks('order.dispatched', {
    orderId: order.orderId,
    courier: order.courier,
    customer: order.customer,
  }).catch(() => {});
}
