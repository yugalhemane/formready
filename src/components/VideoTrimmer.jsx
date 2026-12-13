import { useEffect, useRef, useState } from 'react';
import { Download, Scissors, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

const words = {
  en: { title: 'Video trimmer', intro: 'Set a start and end point, preview the selection, and export a WebM clip locally.', choose: 'Choose a video', start: 'Start (seconds)', end: 'End (seconds)', process: 'Export selection', busy: 'Recording selection…', download: 'Download WebM', reset: 'Choose another video', unsupported: 'Video capture is not supported in this browser. Try a recent desktop Chrome or Edge browser.', failed: 'This video could not be processed. Try a smaller MP4 or WebM file.', duration: 'Duration', privacy: 'The video remains on this device. Export uses real-time playback, so a 1-minute selection takes about 1 minute.' },
  hi: { title: 'वीडियो ट्रिमर', intro: 'शुरुआत और अंत चुनें, भाग देखें और WebM क्लिप इसी डिवाइस पर बनाएँ।', choose: 'वीडियो चुनें', start: 'शुरुआत (सेकंड)', end: 'अंत (सेकंड)', process: 'चयन एक्सपोर्ट करें', busy: 'चयन रिकॉर्ड हो रहा है…', download: 'WebM डाउनलोड करें', reset: 'दूसरा वीडियो चुनें', unsupported: 'इस ब्राउज़र में वीडियो कैप्चर उपलब्ध नहीं है। नया Chrome या Edge आज़माएँ।', failed: 'वीडियो संसाधित नहीं हुआ। छोटी MP4 या WebM फाइल आज़माएँ।', duration: 'अवधि', privacy: 'वीडियो इसी डिवाइस पर रहता है। निर्यात वास्तविक समय में होता है; 1 मिनट के चयन में करीब 1 मिनट लगता है।' },
  mr: { title: 'व्हिडिओ ट्रिमर', intro: 'सुरुवात आणि शेवट निवडा, भाग पाहा आणि WebM क्लिप याच डिव्हाइसवर तयार करा.', choose: 'व्हिडिओ निवडा', start: 'सुरुवात (सेकंद)', end: 'शेवट (सेकंद)', process: 'निवड एक्सपोर्ट करा', busy: 'निवड रेकॉर्ड होत आहे…', download: 'WebM डाउनलोड करा', reset: 'दुसरा व्हिडिओ निवडा', unsupported: 'या ब्राउझरमध्ये व्हिडिओ कॅप्चर उपलब्ध नाही. नवीन Chrome किंवा Edge वापरून पाहा.', failed: 'व्हिडिओ प्रक्रिया करता आला नाही. छोटी MP4 किंवा WebM फाईल वापरून पाहा.', duration: 'कालावधी', privacy: 'व्हिडिओ याच डिव्हाइसवर राहतो. निर्यात प्रत्यक्ष वेळेत होते; 1 मिनिटाच्या भागासाठी सुमारे 1 मिनिट लागतो.' },
};

export default function VideoTrimmer({ lang = 'en' }) {
  const t = words[lang] || words.en;
  const [file, setFile] = useState(null), [url, setUrl] = useState(''), [duration, setDuration] = useState(0), [start, setStart] = useState(0), [end, setEnd] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [result, setResult] = useState(null);
  const inputRef = useRef(null), videoRef = useRef(null), recorderRef = useRef(null), chunksRef = useRef([]), stopTimer = useRef(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); if (result?.url) URL.revokeObjectURL(result.url); clearTimeout(stopTimer.current); recorderRef.current?.stop?.(); }, [url, result]);
  function load(next) { const chosen = next?.[0]; if (!chosen) return; if (chosen.size > 500 * 1024 * 1024) { setError(t.failed); return; } setError(''); setResult(null); setFile(chosen); setUrl(URL.createObjectURL(chosen)); setStart(0); setEnd(0); }
  function metadata() { const seconds = videoRef.current?.duration || 0; setDuration(seconds); setEnd(seconds); }
  async function exportClip() {
    setError(''); setResult(null); const video = videoRef.current;
    if (!video || !video.captureStream || !window.MediaRecorder) { setError(t.unsupported); return; }
    if (!(end > start) || end - start > 600) { setError(t.failed); return; }
    setBusy(true); chunksRef.current = [];
    try {
      const stream = video.captureStream();
      const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((candidate) => MediaRecorder.isTypeSupported(candidate));
      if (!type) { stream.getTracks().forEach((track) => track.stop()); throw new Error('unsupported'); }
      const recorder = new MediaRecorder(stream, { mimeType: type }); recorderRef.current = recorder;
      const finished = new Promise((resolve, reject) => {
        recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
        recorder.onerror = () => reject(new Error('recording failed'));
        recorder.onstop = () => { stream.getTracks().forEach((track) => track.stop()); resolve(); };
      });
      video.pause();
      if (Math.abs(video.currentTime - start) > 0.02) { video.currentTime = start; await new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('seek timeout')), 5000); const ready = () => { clearTimeout(timer); resolve(); }; video.addEventListener('seeked', ready, { once: true }); }); }
      recorder.start(250); await video.play();
      await new Promise((resolve) => {
        const stop = () => { video.pause(); if (recorder.state !== 'inactive') recorder.stop(); resolve(); };
        const check = () => { if (video.currentTime >= end || video.ended) stop(); else requestAnimationFrame(check); };
        check(); stopTimer.current = setTimeout(stop, (end - start + 5) * 1000);
      });
      await finished; clearTimeout(stopTimer.current);
      const blob = new Blob(chunksRef.current, { type }); if (!blob.size) throw new Error('empty output');
      setResult({ blob, url: URL.createObjectURL(blob), name: `${file.name.replace(/\.[^.]+$/, '')}-trimmed.webm` });
    } catch (cause) { setError(cause.message === 'unsupported' ? t.unsupported : t.failed); }
    finally { setBusy(false); if (video) video.pause(); }
  }
  return <main className="container media-tool-page">
    <p className="crumb"><Link to="/tools">Tools</Link> / Video</p>
    <header className="media-tool-heading"><span className="tool-directory-icon"><Scissors size={21}/></span><span className="eyebrow">Browser video workspace</span><h1>{t.title}</h1><p>{t.intro}</p></header>
    <section className="card video-tool-workspace">
      {!file ? <button className="audio-drop" type="button" onClick={() => inputRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files); }}><Upload size={28}/><strong>{t.choose}</strong><span>MP4 · WebM · up to 500 MB</span></button> : <>
        <div className="video-preview"><video ref={videoRef} src={url} controls playsInline onLoadedMetadata={metadata} onError={() => setError(t.failed)}/></div>
        <div className="video-meta"><strong>{file.name}</strong><span>{t.duration}: {duration ? `${duration.toFixed(1)} s` : '…'} · {(file.size / 1024 / 1024).toFixed(1)} MB</span></div>
        <div className="form-grid"><label>{t.start}<input className="form-control" type="number" min="0" max={duration} step="0.1" value={start} onChange={(e) => { const next = Math.max(0, Math.min(+e.target.value, duration)); setStart(next); if (videoRef.current) videoRef.current.currentTime = next; }}/></label><label>{t.end}<input className="form-control" type="number" min="0" max={duration} step="0.1" value={end} onChange={(e) => setEnd(Math.max(start, Math.min(+e.target.value, duration)))}/></label></div>
        <div className="video-range"><label>In<input type="range" className="form-range" min="0" max={duration || 1} step="0.1" value={start} onChange={(e) => { const next = Math.min(+e.target.value, end - 0.1); setStart(Math.max(0, next)); if (videoRef.current) videoRef.current.currentTime = next; }}/></label><label>Out<input type="range" className="form-range" min="0" max={duration || 1} step="0.1" value={end} onChange={(e) => setEnd(Math.max(start + 0.1, +e.target.value))}/></label></div>
        <div className="media-tool-actions"><button className="primary btn btn-warning" type="button" onClick={exportClip} disabled={busy || !duration || end <= start}>{busy ? t.busy : t.process}</button><button className="btn btn-outline-secondary" type="button" onClick={() => { setFile(null); setUrl(''); setResult(null); setError(''); }}>{t.reset}</button></div>
        {result && <div className="media-export-result"><strong>WebM · {(result.blob.size / 1024 / 1024).toFixed(2)} MB</strong><a className="primary btn btn-warning" href={result.url} download={result.name}><Download size={16}/>{t.download}</a></div>}
      </>}
      <input ref={inputRef} className="visually-hidden" type="file" accept="video/*,.mp4,.webm,.mov" onChange={(e) => { load(e.target.files); e.target.value = ''; }}/>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="video-privacy-note">{t.privacy}</p>
    </section>
  </main>;
}
