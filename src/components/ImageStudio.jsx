import { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

const text = {
  en: { title: 'Image studio', intro: 'Resize, convert, compress, or watermark an image. Processing stays in this browser.', choose: 'Choose image', width: 'Width (px)', height: 'Height (px)', format: 'Output format', quality: 'JPEG / WebP quality', watermark: 'Watermark text (optional)', run: 'Create image', download: 'Download image', reset: 'Choose another image', ready: 'Image ready', error: 'This image could not be opened. Try a JPEG, PNG, or WebP file.' },
  hi: { title: 'इमेज स्टूडियो', intro: 'इमेज का आकार बदलें, फॉर्मेट बदलें, कंप्रेस करें या वॉटरमार्क जोड़ें। प्रक्रिया इसी ब्राउज़र में होती है।', choose: 'इमेज चुनें', width: 'चौड़ाई (px)', height: 'ऊँचाई (px)', format: 'आउटपुट फॉर्मेट', quality: 'JPEG / WebP गुणवत्ता', watermark: 'वॉटरमार्क टेक्स्ट (वैकल्पिक)', run: 'इमेज बनाएँ', download: 'इमेज डाउनलोड करें', reset: 'दूसरी इमेज चुनें', ready: 'इमेज तैयार है', error: 'इमेज नहीं खुली। JPEG, PNG या WebP फाइल आज़माएँ।' },
  mr: { title: 'इमेज स्टुडिओ', intro: 'इमेजचा आकार बदला, फॉरमॅट बदला, कॉम्प्रेस करा किंवा वॉटरमार्क जोडा. प्रक्रिया याच ब्राउझरमध्ये होते.', choose: 'इमेज निवडा', width: 'रुंदी (px)', height: 'उंची (px)', format: 'आउटपुट फॉरमॅट', quality: 'JPEG / WebP गुणवत्ता', watermark: 'वॉटरमार्क मजकूर (ऐच्छिक)', run: 'इमेज तयार करा', download: 'इमेज डाउनलोड करा', reset: 'दुसरी इमेज निवडा', ready: 'इमेज तयार आहे', error: 'इमेज उघडता आली नाही. JPEG, PNG किंवा WebP फाईल वापरून पाहा.' },
};

export default function ImageStudio({ lang = 'en' }) {
  const t = text[lang] || text.en;
  const [file, setFile] = useState(null), [preview, setPreview] = useState(''), [width, setWidth] = useState(''), [height, setHeight] = useState(''), [format, setFormat] = useState('image/jpeg'), [quality, setQuality] = useState(0.86), [watermark, setWatermark] = useState(''), [output, setOutput] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const picker = useRef(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); if (output?.url) URL.revokeObjectURL(output.url); }, [preview, output]);
  function select(next) { const image = next?.[0]; if (!image) return; if (!image.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(image.name)) { setError(t.error); return; } setFile(image); setPreview(URL.createObjectURL(image)); setWidth(''); setHeight(''); setOutput(null); setError(''); }
  async function create() {
    if (!file) return; setBusy(true); setError('');
    try {
      let bitmap;
      if (/\.hei[cf]$/i.test(file.name)) { const convert = (await import('heic2any')).default; let converted = await convert({ blob: file, toType: 'image/jpeg', quality: 0.92 }); if (Array.isArray(converted)) converted = converted[0]; bitmap = await createImageBitmap(converted); }
      else bitmap = await createImageBitmap(file);
      let w = Math.max(1, Math.min(12000, Math.round(Number(width) || bitmap.width))), h = Math.max(1, Math.min(12000, Math.round(Number(height) || bitmap.height)));
      if (width && !height) h = Math.max(1, Math.round(w * bitmap.height / bitmap.width));
      if (height && !width) w = Math.max(1, Math.round(h * bitmap.width / bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const ctx = canvas.getContext('2d', { alpha: format !== 'image/jpeg' });
      if (format === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(bitmap, 0, 0, w, h); bitmap.close?.();
      if (watermark.trim()) { const size = Math.max(16, Math.round(w / 28)); ctx.font = `600 ${size}px system-ui`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.lineWidth = Math.max(2, size / 8); ctx.strokeStyle = '#0009'; ctx.fillStyle = '#fff'; const label = watermark.trim().slice(0, 80); ctx.strokeText(label, w - size, h - size); ctx.fillText(label, w - size, h - size); }
      const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('encode failed')), format, quality)); const url = URL.createObjectURL(blob); setOutput({ blob, url, width: w, height: h, name: `${file.name.replace(/\.[^.]+$/, '')}.${format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'}` }); canvas.width = 0; canvas.height = 0;
    } catch { setError(t.error); } finally { setBusy(false); }
  }
  return <main className="container media-tool-page">
    <p className="crumb"><Link to="/tools">Tools</Link> / Images</p>
    <header className="media-tool-heading"><span className="tool-directory-icon"><ImageIcon size={21}/></span><span className="eyebrow">Browser image workspace</span><h1>{t.title}</h1><p>{t.intro}</p></header>
    <div className="media-tool-layout"><section className="card media-tool-controls">
      {!file ? <button className="audio-drop" type="button" onClick={() => picker.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); select(e.dataTransfer.files); }}><Upload size={28}/><strong>{t.choose}</strong><span>JPG · PNG · WebP · HEIC</span></button> : <><div className="media-preview"><img src={preview} alt="Selected image preview"/></div><div className="media-dimensions"><span>{file.name}</span><small>{(file.size / 1024).toFixed(1)} KB · {output ? `${output.width} × ${output.height} px` : 'Original preview'}</small></div>
      <div className="form-grid"><label>{t.width}<input className="form-control" type="number" min="1" max="12000" value={width || ''} placeholder="Original" onChange={(e) => setWidth(e.target.value)}/></label><label>{t.height}<input className="form-control" type="number" min="1" max="12000" value={height || ''} placeholder="Original" onChange={(e) => setHeight(e.target.value)}/></label></div>
      <label>{t.format}<select className="form-select" value={format} onChange={(e) => setFormat(e.target.value)}><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
      {format !== 'image/png' && <label>{t.quality}<input className="form-range" type="range" min="0.2" max="1" step="0.01" value={quality} onChange={(e) => setQuality(+e.target.value)}/><small>{Math.round(quality * 100)}%</small></label>}
      <label>{t.watermark}<input className="form-control" maxLength="80" value={watermark} onChange={(e) => setWatermark(e.target.value)}/></label>
      <div className="media-tool-actions"><button className="primary btn btn-warning" type="button" onClick={create} disabled={busy}>{busy ? 'Processing…' : t.run}</button><button className="btn btn-outline-secondary" type="button" onClick={() => { setFile(null); setOutput(null); setError(''); }}>{t.reset}</button></div>
      {output && <div className="media-export-result"><strong>{t.ready} · {(output.blob.size / 1024).toFixed(1)} KB</strong><a className="primary btn btn-warning" href={output.url} download={output.name}><Download size={16}/>{t.download}</a></div>}
      </>}
      <input ref={picker} className="visually-hidden" type="file" accept="image/*,.heic,.heif" onChange={(e) => { select(e.target.files); e.target.value = ''; }}/>
      {error && <p className="error" role="alert">{error}</p>}
    </section><aside className="card media-tool-info"><h2>Prepare an image</h2><p>Set either dimension to keep the original for the other. JPEG and WebP quality controls trade file size for detail. Saving a new image also removes source metadata.</p><p>Watermark is drawn on the exported image. Keep an original copy if you may need the unmarked version later.</p><span className="tools-local-note">Files are processed on this device.</span></aside></div>
  </main>;
}
