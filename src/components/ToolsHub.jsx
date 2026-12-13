import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, Wrench } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toolCategories, tools } from '../data/tools';

const copy = {
  en: { title: 'Explore tools', intro: 'A focused collection of browser tools for applications, files, text, and everyday work.', search: 'Search tools', all: 'All tools', view: 'Browse category', empty: 'No tools match this search.', open: 'Open tool', local: 'Your files stay on your device', featured: 'Featured tools', categories: 'Categories', tools: 'tools' },
  hi: { title: 'टूल देखें', intro: 'आवेदन, फाइल, टेक्स्ट और रोज़मर्रा के काम के लिए ब्राउज़र टूल।', search: 'टूल खोजें', all: 'सभी टूल', view: 'श्रेणी देखें', empty: 'इस खोज से कोई टूल नहीं मिला।', open: 'टूल खोलें', local: 'आपकी फाइलें इसी डिवाइस पर रहती हैं', featured: 'चुने हुए टूल', categories: 'श्रेणियाँ', tools: 'टूल' },
  mr: { title: 'टूल्स पाहा', intro: 'अर्ज, फाईल, मजकूर आणि रोजच्या कामांसाठी ब्राउझरमधील टूल्स.', search: 'टूल्स शोधा', all: 'सर्व टूल्स', view: 'विभाग पाहा', empty: 'या शोधासाठी टूल सापडले नाही.', open: 'टूल उघडा', local: 'तुमच्या फाईल्स याच डिव्हाइसवर राहतात', featured: 'निवडक टूल्स', categories: 'विभाग', tools: 'टूल्स' },
};

const translated = {
  hi: {
    'pdf-workbench':['PDF टूल्स','PDF छोटा करें, जोड़ें या तस्वीरों से PDF बनाएँ।'], 'application-image':['फोटो और हस्ताक्षर का आकार बदलें','फोटो काटें, आकार बदलें और पिक्सेल व KB जाँचें।'], 'image-studio':['इमेज स्टूडियो','इमेज का आकार या फॉर्मेट बदलें, कंप्रेस करें या वॉटरमार्क लगाएँ।'], 'audio-editor':['ऑडियो एडिटर','ऑडियो सुनें, ट्रिम करें, बाँटें, जोड़ें और WAV डाउनलोड करें।'], 'video-trimmer':['वीडियो ट्रिमर','शुरुआत और अंत चुनकर WebM क्लिप बनाएँ।'], 'word-counter':['शब्द गिनें','शब्द, अक्षर, पैराग्राफ और पंक्तियाँ गिनें।'], 'case-converter':['अक्षर शैली बदलें','अपरकेस, लोअरकेस, शीर्षक या वाक्य शैली चुनें।'], 'duplicate-lines':['दोहराई पंक्तियाँ हटाएँ','मूल क्रम रखते हुए डुप्लिकेट पंक्तियाँ हटाएँ।'], 'text-compare':['टेक्स्ट की तुलना','दो टेक्स्ट में अलग पंक्तियाँ देखें।'], 'url-encoder':['URL कोड करें या खोलें','URL के हिस्सों को इसी डिवाइस पर कोड या डिकोड करें।'], 'json-formatter':['JSON फॉर्मेटर','JSON जाँचें और व्यवस्थित रूप में देखें।'], 'base64':['Base64 कोडर और डिकोडर','UTF-8 टेक्स्ट को इसी डिवाइस पर कोड या डिकोड करें।'], 'uuid-generator':['UUID बनाएँ','ब्राउज़र के सुरक्षित क्रिप्टोग्राफिक API से UUID बनाएँ।'], 'timestamp':['टाइमस्टैम्प कन्वर्टर','तारीख और Unix समय को बदलें।'], 'regex-tester':['Regex टेस्टर','JavaScript नियमित अभिव्यक्ति को नमूना टेक्स्ट पर जाँचें।'], 'hash-generator':['SHA-256 हैश','Web Crypto से SHA-256 हैश बनाएँ।'], 'password-generator':['पासवर्ड बनाएँ','सुरक्षित रैंडम पासवर्ड बनाएँ।'], 'lorem-ipsum':['Lorem Ipsum बनाएँ','डिजाइन और ड्राफ्ट के लिए नमूना टेक्स्ट बनाएँ।']
  },
  mr: {
    'pdf-workbench':['PDF साधने','PDF लहान करा, जोडा किंवा फोटोंचा PDF तयार करा.'], 'application-image':['फोटो व स्वाक्षरीचा आकार','फोटो क्रॉप करा, आकार बदला आणि पिक्सेल व KB तपासा.'], 'image-studio':['इमेज स्टुडिओ','इमेजचा आकार किंवा फॉरमॅट बदला, कॉम्प्रेस करा किंवा वॉटरमार्क जोडा.'], 'audio-editor':['ऑडिओ एडिटर','ऑडिओ ऐका, ट्रिम करा, विभागा, जोडा आणि WAV डाउनलोड करा.'], 'video-trimmer':['व्हिडिओ ट्रिमर','सुरुवात आणि शेवट निवडून WebM क्लिप तयार करा.'], 'word-counter':['शब्द मोजा','शब्द, अक्षरे, परिच्छेद आणि ओळी मोजा.'], 'case-converter':['अक्षरांची शैली बदला','मोठी, लहान, शीर्षक किंवा वाक्य शैली निवडा.'], 'duplicate-lines':['डुप्लिकेट ओळी काढा','मूळ क्रम राखून पुन्हा आलेल्या ओळी काढा.'], 'text-compare':['मजकूराची तुलना','दोन मजकुरातील वेगळ्या ओळी पाहा.'], 'url-encoder':['URL कोड किंवा डिकोड करा','URL मधील मजकूर याच डिव्हाइसवर कोड किंवा डिकोड करा.'], 'json-formatter':['JSON फॉरमॅटर','JSON तपासा आणि नीट स्वरूपात पाहा.'], 'base64':['Base64 कोडर व डिकोडर','UTF-8 मजकूर याच डिव्हाइसवर कोड किंवा डिकोड करा.'], 'uuid-generator':['UUID तयार करा','ब्राउझरच्या सुरक्षित क्रिप्टोग्राफिक API ने UUID तयार करा.'], 'timestamp':['टाइमस्टॅम्प रूपांतरक','तारीख आणि Unix वेळ यांचे रूपांतर करा.'], 'regex-tester':['Regex तपासणी','JavaScript रेग्युलर एक्सप्रेशन नमुना मजकुरावर तपासा.'], 'hash-generator':['SHA-256 हॅश','Web Crypto वापरून SHA-256 हॅश तयार करा.'], 'password-generator':['पासवर्ड तयार करा','सुरक्षित यादृच्छिक पासवर्ड तयार करा.'], 'lorem-ipsum':['Lorem Ipsum तयार करा','डिझाइन आणि मसुद्यासाठी नमुना मजकूर तयार करा.']
  }
};

