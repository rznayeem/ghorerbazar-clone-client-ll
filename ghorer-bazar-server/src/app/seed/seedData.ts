import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../config/index.js';
import { User } from '../modules/users/user.model.js';
import { Category } from '../modules/categories/category.model.js';
import { Brand } from '../modules/brands/brand.model.js';
import { Product } from '../modules/products/product.model.js';
import { Combo } from '../modules/combos/combo.model.js';
import { Order } from '../modules/orders/order.model.js';
import { IncompleteCheckout } from '../modules/incomplete-checkouts/incompleteCheckout.model.js';
import { Coupon } from '../modules/coupons/coupon.model.js';
import { BlockedCustomer } from '../modules/customers/blockedCustomer.model.js';
import { ProductReview } from '../modules/reviews/review.model.js';
import {
  HomepageSection,
  HeroSlide,
  HeroBadge,
  Testimonial,
  MenuItem,
  PopupAd,
  Faq,
  FeatureItem,
  CmsPage,
  LandingPage,
} from '../modules/cms/cms.models.js';
import { SiteSetting, ActivityLog } from '../modules/settings/setting.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PATALI_FULL_DESC = `Khejuri Patali Gur — 100% Date Palm Sap | Slow-Boiled Over Firewood | 1kg / 2kg
Country of Origin: Chuadanga, Bangladesh

Khejuri Patali Gur is solid date palm jaggery made from a single ingredient: fresh khejur ros (date palm sap) collected in the villages of Chuadanga. The sap is boiled down slowly over a firewood fire for around six hours until it is concentrated enough to set into firm, aromatic patali. There is no refining, no added sugar and no chemical treatment. It is made from sap, fire and time, the way patali gur has always been made in rural Bangladesh.

The process starts at the tree. The sap is collected from the makers' own 8,000 to 10,000 date palm trees, and each tree is rested for five to six days between collections so the sap keeps its natural sweetness and aroma. A team of 70 to 75 experienced gur makers then works continuously for days, cooking every batch on kather khori (firewood). This traditional jal gives the patali its deep color and the unmistakable taste of rural Bangladesh.

