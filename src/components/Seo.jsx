import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { presets } from '../data/presets';
import { toolById, toolCategories } from '../data/tools';

const fixed = {
  '/': ['FormReady — application photo and document tools', 'Prepare application photos and documents locally in your browser with FormReady.'],
  '/exam-pack': ['Exam Pack | FormReady', 'Prepare exam application files together and check each file before downloading.'],
  '/pricing': ['Pricing | FormReady', 'Compare FormReady free tools and paid access plans.'],
  '/account': ['Your FormReady account | FormReady', 'Manage your FormReady profile, access, and payment history.'],
  '/admin': ['Owner dashboard | FormReady', 'Manage FormReady accounts and access.'],
  '/about': ['About FormReady', 'Learn how FormReady helps prepare application files in your browser.'],
  '/contact': ['Contact FormReady', 'Contact FormReady about product, payment, or technical support.'],
  '/privacy-policy': ['Privacy Policy | FormReady', 'Learn how FormReady processes files, accounts, payments, and analytics.'],
  '/terms': ['Terms of Use | FormReady', 'Read the terms for using FormReady tools and access plans.'],
  '/disclaimer': ['Disclaimer | FormReady', 'Check important limits and official-notice guidance for FormReady.'],
  '/tool/custom': ['Custom image resizer | FormReady', 'Crop and resize an image to custom pixel dimensions and a target file-size range.'],
  '/tool/pdf': ['PDF tools | FormReady', 'Compress PDFs, merge PDF files, or create a PDF from images in your browser.'],
  '/tools': ['Browser tools for documents, images, audio and text | FormReady', 'Browse FormReady tools for application photos, PDFs, audio, text, and developer tasks.'],
};

export default function Seo({ lang = 'en' }) {
  const { pathname } = useLocation();
  const id = pathname.split('/').filter(Boolean).at(-1);
  const preset = presets.find((item) => item.id === id);
  const category = pathname.startsWith('/tools/category/') ? toolCategories.find((item) => item.id === id) : null;
  const tool = pathname.startsWith('/tools/') ? toolById[id] : null;
  const base = fixed[pathname];
  const title = preset ? `${preset.name} photo and signature size tool | FormReady`
    : tool ? `${tool.title} — free browser tool | FormReady`
      : category ? `${category.label} tools | FormReady`
        : base?.[0] || 'FormReady tools';
  const description = preset ? `Prepare ${preset.name} application images in your browser. Check the latest official notice for exact requirements.`
    : tool ? `${tool.description} Process your content in your browser with FormReady.`
      : category ? category.description
        : base?.[1] || 'Prepare files and use practical browser utilities with FormReady.';

  useEffect(() => {
    document.title = title;
    let descriptionMeta = document.querySelector('meta[name="description"]');
    if (!descriptionMeta) { descriptionMeta = document.createElement('meta'); descriptionMeta.name = 'description'; document.head.append(descriptionMeta); }
    descriptionMeta.content = description;
    for (const [property, content] of [['og:title', title], ['og:description', description]]) {
      let element = document.querySelector(`meta[property="${property}"]`);
      if (!element) { element = document.createElement('meta'); element.setAttribute('property', property); document.head.append(element); }
      element.content = content;
    }
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.append(robots); }
    robots.content = pathname === '/admin' ? 'noindex,nofollow' : 'index,follow';
    document.documentElement.lang = lang;
  }, [pathname, title, description, lang]);
  return null;
}