const categoryNames = { hi: { pdf:'PDF', image:'तस्वीरें', audio:'ऑडियो', text:'टेक्स्ट और काम', developer:'डेवलपर', video:'वीडियो' }, mr: { pdf:'PDF', image:'इमेज', audio:'ऑडिओ', text:'मजकूर व काम', developer:'डेव्हलपर', video:'व्हिडिओ' } };
const categoryDescriptions = { hi: { pdf:'PDF छोटा करें, जोड़ें, अलग करें या तस्वीरों से PDF बनाएँ।', image:'तस्वीरों का आकार, फॉर्मेट और फाइल साइज़ बदलें।', audio:'ऑडियो ट्रिम करें, बाँटें, जोड़ें और WAV डाउनलोड करें।', text:'टेक्स्ट गिनें, साफ करें और बदलें।', developer:'ब्राउज़र में चलने वाले डेटा और कोड टूल।', video:'वीडियो क्लिप को ट्रिम करके WebM में सेव करें।' }, mr: { pdf:'PDF लहान करा, जोडा, पाने वेगळी करा किंवा फोटोंचा PDF बनवा.', image:'फोटोचा आकार, फॉरमॅट आणि फाईलचा आकार बदला.', audio:'ऑडिओ ट्रिम करा, विभागा, जोडा आणि WAV डाउनलोड करा.', text:'मजकूर मोजा, स्वच्छ करा आणि बदला.', developer:'ब्राउझरमध्ये चालणारी डेटा व कोडची साधने.', video:'व्हिडिओ क्लिप ट्रिम करून WebM मध्ये जतन करा.' } };
function localTool(tool, lang) { const pair = translated[lang]?.[tool.id]; return pair ? { ...tool, title: pair[0], description: pair[1] } : tool; }
function categoryLabel(item, lang) { return categoryNames[lang]?.[item.id] || item.label; }

function Card({ tool, lang, openLabel }) {
  const category = toolCategories.find((item) => item.id === tool.category);
  const Icon = category?.icon || Wrench;
  return <Link to={tool.path} className="tool-directory-card card h-100">
    <span className="tool-directory-icon"><Icon size={20} /></span>
    <span className="tool-directory-category">{categoryLabel(category, lang)}</span>
    <h3>{tool.title}</h3><p>{tool.description}</p>
    <span className="tool-directory-open">{openLabel} <ArrowRight size={15} /></span>
  </Link>;
}

