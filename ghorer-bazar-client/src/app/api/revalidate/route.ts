import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

const ALL_TAGS = [
  'products',
  'categories',
  'brands',
  'combos',
  'homepage',
  'menus',
  'pages',
  'faqs',
  'landing-pages',
  'popups',
  'settings',
] as const;

async function handleRevalidate(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  const expectedSecret = process.env.REVALIDATION_SECRET;

  if (expectedSecret && secret !== expectedSecret) {
    return NextResponse.json({ message: 'Invalid revalidation secret' }, { status: 401 });
  }

  const requestedTag = req.nextUrl.searchParams.get('tag');
  const tagsToPurge = !requestedTag || requestedTag === 'all' ? [...ALL_TAGS] : [requestedTag];

  for (const tag of tagsToPurge) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch {
      // Fallback
    }
  }

  revalidatePath('/', 'layout');
  revalidatePath('/collections/[slug]', 'page');
  revalidatePath('/products/[slug]', 'page');
  revalidatePath('/combos', 'page');
  revalidatePath('/combo/[slug]', 'page');
  revalidatePath('/page/[slug]', 'page');
  revalidatePath('/lp/[slug]', 'page');
  revalidatePath('/faq', 'page');

  return NextResponse.json({
    revalidated: true,
    tags: tagsToPurge,
    timestamp: Date.now(),
  });
}

export async function GET(req: NextRequest) {
  return handleRevalidate(req);
}

export async function POST(req: NextRequest) {
  return handleRevalidate(req);
}