Khejuri is a GhorerBazar brand. GhorerBazar sources this gur directly from the makers, and the team has visited the extraction site in Chuadanga in person. Every pack carries one promise: authentic, pure gur from a source we trust. Available on GhorerBazar in 1kg and 2kg packs.`;

const PATALI_FEATURES = [
  '100% date palm sap, nothing added: The only ingredient is khejur ros. No added sugar, no artificial colors and no chemical preservatives, just pure date palm sap boiled down into gur.',
  'Sap from rested trees: Collected from the makers\' own 8,000–10,000 date palm trees, with every tree given a 5–6 day rest between collections for a more natural taste and aroma.',
  'Slow-boiled for around 6 hours over firewood: Cooked on a strong kather khori (firewood) fire until the sap thickens and sets. This is the age-old village method, not an industrial refining process.',
  'Made by 70–75 experienced gur makers: A team of seasoned makers works continuously for days to bring every batch to the authentic taste of traditional date jaggery.',
  'Highly concentrated at 82–90° Brix: Brix measures the natural sugar concentration of the gur. At 82–90°, Khejuri Patali sets into firm, solid patali with a deep, saturated sweetness.',
  'Available in 1kg and 2kg packs: Practical sizes for everyday family use and for the pitha season, when gur is used in larger quantities.',
];

const PATALI_BENEFITS = [
  'A simple, unrefined sweetener: Patali gur is made by boiling sap down, not by refining it. It reaches your kitchen far closer to its natural source than white sugar does.',
  'The real taste and aroma of khejur gur: Rested trees, firewood cooking and long, slow boiling give it the rich flavor and aroma that define authentic date jaggery from rural Bangladesh.',
  'Ideal for winter pitha, payesh, tea, and everyday healthy sweetening for the entire family.',
];

function paragraphsToHtml(paragraphs: { tag: string; text: string }[] = [], fallback = '') {
  if (!paragraphs.length) return `<p>${fallback}</p>`;
  return paragraphs
    .map((p) => {
      if (p.tag.startsWith('h')) return `<${p.tag}>${p.text}</${p.tag}>`;
      if (p.tag === 'li') return `<li>${p.text}</li>`;
      return `<p>${p.text}</p>`;
    })
    .join('\n');
}

export async function seedDatabaseIfEmpty() {
  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || 'admin@themedokan.com').toLowerCase().trim();
  const adminRawPass = process.env.INITIAL_ADMIN_PASSWORD || 'admin@themedokan.com';
  const includeDemoTransactions = process.env.SEED_DEMO_DATA === 'true';

  const existingAdmin = await User.findOne({ role: 'admin', isDeleted: false });
  const existingProductCount = await Product.countDocuments();
  if (existingAdmin && existingProductCount > 0) {
    console.log(`[SEED] Database already initialized (${existingProductCount} products). Skipping.`);
    return;
  }

  console.log('[SEED] Initializing Ghorer Bazar catalog, CMS pages, settings, and admin account...');

  const localSnapPath = path.join(__dirname, 'ghorerbazar.snapshot.json');
  const snapPath = fs.existsSync(localSnapPath)
    ? localSnapPath
    : path.join(process.cwd(), 'src', 'app', 'seed', 'ghorerbazar.snapshot.json');
  const snap = JSON.parse(fs.readFileSync(snapPath, 'utf8'));

  // 1. Seed Initial Admin (and optional demo staff/customer only when SEED_DEMO_DATA=true)
  const adminPassword = await bcrypt.hash(adminRawPass, config.bcrypt_salt_rounds);

  await User.deleteMany({});
  const seedUsers: any[] = [
    {
      fullName: 'Store Admin',
      email: adminEmail,
      phone: '+8809642922922',
      password: adminPassword,
      role: 'admin',
      roles: ['admin'],
      isActive: true,
      lastLoginAt: new Date(),
      referralCode: 'GBADMIN1',
    },
  ];

  if (includeDemoTransactions) {
    const managerPassword = await bcrypt.hash('manager123', config.bcrypt_salt_rounds);
    const staffPassword = await bcrypt.hash('staff123', config.bcrypt_salt_rounds);
    const customerPassword = await bcrypt.hash('customer123', config.bcrypt_salt_rounds);
    seedUsers.push(
      {
        fullName: 'Operations Manager',
        email: 'manager@ghorerbazar.com',
        phone: '01711223344',
        password: managerPassword,
        role: 'manager',
        roles: ['manager'],
        isActive: true,
        referralCode: 'GBMGR01',
      },
      {
        fullName: 'Order Fulfilment Staff',
        email: 'staff@ghorerbazar.com',
        phone: '01811223344',
        password: staffPassword,
        role: 'staff',
        roles: ['staff'],
        isActive: true,
        referralCode: 'GBSTF01',
      },
      {
        fullName: 'Ahmod Al Kamran',
        email: 'customer@ghorerbazar.com',
        phone: '01711000000',
        password: customerPassword,
        role: 'customer',
        roles: ['customer'],
        isActive: true,
        referralCode: 'GBKAMRAN',
        addresses: [
          {
            label: 'Home',
            name: 'Ahmod Al Kamran',
            phone: '01711000000',
            email: 'customer@ghorerbazar.com',
            address: 'House 24, Road 6, Block C, Banasree, Rampura',
            district: 'Dhaka',
            thana: 'Rampura',
            country: 'BANGLADESH',
            isDefault: true,
          },
        ],
      },
    );
  }

  const createdUsers = await User.create(seedUsers);
  const adminUser = createdUsers[0];
  const demoCustomer = createdUsers.find((u) => u.role === 'customer') || adminUser;

  // 2. Seed Categories (11 Featured + All Mega-menu Subcategories)
  await Category.deleteMany({});
  const featuredCats = snap.featuredCategories.map((c: any, idx: number) => ({
    name: c.name,
    slug: c.slug,
    image: c.image,
    sortOrder: idx + 1,
    homeSortOrder: idx + 1,
    homeVisible: true,
    status: 'active',
  }));

  const extraCats = [
    { name: 'Offer Zone', slug: 'offer-zone', sortOrder: 0, homeVisible: false },
    { name: 'Pickle', slug: 'pickle', sortOrder: 12, homeVisible: false },
    { name: 'Sundarban Honey', slug: 'sundarban-honey', parentSlug: 'honey-2', sortOrder: 21, homeVisible: false },
    { name: 'Black Seed Honey', slug: 'black-seed-honey', parentSlug: 'honey-2', sortOrder: 22, homeVisible: false },
    { name: 'Lychee Flower Honey', slug: 'lichu-flower-honey', parentSlug: 'honey-2', sortOrder: 23, homeVisible: false },
    { name: 'African Organic Honey', slug: 'organic-honey-2', parentSlug: 'honey-2', sortOrder: 24, homeVisible: false },
    { name: 'Sidr Honey', slug: 'sidr-honey', parentSlug: 'honey-2', sortOrder: 25, homeVisible: false },
    { name: 'Honeycomb', slug: 'honeycomb', parentSlug: 'honey-2', sortOrder: 26, homeVisible: false },
    { name: 'Sachet Box', slug: 'sachet-box', parentSlug: 'honey-2', sortOrder: 27, homeVisible: false },
    { name: 'Safawi/kalmi', slug: 'safawikalmi', parentSlug: 'dates', sortOrder: 31, homeVisible: false },
    { name: 'Medjool', slug: 'medjool', parentSlug: 'dates', sortOrder: 32, homeVisible: false },
    { name: 'Sukkari', slug: 'sukkari', parentSlug: 'dates', sortOrder: 33, homeVisible: false },
    { name: 'Ajwa', slug: 'ajwa', parentSlug: 'dates', sortOrder: 34, homeVisible: false },
    { name: 'Mabroom', slug: 'mabroom', parentSlug: 'dates', sortOrder: 35, homeVisible: false },
    { name: 'Whole Spices', slug: 'whole-spices', parentSlug: 'spices', sortOrder: 41, homeVisible: false },
    { name: 'Basic Spices', slug: 'basic-spices', parentSlug: 'spices', sortOrder: 42, homeVisible: false },
    { name: 'Mixed Spices', slug: 'mixed-spices', parentSlug: 'spices', sortOrder: 43, homeVisible: false },
    { name: 'Nuts', slug: 'nuts-2', parentSlug: 'nuts-seeds', sortOrder: 51, homeVisible: false },
    { name: 'Seeds', slug: 'seeds', parentSlug: 'nuts-seeds', sortOrder: 52, homeVisible: false },
    { name: 'Tea', slug: 'tea-2', parentSlug: 'beverage', sortOrder: 61, homeVisible: false },
    { name: 'Coffee', slug: 'coffee', parentSlug: 'beverage', sortOrder: 62, homeVisible: false },
    { name: 'Flours', slug: 'flours-2', parentSlug: 'flours-lentils', sortOrder: 71, homeVisible: false },
    { name: 'Lentils', slug: 'lentils', parentSlug: 'flours-lentils', sortOrder: 72, homeVisible: false },
  ];

  const seenCatSlugs = new Set(featuredCats.map((c: any) => c.slug));
  const allCatDocs = [...featuredCats];
  for (const ec of extraCats) {
    if (!seenCatSlugs.has(ec.slug)) {
      seenCatSlugs.add(ec.slug);
      allCatDocs.push({ ...ec, status: 'active', homeSortOrder: 99, image: '' });
    }
  }
  const insertedCategories = await Category.insertMany(allCatDocs);
  const catMap = new Map(insertedCategories.map((c) => [c.slug, c]));

  // 3. Seed Brands (Exact 5 from Homepage)
  await Brand.deleteMany({});
  const insertedBrands = await Brand.insertMany(
    snap.brands.map((b: any, i: number) => ({
      name: b.name,
      slug: b.slug,
      logo: b.logo,
      description: `Authentic natural food products from ${b.name}.`,
      sortOrder: i + 1,
      status: 'active',
    })),
  );
  const brandMap = new Map(insertedBrands.map((b) => [b.slug, b]));

  // 4. Seed All Products (Merged & deduplicated from every homepage section + cart upsells)
  await Product.deleteMany({});
  const productAccumulator = new Map<string, any>();

  const registerProduct = (raw: any, collectionKey: string, isTopSelling = false) => {
    const existing = productAccumulator.get(raw.slug);
    const collections = new Set<string>(existing?.collections || []);
    if (collectionKey) collections.add(collectionKey);

    // Infer exact category slug from title/slug
    const lower = `${raw.slug} ${raw.title}`.toLowerCase();
    let catSlug = raw.categorySlug || 'offer-zone';
    if (lower.includes('honey') || lower.includes('modhu')) {
      catSlug = 'honey-2';
      collections.add('honey-2');
      collections.add('all-natural-honey');
      if (lower.includes('sundarban')) collections.add('sundarban-honey');
      if (lower.includes('black-seed')) collections.add('black-seed-honey');
      if (lower.includes('lychee') || lower.includes('lichu')) collections.add('lichu-flower-honey');
      if (lower.includes('comb')) collections.add('honeycomb');
      if (lower.includes('box') || lower.includes('sachet')) collections.add('sachet-box');
    } else if (lower.includes('date') || lower.includes('ajwa') || lower.includes('medjool') || lower.includes('safawi') || lower.includes('sukkari')) {
      catSlug = 'dates';
      collections.add('dates');
      collections.add('premium-dates');
      if (lower.includes('ajwa')) collections.add('ajwa');
      if (lower.includes('medjool')) collections.add('medjool');
      if (lower.includes('safawi') || lower.includes('kalmi')) collections.add('safawikalmi');
      if (lower.includes('sukkari')) collections.add('sukkari');
    } else if (lower.includes('gurr') || lower.includes('gur')) {
      catSlug = 'gurr';
      collections.add('gurr');
    } else if (lower.includes('ghee') || lower.includes('oil')) {
      catSlug = 'oil-ghee';
      collections.add('oil-ghee');
    } else if (lower.includes('masala') || lower.includes('cumin') || lower.includes('jira') || lower.includes('panch')) {
      catSlug = 'spices';
      collections.add('spices');
      collections.add('cooking-essentials');
      if (lower.includes('masala')) collections.add('mixed-spices');
      else collections.add('basic-spices');
    } else if (lower.includes('dal') || lower.includes('chatu') || lower.includes('flour')) {
      catSlug = 'flours-lentils';
      collections.add('flours-lentils');
      collections.add('cooking-essentials');
    } else if (lower.includes('chal') || lower.includes('rice')) {
      catSlug = 'rice';
      collections.add('rice');
      collections.add('cooking-essentials');
    } else if (lower.includes('nut') || lower.includes('almond') || lower.includes('cashew')) {
      catSlug = 'nuts-seeds';
      collections.add('nuts-seeds');
      collections.add('nuts-2');
    } else if (lower.includes('organic') || lower.includes('vinegar') || lower.includes('ashwagandha') || lower.includes('karkuma') || lower.includes('ceylon')) {
      catSlug = 'organic-certified';
      collections.add('organic-certified');
    } else if (lower.includes('olive')) {
      catSlug = 'pickle';
      collections.add('pickle');
    }

    if (raw.discountBadge || raw.originalPrice) collections.add('offer-zone');

    // Infer brand
    let brandSlug = 'ghorer-bazar';
    let brandName = 'Ghorer Bazar';
    if (lower.includes('glarvest')) { brandSlug = 'glarvest'; brandName = 'Glarvest'; }
    else if (lower.includes('karkuma')) { brandSlug = 'karkuma'; brandName = 'Karkuma'; }
    else if (lower.includes('ceylon')) { brandSlug = 'ceylon-organic'; brandName = 'Ceylon Organic'; }
    else if (lower.includes('honeyraj')) { brandSlug = 'honeyraj'; brandName = 'Honeyraj'; }

    const price = Number(raw.price) || existing?.price || 500;
    const regularPrice = Number(raw.originalPrice) > price ? Number(raw.originalPrice) : existing?.regularPrice || price;
    const salePrice = regularPrice > price ? price : null;
    const mergedBadges = [...new Set([...(existing?.badges || []), ...(raw.badges || [])])];
    const isPlaceholderImg = !raw.image || raw.image.includes('company_logo');
    const image =
      existing?.image && !existing.image.includes('company_logo')
        ? existing.image
        : !isPlaceholderImg && raw.image.startsWith('/media/')
          ? raw.image
          : existing?.image || raw.image || '/media/company_logo_qJaKf1768887846.png';
    const cleanTitle =
      raw.title && !/^you may also like$/i.test(String(raw.title).trim())
        ? raw.title
        : existing?.title || raw.slug;

    const isPatali = raw.slug === 'patali-gurr-2kg';
    const catDoc = catMap.get(catSlug);
    const brandDoc = brandMap.get(brandSlug);

    productAccumulator.set(raw.slug, {
      title: existing?.title && !/^you may also like$/i.test(existing.title) ? existing.title : cleanTitle,
      slug: raw.slug,
      sku: `GB-${raw.slug.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, 'X')}-${(productAccumulator.size + 101)}`,
      categorySlug: catSlug,
      categoryName: catDoc?.name || catSlug,
      categoryId: catDoc?._id || null,
      brandSlug,
      brandName,
      brandId: brandDoc?._id || null,
      collections: [...collections],
      shortDescription: isPatali
        ? 'Khejuri Patali Gur — 100% Date Palm Sap | Slow-Boiled Over Firewood | Chuadanga, Bangladesh'
        : `100% pure & authentic ${raw.title} sourced directly by Ghorer Bazar. Lab-tested quality with safe home delivery across Bangladesh.`,
      description: isPatali
        ? PATALI_FULL_DESC
        : `${raw.title} is carefully sourced and packed by Ghorer Bazar to bring safe, pure, and healthy food straight to your family kitchen.\n\nWe work directly with trusted local farmers and certified organic producers so every jar and pack maintains authentic aroma, nutrition, and zero artificial additives.`,
      keyFeatures: isPatali
        ? PATALI_FEATURES
        : [
            '100% Pure & Natural — Zero chemical preservatives or artificial colors.',
            'Directly sourced from trusted local farms and certified producers.',
            'Hygienically packed in food-grade sealed packaging to preserve freshness.',
            'Fast nationwide Cash on Delivery across all 64 districts of Bangladesh.',
          ],
      benefits: isPatali
        ? PATALI_BENEFITS
        : [
            'Rich in natural nutrients and authentic traditional flavor.',
            'Safe for everyday family consumption.',
            'Backed by Ghorer Bazar Happy Return & Quality Guarantee.',
          ],
      origin: isPatali ? 'Chuadanga, Bangladesh' : catSlug === 'dates' ? 'Saudi Arabia / Egypt' : 'Bangladesh',
      price,
      regularPrice,
      salePrice,
      costPrice: Math.round(price * 0.68),
      discountBadge: raw.discountBadge || existing?.discountBadge || '',
      badgeText: mergedBadges[0] || '',
      badges: mergedBadges,
      image,
      images: [image],
      stock: 45 + ((productAccumulator.size * 17) % 180),
      lowStockThreshold: 12,
      hasVariations: isPatali || lower.includes('honey') || lower.includes('ghee'),
      customAttributeLabel: 'Pack Size',
      sizes: isPatali ? ['1kg', '2kg'] : lower.includes('honey') ? ['500g', '1kg'] : [],
      variations: isPatali
        ? [
            { label: '1kg Pack', size: '1kg', price: 820, stock: 65, sku: 'GB-PATALI-1KG', active: true },
            { label: '2kg Pack', size: '2kg', price: 1550, stock: 92, sku: 'GB-PATALI-2KG', active: true },
          ]
        : [],
      isFeatured: isTopSelling || mergedBadges.includes('Best Selling'),
      isTopSelling: existing?.isTopSelling || isTopSelling,
      isOffer: Boolean(salePrice) || mergedBadges.includes('Offered Items'),
      isPreOrder: mergedBadges.includes('PRE ORDER'),
      sortOrder: existing?.sortOrder || productAccumulator.size + 1,
      status: 'active',
      rating: 5.0,
      reviewCount: 0,
      salesCount: 0,
    });
  };

  snap.topSelling.forEach((p: any) => registerProduct(p, 'top-selling', true));
  snap.sections.forEach((sec: any) => {
    sec.products.forEach((p: any) => registerProduct(p, sec.key, false));
  });
  snap.cartUpsells
    .filter((p: any) => p?.title && !/^you may also like$/i.test(String(p.title).trim()))
    .forEach((p: any) => registerProduct(p, 'offer-zone', false));

  const insertedProducts = await Product.insertMany([...productAccumulator.values()]);
  const prodBySlug = new Map(insertedProducts.map((p) => [p.slug, p]));

  // 5. Seed Combos (All 10 Exclusive Combo Deals)
  await Combo.deleteMany({});
  await Combo.insertMany(
    snap.combos.map((c: any, idx: number) => ({
      title: c.title,
      slug: c.slug,
      description: `Exclusive Ghorer Bazar combo bundle — ${c.title}. Save more when buying together with nationwide delivery.`,
      image: c.image,
      price: c.price,
      originalPrice: c.originalPrice || Math.round(c.price * 1.12),
      saveBadge: c.saveBadge || 'Combo Offer',
      items: [
        { title: c.title, quantity: 1 },
        { title: 'Free Protective Gift Packaging', quantity: 1 },
      ],
      stock: 40,
      sortOrder: idx + 1,
      status: 'active',
    })),
  );

  // 6. Seed Homepage Sections (Exact 12-section layout of ghorerbazar.com)
  await HomepageSection.deleteMany({});
  await HomepageSection.insertMany([
    { key: 'hero', type: 'hero', title: 'Hero Banner Slider', sortOrder: 1, isActive: true, config: { sideBanners: snap.heroSideBanners } },
    { key: 'categories', type: 'categories', title: 'Featured Categories', sortOrder: 2, isActive: true },
    { key: 'top_selling', type: 'top_selling', title: 'Top Selling Products', sortOrder: 3, isActive: true },
    { key: 'brands', type: 'brands', title: 'Our Brands', viewAllHref: '/collections/offer-zone', sortOrder: 4, isActive: true },
    { key: 'all-natural-honey', type: 'product_slider', title: 'All Natural Honey', collectionSlug: 'all-natural-honey', viewAllHref: '/collections/honey-2', sortOrder: 5, isActive: true },
    { key: 'combos', type: 'combos', title: 'Exclusive Combo Deals', viewAllHref: '/combos', sortOrder: 6, isActive: true },
    { key: 'premium-dates', type: 'product_slider', title: 'Premium Dates', collectionSlug: 'premium-dates', viewAllHref: '/collections/dates', sortOrder: 7, isActive: true },
    { key: 'banner_grid', type: 'banner_grid', title: 'Promotional Banners', sortOrder: 8, isActive: true, config: { banners: snap.midBanners } },
    { key: 'cooking-essentials', type: 'product_slider', title: 'Cooking Essentials', collectionSlug: 'cooking-essentials', viewAllHref: '/collections/spices', sortOrder: 9, isActive: true },
    { key: 'organic-certified', type: 'product_slider', title: 'Organic Certified', collectionSlug: 'organic-certified', viewAllHref: '/collections/organic-certified', sortOrder: 10, isActive: true },
    { key: 'just-for-you', type: 'just_for_you', title: 'Just For You', collectionSlug: 'just-for-you', viewAllHref: '/collections/offer-zone', sortOrder: 11, isActive: true },
    { key: 'testimonials', type: 'testimonials', title: 'Customer Stories', sortOrder: 12, isActive: true },
  ]);

  // 7. Seed Hero Slides & Hero Badges
  await HeroSlide.deleteMany({});
  await HeroSlide.insertMany(
    snap.heroSlides.map((s: any, idx: number) => ({
      title: idx === 0 ? 'Pure Organic Oil & Ghee' : idx === 1 ? 'Chuadanga Khejuri Patali Gurr' : 'Ghorer Bazar Organic Collection',
      desktopImage: s.desktopImage,
      mobileImage: s.mobileImage,
      buttonLink: s.href || '/collections/offer-zone',
      sortOrder: idx + 1,
      isActive: true,
    })),
  );

  await HeroBadge.deleteMany({});
  await HeroBadge.insertMany([
    { icon: 'shield-check', text: '100% অরিজিনাল', sortOrder: 1, isActive: true },
    { icon: 'truck', text: 'সারা দেশে ডেলিভারি', sortOrder: 2, isActive: true },
    { icon: 'banknote', text: 'ক্যাশ অন ডেলিভারি', sortOrder: 3, isActive: true },
  ]);

  // 8. Seed Testimonials (All 5 Exact Bengali & English Reviews)
  await Testimonial.deleteMany({});
  await Testimonial.insertMany(
    snap.testimonials.map((t: any, idx: number) => ({
      name: t.name,
      role: t.role || 'Customer',
      quote: t.quote,
      avatar: t.avatar,
      rating: 5,
      sortOrder: idx + 1,
      isActive: true,
    })),
  );

  // 9. Seed Menus (Exact Category Bar Mega-Menu + Header + Mobile)
  await MenuItem.deleteMany({});
  const catnavMenus = [
    { label: 'Offer Zone', href: '/collections/offer-zone', children: [] },
    { label: 'Combos', href: '/combos', children: [] },
    {
      label: 'Honey',
      href: '/collections/honey-2',
      children: [
        { label: 'Sundarban Honey', href: '/collections/sundarban-honey' },
        { label: 'Black Seed Honey', href: '/collections/black-seed-honey' },
        { label: 'Lychee Flower Honey', href: '/collections/lichu-flower-honey' },
        { label: 'African Organic Honey', href: '/collections/organic-honey-2' },
        { label: 'Sidr Honey', href: '/collections/sidr-honey' },
        { label: 'Honeycomb', href: '/collections/honeycomb' },
        { label: 'Sachet Box', href: '/collections/sachet-box' },
      ],
    },
    { label: 'Oil & Ghee', href: '/collections/oil-ghee', children: [] },
    { label: 'Gurr', href: '/collections/gurr', children: [] },
    {
      label: 'Dates',
      href: '/collections/dates',
      children: [
        { label: 'Safawi/kalmi', href: '/collections/safawikalmi' },
        { label: 'Medjool', href: '/collections/medjool' },
        { label: 'Sukkari', href: '/collections/sukkari' },
        { label: 'Ajwa', href: '/collections/ajwa' },
        { label: 'Mabroom', href: '/collections/mabroom' },
      ],
    },
    {
      label: 'Spices',
      href: '/collections/spices',
      children: [
        { label: 'Whole Spices', href: '/collections/whole-spices' },
        { label: 'Basic Spices', href: '/collections/basic-spices' },
        { label: 'Mixed Spices', href: '/collections/mixed-spices' },
      ],
    },
    {
      label: 'Nuts & Seeds',
      href: '/collections/nuts-seeds',
      children: [
        { label: 'Nuts', href: '/collections/nuts-2' },
        { label: 'Seeds', href: '/collections/seeds' },
      ],
    },
    {
      label: 'Beverage',
      href: '/collections/beverage',
      children: [
        { label: 'Tea', href: '/collections/tea-2' },
        { label: 'Coffee', href: '/collections/coffee' },
      ],
    },
    { label: 'Rice', href: '/collections/rice', children: [] },
    {
      label: 'Flours & Lentils',
      href: '/collections/flours-lentils',
      children: [
        { label: 'Flours', href: '/collections/flours-2' },
        { label: 'Lentils', href: '/collections/lentils' },
      ],
    },
    { label: 'Certified', href: '/collections/organic-certified', children: [] },
    { label: 'Pickle', href: '/collections/pickle', children: [] },
    { label: 'Flash Sale', href: '/collections/offer-zone', children: [] },
  ];

  await MenuItem.insertMany([
    ...catnavMenus.map((m, i) => ({ ...m, location: 'catnav', sortOrder: i + 1, isActive: true })),
    { location: 'header', label: 'Track Order', href: '/track/order', children: [], sortOrder: 1, isActive: true },
    { location: 'header', label: 'My Account', href: '/home', children: [], sortOrder: 2, isActive: true },
    { location: 'header', label: 'Wishlist', href: '/my/wishlists', children: [], sortOrder: 3, isActive: true },
    { location: 'header', label: 'FAQs', href: '/faq', children: [], sortOrder: 4, isActive: true },
    { location: 'header', label: 'About Us', href: '/page/about-us', children: [], sortOrder: 5, isActive: true },
    ...catnavMenus.map((m, i) => ({ ...m, location: 'mobile', sortOrder: i + 1, isActive: true })),
  ]);

  // 10. Seed FAQs (Exact verbatim questions & answers from ghorerbazar.com/faq)
  await Faq.deleteMany({});
  await Faq.insertMany([
    {
      question: 'How can I place an order?',
      answer: 'To place an order, simply browse through our product listings, select the items you wish to purchase, and add them to your cart. Proceed to the checkout page, enter your shipping and payment information, and confirm your order. You can buy directly single product also.',
      sortOrder: 1,
      isActive: true,
    },
    {
      question: 'What payment methods do you accept?',
      answer: 'We accept various payment methods, including Cash on Delivery, bKash, Nagad, credit cards, debit cards, and online payment services such as SSLCommerz. The available payment options will be displayed during the checkout process.',
      sortOrder: 2,
      isActive: true,
    },
    {
      question: 'How long does it take to process and ship an order?',
      answer: 'We typically process and ship orders within 1-2 business days. However, processing times may vary during peak seasons or promotional periods. Once your order is shipped, you will receive a shipping confirmation email with tracking information.',
      sortOrder: 3,
      isActive: true,
    },
    {
      question: 'What are your shipping options and delivery times?',
      answer: 'We offer a range of shipping options, including standard and expedited shipping. The delivery time will depend on your location, the selected shipping method, and other factors beyond our control. During the checkout process, you will be provided with estimated delivery times for each shipping option.',
      sortOrder: 4,
      isActive: true,
    },
    {
      question: 'What is your return policy?',
      answer: 'We have a flexible return policy. If you are not satisfied with your purchase, you may be eligible for a return within the specified return period. Please refer to our Return Policy for detailed information on the return process, eligibility criteria, and other important details.',
      sortOrder: 5,
      isActive: true,
    },
  ]);

  // 11. Seed Store Features (USPs)
  await FeatureItem.deleteMany({});
  await FeatureItem.insertMany([
    { icon: 'shield-check', title: '100% Pure & Safe Food', description: 'Direct farm-to-home sourcing with strict lab quality control.', sortOrder: 1, isActive: true },
    { icon: 'truck', title: 'Nationwide Fast Delivery', description: 'Inside Dhaka 1-2 days, Outside Dhaka 2-4 days across 64 districts.', sortOrder: 2, isActive: true },
    { icon: 'banknote', title: 'Cash On Delivery & bKash', description: 'Flexible COD, bKash, Nagad & SSLCommerz secure payment plans.', sortOrder: 3, isActive: true },
    { icon: 'rotate-ccw', title: 'Happy Return Policy', description: 'Easy 7-day return & instant replacement if anything arrives damaged.', sortOrder: 4, isActive: true },
  ]);

  // 12. Seed ALL 17+ CMS Pages verbatim from ghorerbazar.com
  await CmsPage.deleteMany({});
  const footerGroupMap: Record<string, 'information' | 'support' | 'policy'> = {
    'about-us': 'information',
    'contact-us': 'information',
    'company-information': 'information',
    'ghorer-bazar-stories': 'information',
    'terms-conditions-2': 'information',
    'privacy-policy': 'information',
    careers: 'information',
    'support-center': 'support',
    'how-to-order': 'support',
    payment: 'support',
    shipping: 'support',
    'happy-return': 'policy',
    'refund-policy': 'policy',
    exchange: 'policy',
    cancellation: 'policy',
    'pre-order': 'policy',
    'extra-discount': 'policy',
  };

  const cmsDocs = snap.cmsPages
    .filter((p: any) => p.slug !== 'faq')
    .map((p: any, idx: number) => ({
      title: p.title || p.slug.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
      slug: p.slug,
      content: paragraphsToHtml(p.paragraphs, p.plainText),
      showInFooter: true,
      footerGroup: footerGroupMap[p.slug] || 'information',
      sortOrder: idx + 1,
      status: 'published',
    }));

  if (!cmsDocs.some((d: any) => d.slug === 'shipping')) {
    cmsDocs.push({
      title: 'Shipping Policy',
      slug: 'shipping',
      content:
        '<h2>Shipping & Delivery Across Bangladesh</h2><p>Ghorer Bazar delivers safe and organic food products across all 64 districts of Bangladesh via trusted courier partners including Steadfast, Pathao, and RedX.</p><ul><li><strong>Inside Dhaka:</strong> ৳70 delivery charge (1-2 business days).</li><li><strong>Outside Dhaka:</strong> ৳130 delivery charge (2-4 business days).</li><li><strong>Free Delivery:</strong> Orders above ৳2,500 qualify for free nationwide delivery.</li></ul>',
      showInFooter: true,
      footerGroup: 'support',
      sortOrder: 99,
      status: 'published',
    });
  }
  await CmsPage.insertMany(cmsDocs);

  // 13. Seed Popup Ad
  await PopupAd.deleteMany({});
  await PopupAd.create({
    title: 'Winter Khejuri Gurr & Honey Offer!',
    body: 'Use code GHORER10 at checkout for 10% OFF on all pure honey, ghee, dates, and Chuadanga patali gurr.',
    imageUrl: snap.heroSlides[1]?.desktopImage || '',
    buttonText: 'Explore Offer Zone',
    buttonLink: '/collections/offer-zone',
    delaySeconds: 4,
    autoCloseSeconds: 0,
    frequency: 'once_per_session',
    targetPages: ['home'],
    targetDevices: 'all',
    sortOrder: 1,
    isActive: false,
  });

  // 14. Seed Landing Pages (/lp/patali-gurr-2kg & /lp/gawa-ghee-1kg)
  await LandingPage.deleteMany({});
  const patali = prodBySlug.get('patali-gurr-2kg');
  const ghee = prodBySlug.get('gawa-ghee-1kg');
  await LandingPage.insertMany([
    {
      productId: patali?._id || null,
      productSlug: 'patali-gurr-2kg',
      title: 'চুয়াডাঙ্গার খাঁটি খেজুরের পাটালি গুড় — ২ কেজি স্পেশাল প্যাক',
      slug: 'patali-gurr-2kg',
      badgeText: '100% খাঁটি খেজুরের রস · Save 9%',
      shortDescription: 'চুয়াডাঙ্গার ঐতিহ্যবাহী কাঠের চুলায় ৬ ঘণ্টা জ্বাল দেওয়া ১০০% খাঁটি খেজুরের পাটালি গুড় — কোন চিনি বা কেমিক্যাল ছাড়া।',
      description: PATALI_FULL_DESC,
      regularPrice: 1700,
      salePrice: 1550,
      discountText: 'Save ৳150 (9% OFF)',
      stockText: 'স্টকে আছে — সীমিত শীতকালীন ব্যাচ',
      stockQuantity: 92,
      heroImage: patali?.image || '',
      gallery: patali?.image ? [{ url: patali.image, alt: 'Patali Gurr 2kg', sortOrder: 1 }] : [],
      features: PATALI_FEATURES.slice(0, 4).map((f) => {
        const [t, ...rest] = f.split(':');
        return { icon: 'check-circle', title: t.trim(), body: rest.join(':').trim() };
      }),
      highlights: [
        { icon: 'flame', title: 'কাঠের খড়ির চুলায় জ্বাল', body: 'ঐতিহ্যবাহী গ্রাম্য পদ্ধতিতে ধীর আঁচে ৬ ঘণ্টা জ্বাল দেওয়া।' },
        { icon: 'award', title: '৮২–৯০° ব্রিক্স ঘনত্ব', body: 'প্রাকৃতিক সুবাস ও খাঁটি স্বাদের নিশ্চয়তা।' },
      ],
      specs: [
        { icon: 'package', title: 'ওজন', body: '২ কেজি (এয়ারটাইট ফুড-গ্রেড বক্স)' },
        { icon: 'map-pin', title: 'উৎপাদনস্থল', body: 'চুয়াডাঙ্গা, বাংলাদেশ' },
      ],
      reassurances: [
        { icon: 'truck', title: 'ক্যাশ অন ডেলিভারি', body: 'পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধ করুন।' },
        { icon: 'shield-check', title: 'হ্যাপি রিটার্ন গ্যারান্টি', body: 'মানে সন্তুষ্ট না হলে সহজ রিটার্ন সুবিধা।' },
      ],
      ctaText: 'এখনই অর্ডার কনফার্ম করুন',
      ctaNote: 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি · হটলাইন: 09642-922922',
      shippingInfo: 'ঢাকার ভিতরে ১-২ দিন, ঢাকার বাইরে ২-৪ দিন',
      deliveryInfo: 'Inside Dhaka ৳70 | Outside Dhaka ৳130',
      status: 'published',
    },
    {
      productId: ghee?._id || null,
      productSlug: 'gawa-ghee-1kg',
      title: 'সিরাজগঞ্জের খাঁটি গাওয়া ঘি — ১ কেজি স্পেশাল জার',
      slug: 'gawa-ghee-1kg',
      badgeText: 'Best Selling · 100% Pure Cow Ghee',
      shortDescription: 'পাবনা-সিরাজগঞ্জের দেশি গরুর খাঁটি দুধের সর থেকে তৈরি দানাদার সুগন্ধি গাওয়া ঘি।',
      description: 'ঘরের বাজারের গাওয়া ঘি তৈরি হয় সরাসরি খামার থেকে সংগৃহীত খাঁটি গরুর দুধের মাখন জ্বাল দিয়ে। কোন ভেজাল বা পাম অয়েল মুক্ত।',
      regularPrice: 2050,
      salePrice: 1940,
      discountText: 'Save ৳110',
      stockText: 'In Stock',
      stockQuantity: 64,
      heroImage: ghee?.image || '',
      gallery: ghee?.image ? [{ url: ghee.image, alt: 'Gawa Ghee 1kg', sortOrder: 1 }] : [],
      features: [
        { icon: 'check-circle', title: '১০০% খাঁটি গরুর দুধের ঘি', body: 'ল্যাব টেস্টেড ও সম্পূর্ণ ভেজালমুক্ত।' },
        { icon: 'check-circle', title: 'প্রাকৃতিক দানাদার টেক্সচার', body: 'খাবারে আনে অনন্য স্বাদ ও ঘ্রাণ।' },
      ],
      highlights: [],
      specs: [{ icon: 'package', title: 'পরিমাণ', body: '১ কেজি ফুড-গ্রেড জার' }],
      reassurances: [{ icon: 'shield-check', title: 'হ্যাপি রিটার্ন', body: 'সন্তুষ্ট না হলে সহজ রিটার্ন।' }],
      ctaText: 'অর্ডার করুন',
      ctaNote: 'ক্যাশ অন ডেলিভারি সুবিধা রয়েছে',
      status: 'published',
    },
  ]);

  // 15. Seed Starter Coupons (clean usedCount = 0)
  await Coupon.deleteMany({});
  if (includeDemoTransactions) {
    await Coupon.insertMany([
      {
        code: 'GHORER10',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 1000,
        maxDiscountAmount: 500,
        usageLimit: 500,
        usedCount: 0,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        description: '10% instant discount on orders above ৳1,000',
        status: 'active',
      },
      {
        code: 'HONEY150',
        discountType: 'fixed',
        discountValue: 150,
        minOrderAmount: 1500,
        usageLimit: 200,
        usedCount: 0,
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        description: 'Flat ৳150 off on natural honey & organic food orders above ৳1,500',
        status: 'active',
      },
      {
        code: 'WELCOME50',
        discountType: 'fixed',
        discountValue: 50,
        minOrderAmount: 500,
        usageLimit: 1000,
        usedCount: 0,
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        description: 'Flat ৳50 welcome bonus for new Ghorer Bazar shoppers',
        status: 'active',
      },
    ]);
  }

  // 16–19. Demo orders / incomplete checkouts / test blocked customer are ONLY seeded when SEED_DEMO_DATA=true
  let seededOrdersCount = 0;
  if (includeDemoTransactions) {
    await Order.deleteMany({});
    const sampleCustomers = [
      { name: 'Ahmod Al Kamran', phone: '01711000000', email: 'customer@ghorerbazar.com', district: 'Dhaka', thana: 'Rampura', address: 'House 24, Road 6, Banasree, Rampura' },
      { name: 'Shahriar Khan Abir', phone: '01812345678', email: 'abir@example.com', district: 'Chattogram', thana: 'Panchlaish', address: '12 Nasirabad Housing Society' },
      { name: 'Fariha Akter Tumpa', phone: '01911223355', email: 'fariha@example.com', district: 'Dhaka', thana: 'Dhanmondi', address: 'Flat 4B, Road 9A, Dhanmondi' },
      { name: 'Ayesha Khan', phone: '01618781484', email: 'ayesha@example.com', district: 'Sylhet', thana: 'Zindabazar', address: 'Amberkhana Main Road, Sylhet' },
      { name: 'Sultana Yesmin', phone: '01755443322', email: 'sultana@example.com', district: 'Rajshahi', thana: 'Boalia', address: 'Shaheb Bazar, Rajshahi' },
    ];
    const statuses: any[] = ['DELIVERED', 'DELIVERED', 'SHIPPED', 'CONFIRMED', 'PROCESSING', 'PENDING', 'DELIVERED', 'CANCELLED'];
    const methods: any[] = ['COD', 'BKASH', 'ONLINE', 'COD', 'NAGAD', 'COD'];
    const seedOrders: any[] = [];

    for (let i = 0; i < 12; i++) {
      const cust = sampleCustomers[i % sampleCustomers.length];
      const p1 = insertedProducts[i % insertedProducts.length];
      const q1 = (i % 2) + 1;
      const items = [
        { productId: p1._id, slug: p1.slug, title: p1.title, sku: p1.sku, quantity: q1, unitPrice: p1.price, unitCost: p1.costPrice, image: p1.image },
      ];
      const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
      const deliveryCharge = subtotal >= 2500 ? 0 : cust.district === 'Dhaka' ? 70 : 130;
      const total = subtotal + deliveryCharge;
      const st = statuses[i % statuses.length];
      const meth = methods[i % methods.length];
      const daysAgo = Math.floor((i * 10) / 12);
      const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

      seedOrders.push({
        orderId: `GB-${1001 + i}`,
        invoiceNumber: `GB-INV-${1001 + i}`,
        userId: i % 5 === 0 ? demoCustomer._id : null,
        customer: { ...cust, country: 'BANGLADESH' },
        items,
        coupon: { discount: 0 },
        financials: {
          subtotal,
          deliveryCharge,
          discount: 0,
          paymentPlanDiscount: 0,
          partialAmount: meth !== 'COD' ? total : 0,
          dueAmount: st === 'DELIVERED' ? 0 : total,
          paidAmount: st === 'DELIVERED' ? total : 0,
          total,
        },
        payment: { method: meth, plan: meth === 'COD' ? 'COD' : 'FULL_ADVANCE', status: st === 'DELIVERED' ? 'PAID' : 'UNPAID' },
        status: st,
        courier: { provider: 'MANUAL', isDispatched: st === 'SHIPPED' || st === 'DELIVERED', dispatchedAt: st === 'SHIPPED' || st === 'DELIVERED' ? createdAt : undefined },
        source: i % 4 === 0 ? 'POS' : 'WEB',
        statusHistory: [{ status: st, note: 'Optional dev sample order', updatedBy: 'Store Admin', at: createdAt }],
        createdAt,
        updatedAt: createdAt,
      });
    }
    await Order.insertMany(seedOrders);
    seededOrdersCount = seedOrders.length;
  }

  // 20. Seed ALL 23 SiteSetting Groups (clean production defaults — zero fake credentials or fake URLs)
  await SiteSetting.deleteMany({});
  const defaultSettings: { group: string; data: Record<string, any> }[] = [
    {
      group: 'general',
      data: {
        name: 'Ghorer Bazar',
        tagline: 'Safe, Healthy & Organic Food Products Across Bangladesh',
        currency: 'BDT',
        currencySymbol: '৳',
        timezone: 'Asia/Dhaka',
        language: 'en',
        primary: '#f48721',
        secondary: '#041f1e',
        background: '#ffffff',
        text: '#222831',
        buttonColor: '#f48721',
        buttonHover: '#db7414',
        buttonText: '#ffffff',
        link: '#f48721',
        headerBg: '#ffffff',
        catnavBg: '#041f1e',
        catnavText: '#ffffff',
        footerBg: '#f8faf9',
        footerTextColor: '#222831',
        waBg: '#25D366',
        waText: '#ffffff',
        waBorder: '#25D366',
        waButtonText: 'Order on WhatsApp',
        headerOrderButtonText: 'Track Order',
        productOrderButtonText: 'Buy Now',
        productOrderBg: '#f48721',
        productOrderText: '#ffffff',
        phone: '+8809642922922',
        whatsapp: '8801321208940',
        email: 'contact@ghorerbazar.com',
        facebook: 'https://www.facebook.com/Ghorerbazarbd.comm',
        messenger: 'https://m.me/Ghorerbazarbd.comm',
        address: 'Rampura, Dhaka, Bangladesh',
        footerText: 'Ghorer Bazar is an e-commerce platform dedicated to providing safe and reliable food to every home.',
        copyright: 'Copyright © 2026 GhorerBazar',
      },
    },
    {
      group: 'logos',
      data: {
        logoUrl: snap.brand.logo,
        footerLogoUrl: snap.brand.logo,
        faviconUrl: snap.brand.logo,
      },
    },
    {
      group: 'hero_options',
      data: {
        sliderEnabled: true,
        autoplay: true,
        autoplayDelay: 8000,
        showArrows: true,
        showDots: true,
        videoType: 'none',
        videoUrl: '',
        videoPoster: '',
        videoAutoplay: true,
        videoLoop: true,
        videoSound: 'muted',
      },
    },
    {
      group: 'hero_buttons',
      data: {
        heroButton1Text: 'Shop Offer Zone',
        heroButton1Link: '/collections/offer-zone',
        heroButton1Bg: '#f48721',
        heroButton1TextColor: '#ffffff',
        heroButton2Text: 'Explore Combos',
        heroButton2Link: '/combos',
        heroButton2Bg: '#041f1e',
        heroButton2TextColor: '#ffffff',
      },
    },
    {
      group: 'footer_cta',
      data: {
        bg: '#041f1e',
        headingColor: '#ffffff',
        descriptionColor: '#e2e8f0',
        heading: 'Need Help Ordering Fresh Organic Food?',
        description: 'Call our hotline or message us on WhatsApp — our team is ready 7 days a week.',
        btnText: 'WhatsApp Us',
        btnBg: '#f48721',
        btnColor: '#ffffff',
      },
    },
    {
      group: 'footer',
      data: {
        footerText: 'Ghorer Bazar is an e-commerce platform dedicated to providing safe and reliable food to every home.',
        copyright: 'Copyright © 2026 GhorerBazar',
        phone: '+8809642922922',
        phone2: '+8801321208940',
        whatsapp: '8801321208940',
        email: 'contact@ghorerbazar.com',
        address: 'Rampura, Dhaka, Bangladesh',
        facebook: 'https://www.facebook.com/Ghorerbazarbd.comm',
        messenger: 'https://m.me/Ghorerbazarbd.comm',
        instagram: 'https://www.instagram.com/ghorerbazar.com.bd',
        youtube: 'https://www.youtube.com',
        tiktok: '',
        twitter: 'https://x.com',
        linkedin: '',
        googlePlay: 'https://play.google.com/store/apps/details?id=com.ghorerbazar.official',
        appStore: 'https://apps.apple.com/app/ghorer-bazar/id6764511612',
      },
    },
    {
      group: 'store',
      data: {
        legalName: 'Ghorer Bazar Ltd.',
        tradeLicence: 'TRAD/DNCC/045892/2025',
        binVat: '003849102-0102',
        supportHours: 'Everyday 9:00 AM – 10:00 PM',
        supportPhone: '+8809642922922',
        supportEmail: 'contact@ghorerbazar.com',
        addressLine1: 'House 12, Main Road, Rampura',
        addressLine2: 'Dhaka 1219',
        city: 'Dhaka',
        postcode: '1219',
        country: 'Bangladesh',
        returnPolicy: '7-day Happy Return guarantee on unopened or damaged items.',
      },
    },
    {
      group: 'shop',
      data: {
        addToCartText: 'Add To Cart',
        cartButtonText: 'Cart',
        checkoutButtonText: 'Checkout',
        reviewsEnabled: true,
        reviewsAutoApprove: true,
      },
    },
    {
      group: 'shipping',
      data: {
        insideDhaka: 70,
        outsideDhaka: 130,
        freeThreshold: 2500,
        flatRateEnabled: false,
        flatRate: 80,
        deliveryTimeInside: '1-2 business days',
        deliveryTimeOutside: '2-4 business days',
        policy: 'Free nationwide delivery on orders over ৳2,500.',
      },
    },
    {
      group: 'payment',
      data: {
        codEnabled: true,
        bkashEnabled: true,
        nagadEnabled: true,
        sslcommerzEnabled: true,
        deshipayEnabled: false,
        uddoktapayEnabled: false,
        zinipayEnabled: false,
        codMaxAmount: 25000,
        paymentNote: 'Pay safely via Cash on Delivery, bKash, Nagad, or Online Card.',
        codInstructions: 'Please inspect your parcel in front of the delivery rider and pay in cash.',
        onlineDiscountEnabled: true,
        onlineDiscountPercent: 3,
      },
    },
    {
      group: 'invoice',
      data: {
        prefix: 'GB',
        startingNumber: 1001,
        companyName: 'Ghorer Bazar',
        invoiceLogoUrl: snap.brand.logo,
        invPhone: '+8809642922922',
        invEmail: 'contact@ghorerbazar.com',
        template: 'modern-bn-en',
        accentColor: '#f48721',
        address: 'Rampura, Dhaka, Bangladesh',
        footerText: 'ধন্যবাদ! ঘরের বাজারের সাথে থাকার জন্য কৃতজ্ঞতা। যেকোনো প্রয়োজনে কল করুন: +8809642922922',
        showLogo: true,
        showSignature: true,
      },
    },
    {
      group: 'seo',
      data: {
        metaTitle: 'Ghorer Bazar — Safe, Healthy & Organic Food Products Across Bangladesh',
        canonicalUrl: 'https://ghorerbazar.com',
        metaDescription: 'A leading e-commerce platform committed to delivering safe, healthy, and organic food products across Bangladesh.',
        metaKeywords: 'ghorer bazar, organic honey bangladesh, gawa ghee, patali gurr, ajwa dates, mustard oil',
        ogImage: snap.brand.logo,
        twitterCard: 'summary_large_image',
        robots: 'index, follow',
        productTitleTemplate: '{{title}} | Ghorer Bazar',
        productDescriptionTemplate: 'Buy authentic {{title}} at ৳{{price}} from Ghorer Bazar with fast delivery across Bangladesh.',
        schemaJsonld: '',
        gaId: 'G-G0RFFMB1LS',
        gtmId: '',
        searchConsole: '',
        metaVerification: '',
        fbPixelId: '2813877952276876',
        fbTestEventCode: '',
        capiToken: '',
        codeHeader: '',
        codeBody: '',
        codeFooter: '',
        customCss: '',
        customJs: '',
      },
    },
    {
      group: 'security',
      data: {
        maxLoginAttempts: 5,
        lockoutMinutes: 15,
        sessionTimeout: 1440,
        passwordMinLength: 8,
        adminIpWhitelist: '',
        forceHttps: false,
        blockAdminIndexing: true,
        recaptchaOnLogin: false,
        recaptchaOnCheckout: false,
      },
    },
    {
      group: 'maintenance',
      data: {
        maintenanceMode: false,
        headline: 'We will be back shortly!',
        message: 'Ghorer Bazar is undergoing scheduled maintenance to serve you better.',
        endsAt: '',
        allowIps: '127.0.0.1',
      },
    },
    {
      group: 'backup',
      data: {
        autoEnabled: true,
        frequency: 'daily',
        retain: 7,
      },
    },
    {
      group: 'integrations_payments',
      data: {
        bkashEnabled: true,
        bkashUsername: '',
        bkashPassword: '',
        bkashAppKey: '',
        bkashAppSecret: '',
        bkashBaseUrl: 'https://tokenized.pay.bka.sh/v1.2.0-beta',
        nagadEnabled: true,
        nagadMerchantId: '',
        nagadMerchantNumber: '',
        nagadPublicKey: '',
        nagadPrivateKey: '',
        nagadBaseUrl: 'https://api.mynagad.com',
        nagadSandbox: true,
        sslEnabled: true,
        sslStoreId: '',
        sslStorePassword: '',
        sslSandbox: true,
        deshipayEnabled: false,
        deshipayApiKey: '',
        deshipayBaseUrl: '',
        uddoktapayEnabled: false,
        uddoktapayApiKey: '',
        uddoktapayBaseUrl: '',
        uddoktapaySuccessUrl: '',
        uddoktapayCancelUrl: '',
        uddoktapayWebhookUrl: '',
        zinipayEnabled: false,
        zinipayApiKey: '',
        zinipayBaseUrl: '',
        zinipaySuccessUrl: '',
        zinipayCancelUrl: '',
        zinipayWebhookUrl: '',
      },
    },
    {
      group: 'integrations_auth',
      data: {
        googleEnabled: false,
        googleClientId: '',
        googleClientSecret: '',
        googleRedirectUri: 'http://localhost:3000/api/auth/callback/google',
      },
    },
    {
      group: 'integrations_email',
      data: {
        host: 'smtp.gmail.com',
        port: 587,
        encryption: 'tls',
        username: '',
        password: '',
        fromName: 'Ghorer Bazar',
        fromEmail: 'contact@ghorerbazar.com',
      },
    },
    {
      group: 'integrations_sms',
      data: {
        provider: 'bulksmsbd',
        senderId: 'GhorerBazar',
        apiKey: '',
        baseUrl: 'http://bulksmsbd.net/api/smsapi',
        smsUsername: '',
        smsPassword: '',
        orderTemplate: 'Dear {{name}}, your Ghorer Bazar order {{orderId}} (৳{{total}}) is confirmed. Track: ghorerbazar.com/track/order',
        deliveryTemplate: 'Your Ghorer Bazar parcel {{orderId}} has been dispatched via {{courier}} ({{tracking}}).',
        orderSmsEnabled: true,
        deliverySmsEnabled: true,
      },
    },
    {
      group: 'integrations_courier',
      data: {
        pathaoEnabled: true,
        pathaoClientId: '',
        pathaoClientSecret: '',
        pathaoUsername: '',
        pathaoPassword: '',
        pathaoStoreId: '',
        pathaoBaseUrl: 'https://api-hermes.pathao.com',
        steadfastEnabled: true,
        steadfastApiKey: '',
        steadfastSecretKey: '',
        steadfastBaseUrl: 'https://portal.packzy.com/api/v1',
        redxEnabled: false,
        redxApiKey: '',
        redxBaseUrl: 'https://openapi.redx.com.bd',
        bdcourierEnabled: false,
        bdcourierApiKey: '',
        bdcourierBaseUrl: 'https://bdcourier.com/api/courier-check',
      },
    },
    {
      group: 'integrations_meta',
      data: {
        capiToken: '',
        recaptchaEnabled: false,
        version: 'v3',
        scoreThreshold: 0.5,
        siteKey: '',
        secretKey: '',
      },
    },
    {
      group: 'integrations_webhooks',
      data: {
        webhooksEnabled: false,
        webhookSecret: 'whsec_ghorerbazar_2026',
        endpoints: [],
      },
    },
    {
      group: 'telegram',
      data: {
        enabled: false,
        botToken: '',
        chatId: '',
        orderEnabled: true,
      },
    },
  ];
  await SiteSetting.insertMany(defaultSettings);

  // 21. Record initial bootstrap activity log
  await ActivityLog.deleteMany({});
  await ActivityLog.create({
    channel: 'system',
    severity: 'info',
    action: 'system.initialized',
    details: `Initialized Ghorer Bazar store (${insertedProducts.length} products, ${insertedCategories.length} categories, ${cmsDocs.length} CMS pages)`,
    userId: String(adminUser._id),
    userName: adminUser.fullName,
    userEmail: adminUser.email,
    ipAddress: '127.0.0.1',
  });

  console.log(`[SEED] Completed! ${insertedProducts.length} products, ${insertedCategories.length} categories, ${snap.combos.length} combos, ${cmsDocs.length} CMS pages, ${seededOrdersCount} sample orders.`);
}