export function ToolsHub({ lang = 'en' }) {
  const { category } = useParams();
  const [query, setQuery] = useState('');
  const text = copy[lang] || copy.en;
  const selected = toolCategories.find((item) => item.id === category);
  const shown = useMemo(() => tools.filter((tool) => (!category || tool.category === category) && `${tool.title} ${tool.description} ${localTool(tool, lang).title} ${localTool(tool, lang).description} ${tool.category}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b) => Number(!!b.featured)-Number(!!a.featured)).map(tool => localTool(tool, lang)), [category, query, lang]);
  return <main className="container tools-directory">
    <header className="tools-directory-head">
      <span className="eyebrow">FormReady · {text.categories}</span>
      <h1>{selected ? categoryLabel(selected, lang) : text.title}</h1><p>{categoryDescriptions[lang]?.[selected?.id] || selected?.description || text.intro}</p>
      <label className="tools-directory-search input-group"><span className="input-group-text"><Search size={17}/></span><input className="form-control" value={query} onChange={(event) => setQuery(event.target.value)} type="search" aria-label={text.search} placeholder={text.search}/></label>
      <span className="tools-local-note">{text.local}</span>
    </header>
    <nav className="tool-category-chips" aria-label={text.categories}><Link className={!category ? 'active' : ''} to="/tools">{text.all}</Link>{toolCategories.map((item) => <Link className={category === item.id ? 'active' : ''} key={item.id} to={`/tools/category/${item.id}`}>{categoryLabel(item, lang)}</Link>)}</nav>
    <section className="tools-directory-grid row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-3" aria-live="polite">
      {shown.map((tool) => <div className="col" key={tool.id}><Card tool={tool} lang={lang} openLabel={text.open}/></div>)}
      {shown.length === 0 && <div className="col-12"><p className="tools-empty-state">{text.empty}</p></div>}
    </section>
  </main>;
}

export function ToolMegaMenu({ lang = 'en', open, setOpen, onOpenTour }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const text = copy[lang] || copy.en;
  const list = tools.filter((tool) => (category === 'all' || tool.category === category) && `${tool.title} ${tool.description} ${localTool(tool, lang).title} ${localTool(tool, lang).description} ${tool.category}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b) => Number(!!b.featured)-Number(!!a.featured)).slice(0, 9).map(tool => localTool(tool, lang));
  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open, setOpen]);
  return <div className="tool-mega-wrap" onMouseEnter={() => window.matchMedia('(hover: hover) and (min-width: 992px)').matches && setOpen(true)}>
    <button className="nav-link tool-mega-trigger" type="button" aria-expanded={open} aria-controls="tools-mega-panel" onClick={() => setOpen(!open)}>{lang === 'mr' ? 'सर्व टूल्स' : lang === 'hi' ? 'सभी टूल' : 'All tools'} <span aria-hidden="true">⌄</span></button>
    {open && <div className="tool-mega-backdrop" onClick={() => setOpen(false)} aria-hidden="true"/>}
    <section id="tools-mega-panel" className={`tool-mega-panel${open ? ' is-open' : ''}`} aria-label="Explore tools" aria-hidden={!open}>
      <header className="tool-mega-head"><div><span className="eyebrow">FormReady</span><h2>{text.title}</h2><p>{text.intro}</p></div><label className="input-group tool-mega-search"><span className="input-group-text"><Search size={16}/></span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text.search} aria-label={text.search}/></label></header>
      <div className="tool-mega-layout"><nav className="tool-mega-categories" aria-label={text.categories}><button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>{text.all}</button>{toolCategories.map((item) => <button key={item.id} className={category === item.id ? 'active' : ''} onClick={() => setCategory(item.id)}>{categoryLabel(item, lang)}</button>)}</nav>
        <div className="tool-mega-results"><div className="tool-mega-cards">{list.map((tool) => { const Icon = toolCategories.find((item) => item.id === tool.category)?.icon || Wrench; return <Link to={tool.path} key={tool.id} className="tool-mega-card" onClick={() => setOpen(false)}><span className="tool-mega-icon"><Icon size={16}/></span><strong>{tool.title}</strong><span>{tool.description}</span></Link>; })}{list.length === 0 && <p className="tools-empty-state">{text.empty}</p>}</div><Link className="tool-mega-view-all" to={category === 'all' ? '/tools' : `/tools/category/${category}`} onClick={() => setOpen(false)}>{category === 'all' ? text.all : `${text.view} ${categoryLabel(toolCategories.find((item) => item.id === category), lang)}`} <ArrowRight size={15}/></Link></div>
      </div>
      <nav className="tool-mega-shortcuts" aria-label="Quick links"><span>{lang === 'mr' ? 'जलद दुवे' : lang === 'hi' ? 'त्वरित लिंक' : 'Quick links'}</span><Link to="/exam-pack" onClick={() => setOpen(false)}>Exam Pack</Link><Link to="/pricing" onClick={() => setOpen(false)}>{lang === 'mr' ? 'किंमत' : lang === 'hi' ? 'कीमत' : 'Pricing'}</Link><button type="button" onClick={() => { setOpen(false); onOpenTour?.(); }}>{lang === 'mr' ? 'वॉकथ्रू पुन्हा पाहा' : lang === 'hi' ? 'गाइड फिर से देखें' : 'Show walkthrough'}</button></nav>
    </section>
  </div>;
}
