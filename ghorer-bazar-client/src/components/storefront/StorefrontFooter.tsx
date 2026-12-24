import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, Phone, Shield, Smartphone } from 'lucide-react';

interface StorefrontFooterProps {
  logoUrl?: string;
  footer?: Record<string, any>;
}

export default function StorefrontFooter({
  logoUrl = '/media/company_logo_qJaKf1768887846.png',
  footer = {},
}: StorefrontFooterProps) {
  const description =
    footer.footerText ||
    'Ghorer Bazar is an e-commerce platform dedicated to providing safe and reliable food to every home.';
  const address = footer.address || 'Rampura, Dhaka, Bangladesh';
  const phone = footer.phone || '+8809642922922';
  const email = footer.email || 'contact@ghorerbazar.com';
  const copyright = footer.copyright || 'Copyright © 2026 GhorerBazar';
  const facebook = footer.facebook || 'https://www.facebook.com/Ghorerbazarbd.comm';
  const instagram = footer.instagram || 'https://www.instagram.com/ghorerbazar.com.bd';
  const twitter = footer.twitter || 'https://x.com';
  const googlePlay =
    footer.googlePlay || 'https://play.google.com/store/apps/details?id=com.ghorerbazar.official';
  const appStore = footer.appStore || 'https://apps.apple.com/app/ghorer-bazar/id6764511612';

  return (
    <footer className="bg-[#f8faf9] border-t border-slate-200 text-[#222831] mt-auto pb-16 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Column 1: Brand & Contact (Exact ghorerbazar.com footer-style-3) */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-block">
              <img src={logoUrl} alt="Ghorer Bazar" className="h-11 w-auto object-contain" />
            </Link>
            <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#f48721] mt-0.5 shrink-0" />
                <span>{address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#f48721] shrink-0" />
                <a href={`tel:${phone}`} className="hover:text-[#f48721] font-medium">
                  {phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#f48721] shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-[#f48721]">
                  {email}
                </a>
              </li>
            </ul>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-[#1877f2] hover:text-white hover:border-[#1877f2] flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href={twitter}
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-black hover:text-white hover:border-black flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href={instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-pink-600 hover:text-white hover:border-pink-600 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
            </div>

            {/* Download App on Mobile */}
            <div className="pt-2">
              <p className="text-xs font-bold text-slate-700 mb-2">Download App on Mobile :</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={googlePlay}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-[#041f1e] hover:bg-[#f48721] text-white px-3 py-1.5 rounded-md text-xs font-semibold transition-colors"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Google Play</span>
                </a>
                <a
                  href={appStore}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-[#041f1e] hover:bg-[#f48721] text-white px-3 py-1.5 rounded-md text-xs font-semibold transition-colors"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>App Store</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Information */}
          <div className="lg:col-span-2">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#041f1e] mb-4">
              Information
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link href="/page/about-us" className="hover:text-[#f48721]">About us</Link></li>
              <li><Link href="/page/contact-us" className="hover:text-[#f48721]">Contact us</Link></li>
              <li><Link href="/page/company-information" className="hover:text-[#f48721]">Company Information</Link></li>
              <li><Link href="/page/ghorer-bazar-stories" className="hover:text-[#f48721]">Ghorer Bazar Stories</Link></li>
              <li><Link href="/page/terms-conditions-2" className="hover:text-[#f48721]">Terms &amp; Conditions</Link></li>
              <li><Link href="/page/privacy-policy" className="hover:text-[#f48721]">Privacy Policy</Link></li>
              <li><Link href="/page/careers" className="hover:text-[#f48721]">Careers</Link></li>
            </ul>
          </div>

          {/* Column 3: Shop By */}
          <div className="lg:col-span-2">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#041f1e] mb-4">
              Shop By
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link href="/collections/oil-ghee" className="hover:text-[#f48721]">Oil &amp; Ghee</Link></li>
              <li><Link href="/collections/honey-2" className="hover:text-[#f48721]">Honey</Link></li>
              <li><Link href="/collections/dates" className="hover:text-[#f48721]">Dates</Link></li>
              <li><Link href="/collections/spices" className="hover:text-[#f48721]">Spices</Link></li>
              <li><Link href="/collections/nuts-seeds" className="hover:text-[#f48721]">Nuts &amp; Seeds</Link></li>
              <li><Link href="/collections/beverage" className="hover:text-[#f48721]">Beverage</Link></li>
              <li><Link href="/collections/functional-food" className="hover:text-[#f48721]">Functional Foods</Link></li>
            </ul>
          </div>

          {/* Column 4: Support */}
          <div className="lg:col-span-2">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#041f1e] mb-4">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link href="/page/support-center" className="hover:text-[#f48721]">Support Center</Link></li>
              <li><Link href="/page/how-to-order" className="hover:text-[#f48721]">How to Order</Link></li>
              <li><Link href="/track/order" className="hover:text-[#f48721]">Order Tracking</Link></li>
              <li><Link href="/page/payment" className="hover:text-[#f48721]">Payment</Link></li>
              <li><Link href="/page/shipping" className="hover:text-[#f48721]">Shipping</Link></li>
              <li><Link href="/faq" className="hover:text-[#f48721]">FAQ</Link></li>
            </ul>
          </div>

          {/* Column 5: Consumer Policy */}
          <div className="lg:col-span-2">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#041f1e] mb-4">
              Consumer Policy
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link href="/page/happy-return" className="hover:text-[#f48721]">Happy Return</Link></li>
              <li><Link href="/page/refund-policy" className="hover:text-[#f48721]">Refund Policy</Link></li>
              <li><Link href="/page/exchange" className="hover:text-[#f48721]">Exchange</Link></li>
              <li><Link href="/page/cancellation" className="hover:text-[#f48721]">Cancellation</Link></li>
              <li><Link href="/page/pre-order" className="hover:text-[#f48721]">Pre-Order</Link></li>
              <li><Link href="/page/extra-discount" className="hover:text-[#f48721]">Extra Discount</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="bg-[#041f1e] text-slate-200">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>{copyright}</p>
          <div className="flex items-center gap-4">
            <span className="text-slate-400">COD · bKash · Nagad · SSLCommerz</span>
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1 text-[#f48721] hover:underline font-semibold"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
