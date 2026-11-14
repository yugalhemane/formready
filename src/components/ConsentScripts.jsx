import { useEffect } from 'react';
import { flushAnalyticsQueue } from '../lib/analytics';

export default function ConsentScripts({ accepted }) {
  useEffect(() => {
    if (!accepted) return;
    const ga = import.meta.env.VITE_GA_ID;
    if (!ga || document.querySelector('[data-fr-ga]')) return;
    const script = document.createElement('script');
    script.async = true;
    script.dataset.frGa = 'true';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`;
    window.__frGtagReady = false;
    window.__frAnalyticsQueue = [];
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga);
    script.addEventListener('load', flushAnalyticsQueue);
    document.head.append(script);
  }, [accepted]);

  return null;
}
