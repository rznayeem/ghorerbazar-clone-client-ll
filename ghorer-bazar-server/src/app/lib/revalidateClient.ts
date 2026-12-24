import config from '../config/index.js';

/**
 * Triggers Next.js on-demand ISR cache revalidation whenever admin mutates
 * catalog, CMS, settings, homepage sections, or menus.
 * Non-blocking: silently logs if client server is offline.
 */
export async function triggerClientRevalidation(tag = 'all'): Promise<boolean> {
  if (!config.revalidation_url) return false;
  try {
    const url = new URL(config.revalidation_url);
    url.searchParams.set('tag', tag);
    if (config.revalidation_secret) {
      url.searchParams.set('secret', config.revalidation_secret);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url.toString(), {
      method: 'POST',
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}
