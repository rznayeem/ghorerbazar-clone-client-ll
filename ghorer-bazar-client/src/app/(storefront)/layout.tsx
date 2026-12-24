import React from 'react';
import Script from 'next/script';
import StorefrontHeader from '@/components/storefront/StorefrontHeader';
import StorefrontFooter from '@/components/storefront/StorefrontFooter';
import PopupAdModal from '@/components/storefront/PopupAdModal';
import { getStorefrontHomeAction } from '@/actions/storefront';

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data } = await getStorefrontHomeAction();
  const logoUrl = data?.settings?.logos?.logoUrl || '/media/company_logo_qJaKf1768887846.png';
  const footer = data?.settings?.footer || {};
  const general = data?.settings?.general || {};
  const shipping = data?.settings?.shipping || {};
  const seo = data?.settings?.seo || {};
  const maintenance = data?.settings?.maintenance || {};

  // Live Storefront Maintenance Mode synced from Admin -> Settings -> Maintenance
  if (maintenance?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#f8faf9] flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center space-y-4">
          <img src={logoUrl} alt="Ghorer Bazar" className="h-12 w-auto mx-auto object-contain" />
          <h1 className="text-2xl font-extrabold text-[#041f1e]">
            {maintenance.headline || 'We will be back shortly!'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {maintenance.message || 'Our store is undergoing scheduled maintenance to serve you better.'}
          </p>
          {maintenance.endsAt && (
            <p className="text-xs font-bold text-[#f48721]">
              Expected return: {new Date(maintenance.endsAt).toLocaleString()}
            </p>
          )}
          <p className="text-xs text-slate-500 pt-2">
            Need urgent help? Call{' '}
            <a href={`tel:${general.phone || footer.phone || '+8809642922922'}`} className="font-bold text-[#041f1e] hover:text-[#f48721]">
              {general.phone || footer.phone || '+8809642922922'}
            </a>
          </p>
        </div>
      </div>
    );
  }

  const gaId = String(seo.gaId || '').trim();
  const fbPixelId = String(seo.fbPixelId || '').trim();
  const customCss = String(seo.customCss || '').trim();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {gaId && /^G-[A-Z0-9]+$/i.test(gaId) && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="gb-ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      )}
      {fbPixelId && /^\d{8,20}$/.test(fbPixelId) && (
        <Script id="gb-fb-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${fbPixelId}');fbq('track','PageView');`}
        </Script>
      )}
      {customCss && <style dangerouslySetInnerHTML={{ __html: customCss }} />}

      <StorefrontHeader
        logoUrl={logoUrl}
        catnav={data?.menus?.catnav}
        upsells={data?.cartUpsells || []}
        phone={general.phone || footer.phone || '+8809642922922'}
        whatsapp={general.whatsapp || footer.whatsapp || '8801321208940'}
        freeDeliveryThreshold={Number(shipping.freeThreshold || 2500)}
      />
      <main className="flex-1">{children}</main>
      <StorefrontFooter logoUrl={logoUrl} footer={footer} />
      <PopupAdModal popups={data?.popups || []} />
    </div>
  );
}
