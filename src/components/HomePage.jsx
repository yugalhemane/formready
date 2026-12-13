import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, FileImage, FileText, Package, Search, ShieldCheck } from 'lucide-react';
import { presets } from '../data/presets';
import AdSlot from './AdSlot';
import '../home.css';

export default function HomePage({ t }) {
  const [query, setQuery] = useState('');
  const visiblePresets = presets.filter(p => `${p.name} ${t[`preset_${p.id}`] || ''} ${p.slots.map(slot => slot.label).join(' ')}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <main className="home-page container">
    <AdSlot slot="home-top" label={t.ad} />

    <section className="hero home-hero row g-4">
      <div className="hero-copy col-lg-8">
        <span className="eyebrow"><ShieldCheck size={16} />{t.neverLeaves}</span>
        <h1>{t.homeHeroTitle}</h1>
        <p>{t.homeIntro}</p>
        <div className="hero-actions">
          <a className="primary btn btn-warning" href="#exam-list">{t.homeStart}</a>
          <Link className="secondary btn btn-outline-secondary" to="/exam-pack"><Package size={16} />{t.homePackCta}</Link>
        </div>
        <div className="hero-proof"><span><Check size={15} />{t.homeProofLocal}</span><span><Check size={15} />{t.homeProofPresets}</span></div>
      </div>
      <aside className="hero-example col-lg-4" aria-label={t.homeExampleTitle}>
        <span className="example-label">{t.homeExampleTitle}</span>
        <div className="example-photo"><FileImage size={30} /></div>
        <strong>{t.homeExampleName}</strong>
        <span className="example-spec">200 × 230 px <i /> 20–50 KB</span>
        <div className="example-pass"><Check size={15} />{t.homeExamplePass}</div>
      </aside>
    </section>

    <section className="home-method card" aria-labelledby="home-method-title">
      <div className="home-method-heading"><span className="eyebrow">{t.homeMethodEyebrow}</span><h2 id="home-method-title">{t.homeMethodTitle}</h2><p>{t.homeMethodIntro}</p></div>
      <div className="row row-cols-1 row-cols-md-3 g-3">
        {[['01',t.homeMethodStep1Title,t.homeMethodStep1Body],['02',t.homeMethodStep2Title,t.homeMethodStep2Body],['03',t.homeMethodStep3Title,t.homeMethodStep3Body]].map(([number,title,body])=><div className="col" key={number}><div className="home-method-step"><span>{number}</span><h3>{title}</h3><p>{body}</p></div></div>)}
      </div>
      <p className="home-method-note"><ShieldCheck size={17}/>{t.homeMethodLimit}</p>
    </section>

    <div className="home-columns row g-4">
      <div className="home-main col-lg-9">
        <div id="exam-list" className="section-head home-section-head">
          <div><span className="eyebrow">{t.homeToolsEyebrow}</span><h2>{t.chooseExam}</h2><p>{t.notice}</p></div>
          <div className="d-flex flex-wrap gap-3"><Link className="text-link" to="/tools">{t.tools}<ArrowRight size={15} /></Link><Link className="text-link" to="/tool/custom">{t.custom}<ArrowRight size={15} /></Link></div>
        </div>
        <label className="exam-search input-group" htmlFor="exam-search-input"><span className="input-group-text"><Search size={17}/></span><input id="exam-search-input" name="examSearch" className="form-control" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={t.searchExam} autoComplete="off"/><span className="visually-hidden">{t.searchExam}</span></label>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
          {visiblePresets.map(p => <div className="col" key={p.id}><Link className="tool-card d-block h-100" to={'/tool/' + p.id}>
            <span className="iconbox"><FileImage /></span><span className="card-arrow"><ArrowRight /></span>
            <h3>{t[`preset_${p.id}`] || p.name}</h3>
            <p>{p.slots.length} {p.slots.length === 1 ? t.documentTypeOne : t.documentTypes}</p>
          </Link></div>)}
          {visiblePresets.length===0&&<div className="col-12"><p className="exam-search-empty" role="status">{t.noExamMatches}</p></div>}
          <div className="col"><Link className="tool-card d-block h-100" to="/tool/pdf"><span className="iconbox"><FileText /></span><span className="card-arrow"><ArrowRight /></span><h3>{t.pdfTools}</h3><p>{t.pdfDesc}</p></Link></div>
        </div>

        <section className="value-section">
          <div className="value-heading"><span className="eyebrow">{t.homeValueEyebrow}</span><h2>{t.homeValueTitle}</h2><p>{t.homeValueIntro}</p></div>
          <div className="features">
            <div><ShieldCheck /><h3>{t.privateTitle}</h3><p>{t.privateBody}</p></div>
            <div><FileImage /><h3>{t.exactTitle}</h3><p>{t.exactBody}</p></div>
            <div><Package /><h3>{t.packTitle}</h3><p>{t.packBody}</p></div>
          </div>
        </section>
        <AdSlot slot="tool-below" label={t.ad} />
      </div>
      <aside className="home-sidebar col-lg-3"><AdSlot slot="sidebar-desktop" label={t.ad} /></aside>
    </div>
  </main>;
}
