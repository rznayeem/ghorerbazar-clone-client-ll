import { Router } from 'express';
import catchAsync from '../../utils/catchAsync.js';
import sendResponse from '../../utils/sendResponse.js';
import { Order } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';
import { IncompleteCheckout } from '../incomplete-checkouts/incompleteCheckout.model.js';
import { verifyAuth, verifyRole } from '../../middlewares/verifyAuth.js';

const router = Router();

// GET /api/v1/analytics/dashboard
router.get(
  '/dashboard',
  verifyAuth,
  verifyRole('admin', 'manager', 'staff'),
  catchAsync(async (_req, res) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last14Start = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
    last14Start.setHours(0, 0, 0, 0);
    const last30Start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [allOrders, totalProducts, lowStockCount, outOfStockCount, openIncomplete, recentOrders] = await Promise.all([
      Order.find({ isDeleted: false }).lean(),
      Product.countDocuments({ isDeleted: false }),
      Product.countDocuments({ isDeleted: false, stock: { $gt: 0, $lte: 10 } }),
      Product.countDocuments({ isDeleted: false, stock: { $lte: 0 } }),
      IncompleteCheckout.countDocuments({ status: 'open' }),
      Order.find({ isDeleted: false }).sort('-createdAt').limit(8).lean(),
    ]);

    const activeOrders = allOrders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED');
    const totalRevenue = activeOrders.reduce((s, o) => s + (o.financials?.total || 0), 0);
    const todayOrders = allOrders.filter((o) => new Date(o.createdAt) >= todayStart);
    const todayRevenue = todayOrders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((s, o) => s + (o.financials?.total || 0), 0);

    const uniquePhones = new Set(allOrders.map((o) => o.customer?.phone).filter(Boolean));
    const pendingCount = allOrders.filter((o) => o.status === 'PENDING').length;
    const deliveredCount = allOrders.filter((o) => o.status === 'DELIVERED').length;

    // Last 14 days sales series
    const dailyMap = new Map<string, { date: string; label: string; orders: number; revenue: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      dailyMap.set(key, { date: key, label, orders: 0, revenue: 0 });
    }
    for (const o of activeOrders) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key)!;
        entry.orders += 1;
        entry.revenue += o.financials?.total || 0;
      }
    }

    // Top products (30 days)
    const prodAgg = new Map<string, { title: string; slug: string; image: string; units: number; revenue: number }>();
    for (const o of activeOrders) {
      if (new Date(o.createdAt) < last30Start) continue;
      for (const item of o.items || []) {
        const key = item.slug || item.title;
        const cur = prodAgg.get(key) || { title: item.title, slug: item.slug || '', image: item.image || '', units: 0, revenue: 0 };
        cur.units += item.quantity;
        cur.revenue += item.unitPrice * item.quantity;
        prodAgg.set(key, cur);
      }
    }
    const topProducts = [...prodAgg.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6);

    // Status distribution
    const statusCounts: Record<string, number> = {};
    for (const o of allOrders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        kpis: {
          todayRevenue,
          todayOrders: todayOrders.length,
          totalRevenue,
          totalOrders: allOrders.length,
          pendingOrders: pendingCount,
          deliveredOrders: deliveredCount,
          totalProducts,
          lowStockCount,
          outOfStockCount,
          totalCustomers: uniquePhones.size,
          openIncompleteCheckouts: openIncomplete,
          avgOrderValue: activeOrders.length ? Math.round(totalRevenue / activeOrders.length) : 0,
        },
        salesLast14Days: [...dailyMap.values()],
        topProducts,
        statusCounts,
        recentOrders,
      },
    });
  }),
);

