import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, Wrench } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toolCategories, tools } from '../data/tools';

const copy = {
  en: { title: 'Explore tools', intro: 'A focused collection of browser tools for applications, files, text, and everyday work.', search: 'Search tools', all: 'All tools', view: 'Browse category', empty: 'No working tools in this category yet. We’ll add tools here as they are ready.', planned: 'Video tools are in development. We will publish them when they can process files reliably in your browser.', local: 'Your files stay on your device', featured: 'Featured tools', categories: 'Categories', tools: 'tools' },
  hi: { title: 'टूल देखें', intro: 'आवेदन, फाइल, टेक्स्ट और रोज़मर्रा के काम के लिए ब्राउज़र टूल।', search: 'टूल खोजें', all: 'सभी टूल', view: 'श्रेणी देखें', empty: 'इस श्रेणी में अभी कोई तैयार टूल नहीं है। तैयार होने पर यहाँ जोड़ेंगे।', planned: 'वीडियो टूल पर काम चल रहा है। ब्राउज़र में भरोसेमंद तरीके से चलने पर उन्हें प्रकाशित करेंगे।', local: 'आपकी फाइलें इसी डिवाइस पर रहती हैं', featured: 'चुने हुए टूल', categories: 'श्रेणियाँ', tools: 'टूल' },
  mr: { title: 'टूल्स पाहा', intro: 'अर्ज, फाईल, मजकूर आणि रोजच्या कामांसाठी ब्राउझरमधील टूल्स.', search: 'टूल्स शोधा', all: 'सर्व टूल्स', view: 'विभाग पाहा', empty: 'या विभागात अजून तयार टूल नाही. तयार झाल्यावर येथे जोडू.', planned: 'व्हिडिओ टूल्सवर काम सुरू आहे. ब्राउझरमध्ये नीट चालल्यावर ती उपलब्ध होतील.', local: 'तुमच्या फाईल्स याच डिव्हाइसवर राहतात', featured: 'निवडक टूल्स', categories: 'विभाग', tools: 'टूल्स' },
};

function Card({ tool }) {
  const category = toolCategories.find((item) => item.id === tool.category);
  const Icon = category?.icon || Wrench;
  return <Link to={tool.path} className="tool-directory-card card h-100">
    <span className="tool-directory-icon"><Icon size={20} /></span>
    <span className="tool-directory-category">{category?.label}</span>
    <h3>{tool.title}</h3><p>{tool.description}</p>
    <span className="tool-directory-open">Open tool <ArrowRight size={15} /></span>
  </Link>;
}

export function ToolsHub({ lang = 'en' }) {
  const { category } = useParams();
  const [query, setQuery] = useState('');
  const text = copy[lang] || copy.en;
  const selected = toolCategories.find((item) => item.id === category);
  const shown = useMemo(() => tools.filter((tool) => (!category || tool.category === category) && `${tool.title} ${tool.description} ${tool.category}`.toLowerCase().includes(query.trim().toLowerCase())), [category, query]);
  return <main className="container tools-directory">
    <header className="tools-directory-head">
      <span className="eyebrow">FormReady · {text.categories}</span>
      <h1>{selected?.label || text.title}</h1><p>{selected?.description || text.intro}</p>
      <label className="tools-directory-search input-group"><span className="input-group-text"><Search size={17}/></span><input className="form-control" value={query} onChange={(event) => setQuery(event.target.value)} type="search" aria-label={text.search} placeholder={text.search}/></label>
      <span className="tools-local-note">{text.local}</span>
    </header>
    <nav className="tool-category-chips" aria-label={text.categories}><Link className={!category ? 'active' : ''} to="/tools">{text.all}</Link>{toolCategories.map((item) => <Link className={category === item.id ? 'active' : ''} key={item.id} to={`/tools/category/${item.id}`}>{item.label}</Link>)}</nav>
    {category === 'video' && <section className="tools-empty-state card"><h2>Video tools</h2><p>{text.planned}</p></section>}
    <section className="tools-directory-grid row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-3" aria-live="polite">
      {shown.map((tool) => <div className="col" key={tool.id}><Card tool={tool}/></div>)}
      {shown.length === 0 && category !== 'video' && <div className="col-12"><p className="tools-empty-state">{text.empty}</p></div>}
    </section>
  </main>;
}

export function ToolMegaMenu({ lang = 'en', open, setOpen, onOpenTour }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const text = copy[lang] || copy.en;
  const list = tools.filter((tool) => (category === 'all' || tool.category === category) && `${tool.title} ${tool.description} ${tool.category}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 9);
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
      <div className="tool-mega-layout"><nav className="tool-mega-categories" aria-label={text.categories}><button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>{text.all}</button>{toolCategories.map((item) => <button key={item.id} className={category === item.id ? 'active' : ''} onClick={() => setCategory(item.id)}>{item.label}</button>)}</nav>
        <div className="tool-mega-results"><div className="tool-mega-cards">{list.map((tool) => <Link to={tool.path} key={tool.id} className="tool-mega-card" onClick={() => setOpen(false)}><strong>{tool.title}</strong><span>{tool.description}</span></Link>)}{list.length === 0 && <p className="tools-empty-state">{text.empty}</p>}</div><Link className="tool-mega-view-all" to={category === 'all' ? '/tools' : `/tools/category/${category}`} onClick={() => setOpen(false)}>{category === 'all' ? text.all : `${text.view} ${toolCategories.find((item) => item.id === category)?.label}`} <ArrowRight size={15}/></Link></div>
      </div>
      <nav className="tool-mega-shortcuts" aria-label="Quick links"><span>{lang === 'mr' ? 'जलद दुवे' : lang === 'hi' ? 'त्वरित लिंक' : 'Quick links'}</span><Link to="/exam-pack" onClick={() => setOpen(false)}>Exam Pack</Link><Link to="/pricing" onClick={() => setOpen(false)}>{lang === 'mr' ? 'किंमत' : lang === 'hi' ? 'कीमत' : 'Pricing'}</Link><button type="button" onClick={() => { setOpen(false); onOpenTour?.(); }}>{lang === 'mr' ? 'वॉकथ्रू पुन्हा पाहा' : lang === 'hi' ? 'गाइड फिर से देखें' : 'Show walkthrough'}</button></nav>
    </section>
  </div>;
}