// GET /api/v1/analytics/reports?tab=sales|revenue|orders|customers|products&range=30d&from=...&to=...&status=...
router.get(
  '/reports',
  verifyAuth,
  verifyRole('admin', 'manager'),
  catchAsync(async (req, res) => {
    const { range = '30d', from, to, status } = req.query;
    const now = new Date();
    let startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    if (range === '7d') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    else if (range === '14d') startDate = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    else if (range === '90d') startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    else if (range === 'all') startDate = new Date(2020, 0, 1);

    let endDate = new Date();
    if (from) startDate = new Date(String(from));
    if (to) {
      endDate = new Date(String(to));
      endDate.setHours(23, 59, 59, 999);
    }

    const match: any = { isDeleted: false, createdAt: { $gte: startDate, $lte: endDate } };
    if (status && status !== 'all') match.status = String(status).toUpperCase();

    const [orders, products] = await Promise.all([
      Order.find(match).sort('-createdAt').lean(),
      Product.find({ isDeleted: false }).lean(),
    ]);

    const productStockMap = new Map(products.map((p) => [p.slug, { stock: p.stock, category: p.categoryName || p.categorySlug }]));

    // Daily chart
    const dailyMap = new Map<string, { date: string; orders: number; revenue: number; cost: number; profit: number }>();
    const statusMap = new Map<string, { status: string; orders: number; revenue: number }>();
    const districtMap = new Map<string, { district: string; orders: number; revenue: number }>();
    const monthMap = new Map<string, { month: string; orders: number; totalSales: number; productCost: number; revenue: number; delivery: number }>();
    const methodMap = new Map<string, { method: string; orders: number; revenue: number }>();
    const payStatusMap = new Map<string, { paymentStatus: string; orders: number; revenue: number }>();
    const customerMap = new Map<string, { name: string; phone: string; district: string; orders: number; totalSpent: number; firstOrder: Date; lastOrder: Date }>();
    const productMap = new Map<string, { title: string; slug: string; category: string; units: number; orders: number; revenue: number; cost: number; grossProfit: number; stock: number }>();

    let grossSales = 0;
    let totalCost = 0;
    let totalDelivery = 0;
    let totalDiscount = 0;

    for (const o of orders) {
      const dt = new Date(o.createdAt);
      const dayKey = dt.toISOString().slice(0, 10);
      const monthKey = dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const rev = o.financials?.total || 0;
      const deliv = o.financials?.deliveryCharge || 0;
      const disc = (o.financials?.discount || 0) + (o.financials?.paymentPlanDiscount || 0);
      const orderCost = (o.items || []).reduce((s, i) => s + (i.unitCost || Math.round(i.unitPrice * 0.65)) * i.quantity, 0);

      if (o.status !== 'CANCELLED' && o.status !== 'RETURNED') {
        grossSales += rev;
        totalCost += orderCost;
        totalDelivery += deliv;
        totalDiscount += disc;
      }

      const dRow = dailyMap.get(dayKey) || { date: dayKey, orders: 0, revenue: 0, cost: 0, profit: 0 };
      dRow.orders += 1;
      if (o.status !== 'CANCELLED') {
        dRow.revenue += rev;
        dRow.cost += orderCost;
        dRow.profit += rev - deliv - orderCost;
      }
      dailyMap.set(dayKey, dRow);

      const sRow = statusMap.get(o.status) || { status: o.status, orders: 0, revenue: 0 };
      sRow.orders += 1;
      sRow.revenue += rev;
      statusMap.set(o.status, sRow);

      const dist = o.customer?.district || 'Dhaka';
      const distRow = districtMap.get(dist) || { district: dist, orders: 0, revenue: 0 };
      distRow.orders += 1;
      distRow.revenue += rev;
      districtMap.set(dist, distRow);

      const mRow = monthMap.get(monthKey) || { month: monthKey, orders: 0, totalSales: 0, productCost: 0, revenue: 0, delivery: 0 };
      mRow.orders += 1;
      mRow.totalSales += rev;
      mRow.productCost += orderCost;
      mRow.revenue += rev - deliv - orderCost;
      mRow.delivery += deliv;
      monthMap.set(monthKey, mRow);

      const meth = o.payment?.method || 'COD';
      const methRow = methodMap.get(meth) || { method: meth, orders: 0, revenue: 0 };
      methRow.orders += 1;
      methRow.revenue += rev;
      methodMap.set(meth, methRow);

      const ps = o.payment?.status || 'UNPAID';
      const psRow = payStatusMap.get(ps) || { paymentStatus: ps, orders: 0, revenue: 0 };
      psRow.orders += 1;
      psRow.revenue += rev;
      payStatusMap.set(ps, psRow);

      const ph = o.customer?.phone || 'Unknown';
      const cRow = customerMap.get(ph) || {
        name: o.customer?.name || 'Customer',
        phone: ph,
        district: dist,
        orders: 0,
        totalSpent: 0,
        firstOrder: dt,
        lastOrder: dt,
      };
      cRow.orders += 1;
      cRow.totalSpent += rev;
      if (dt < cRow.firstOrder) cRow.firstOrder = dt;
      if (dt > cRow.lastOrder) cRow.lastOrder = dt;
      customerMap.set(ph, cRow);

      const seenInOrder = new Set<string>();
      for (const item of o.items || []) {
        const key = item.slug || item.title;
        const info = productStockMap.get(item.slug || '') || { stock: 0, category: 'General' };
        const pRow = productMap.get(key) || {
          title: item.title,
          slug: item.slug || '',
          category: info.category,
          units: 0,
          orders: 0,
          revenue: 0,
          cost: 0,
          grossProfit: 0,
          stock: info.stock,
        };
        const lineRev = item.unitPrice * item.quantity;
        const lineCost = (item.unitCost || Math.round(item.unitPrice * 0.65)) * item.quantity;
        pRow.units += item.quantity;
        if (!seenInOrder.has(key)) {
          pRow.orders += 1;
          seenInOrder.add(key);
        }
        pRow.revenue += lineRev;
        pRow.cost += lineCost;
        pRow.grossProfit += lineRev - lineCost;
        productMap.set(key, pRow);
      }
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        summary: {
          orders: orders.length,
          grossSales,
          productCost: totalCost,
          grossProfit: grossSales - totalDelivery - totalCost,
          deliveryTotal: totalDelivery,
          discountTotal: totalDiscount,
          avgOrderValue: orders.length ? Math.round(grossSales / orders.length) : 0,
        },
        revenuePerDay: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
        byStatus: [...statusMap.values()],
        byDistrict: [...districtMap.values()].sort((a, b) => b.revenue - a.revenue),
        byMonth: [...monthMap.values()],
        byPaymentMethod: [...methodMap.values()],
        byPaymentStatus: [...payStatusMap.values()],
        orders: orders.slice(0, 100),
        customers: [...customerMap.values()].sort((a, b) => b.totalSpent - a.totalSpent),
        products: [...productMap.values()].sort((a, b) => b.revenue - a.revenue),
      },
    });
  }),
);

export const analyticsRoutes = router;
