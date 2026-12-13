import { useEffect, useRef, useState } from 'react';
import { AudioLines, Download, Pause, Play, Scissors, Trash2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

function audioContext() { const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) throw new Error('Web Audio is not supported in this browser.'); return new Ctx(); }
function wavBlob(buffer, { volume = 1, fadeIn = 0, fadeOut = 0, speed = 1 } = {}) {
  const channels = Math.min(buffer.numberOfChannels, 2), frames = buffer.length, rate = Math.max(.5, Math.min(2, speed));
  const outputFrames = Math.max(1, Math.round(frames / rate));
  const bytes = new ArrayBuffer(44 + outputFrames * channels * 2), view = new DataView(bytes);
  const write = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + outputFrames * channels * 2, true); write(8, 'WAVE'); write(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true); view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true); view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, outputFrames * channels * 2, true);
  const input = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  const fadeInFrames = Math.max(0, Math.floor(fadeIn * buffer.sampleRate)), fadeOutFrames = Math.max(0, Math.floor(fadeOut * buffer.sampleRate));
  let offset = 44;
  for (let i = 0; i < outputFrames; i++) {
    let envelope = 1;
    if (fadeInFrames && i < fadeInFrames) envelope = Math.min(envelope, i / fadeInFrames);
    if (fadeOutFrames && i >= outputFrames - fadeOutFrames) envelope = Math.min(envelope, (outputFrames - i) / fadeOutFrames);
    const sourceFrame = Math.min(frames - 1, Math.floor(i * rate));
    for (let c = 0; c < channels; c++) { const sample = Math.max(-1, Math.min(1, input[c][sourceFrame] * volume * envelope)); view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true); offset += 2; }
  }
  return new Blob([bytes], { type: 'audio/wav' });
}
function sliceBuffer(context, buffer, start, end) {
  const from = Math.max(0, Math.floor(start * buffer.sampleRate)), to = Math.min(buffer.length, Math.floor(end * buffer.sampleRate));
  const length = Math.max(1, to - from), result = context.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) result.copyToChannel(buffer.getChannelData(c).slice(from, to), c);
  return result;
}
function compactSilence(context, buffer, threshold = 0.012, minSilence = 0.3) {
  const windowFrames = Math.max(1, Math.floor(buffer.sampleRate * 0.01)), minGap = Math.floor(buffer.sampleRate * minSilence), pad = Math.floor(buffer.sampleRate * 0.04);
  const source = buffer.getChannelData(0), regions = [];
  for (let from = 0; from < source.length; from += windowFrames) {
    let energy = 0, count = 0;
    for (let i = from; i < Math.min(source.length, from + windowFrames); i++) { energy += source[i] * source[i]; count++; }
    const loud = Math.sqrt(energy / count) >= threshold;
    if (loud) { const end = Math.min(source.length, from + windowFrames); const previous = regions.at(-1); if (previous && from - previous.end <= minGap) previous.end = end; else regions.push({ start: from, end }); }
  }
  if (regions.length < 2) return buffer;
  const padded = regions.map((part) => ({ start: Math.max(0, part.start - pad), end: Math.min(buffer.length, part.end + pad) }));
  const total = padded.reduce((sum, part) => sum + part.end - part.start, 0), output = context.createBuffer(buffer.numberOfChannels, Math.max(1, total), buffer.sampleRate);
  let offset = 0;
  for (const part of padded) { for (let channel = 0; channel < buffer.numberOfChannels; channel++) output.getChannelData(channel).set(buffer.getChannelData(channel).subarray(part.start, part.end), offset); offset += part.end - part.start; }
  return output;
}
function Waveform({ buffer, start, end, currentTime }) {
  const canvas = useRef(null);
  useEffect(() => {
    const element = canvas.current; if (!element || !buffer) return;
    const rect = element.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
    element.width = Math.max(1, Math.floor(rect.width * ratio)); element.height = Math.max(1, Math.floor(rect.height * ratio));
    const ctx = element.getContext('2d'); ctx.scale(ratio, ratio); const width = rect.width, height = rect.height;
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, width, height);
    const data = buffer.getChannelData(0), step = Math.max(1, Math.floor(data.length / width)), mid = height / 2;
    for (let x = 0; x < width; x++) { let min = 1, max = -1; const from = x * step; for (let i = from; i < Math.min(data.length, from + step); i++) { min = Math.min(min, data[i]); max = Math.max(max, data[i]); } const time = x / width * buffer.duration; ctx.fillStyle = time >= start && time <= end ? '#c8792c' : '#cbd5e1'; ctx.fillRect(x, mid - max * mid * .88, 1, Math.max(1, (max - min) * mid * .88)); }
    ctx.fillStyle = '#17202b'; const playX = currentTime / buffer.duration * width; ctx.fillRect(playX, 0, 2, height);
  }, [buffer, start, end, currentTime]);
  return <canvas ref={canvas} className="audio-waveform" aria-label="Audio waveform preview"/>;
}

export default function AudioEditor({ lang = 'en' }) {
  const [items, setItems] = useState([]), [active, setActive] = useState(0), [start, setStart] = useState(0), [end, setEnd] = useState(0), [currentTime, setCurrentTime] = useState(0), [playing, setPlaying] = useState(false), [recording, setRecording] = useState(false), [volume, setVolume] = useState(1), [speed, setSpeed] = useState(1), [fadeIn, setFadeIn] = useState(0), [fadeOut, setFadeOut] = useState(0), [result, setResult] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const picker = useRef(null), contextRef = useRef(null), sourceRef = useRef(null), recorderRef = useRef(null), rafRef = useRef(null), playStartRef = useRef(0), offsetRef = useRef(0);
  const selected = items[active]; const duration = selected?.buffer.duration || 0;

  useEffect(() => { return () => { sourceRef.current?.stop?.(); if (recorderRef.current?.state === 'recording') recorderRef.current.stop(); cancelAnimationFrame(rafRef.current); contextRef.current?.close?.(); }; }, []);
  useEffect(() => {
    if (!playing || !selected) return;
    const tick = () => { const elapsed = (contextRef.current.currentTime - playStartRef.current) * speed; const next = Math.min(end, offsetRef.current + elapsed); setCurrentTime(next); if (next >= end) { setPlaying(false); return; } rafRef.current = requestAnimationFrame(tick); };
    rafRef.current = requestAnimationFrame(tick); return () => cancelAnimationFrame(rafRef.current);
  }, [playing, selected, end, speed]);

  async function addFiles(files) {
    setError(''); setBusy(true);
    try {
      const context = contextRef.current || (contextRef.current = audioContext());
      await context.resume(); const decoded = [];
      for (const file of files) { if (file.size > 100 * 1024 * 1024) throw new Error('file too large'); if (!file.type.startsWith('audio/') && !/\.(mp3|wav|aac|ogg|m4a|flac)$/i.test(file.name)) continue; const buffer = await context.decodeAudioData(await file.arrayBuffer()); decoded.push({ file, buffer }); }
      if (!decoded.length) throw new Error('No selected audio could be opened.');
      setItems((previous) => [...previous, ...decoded]); if (!items.length) { const first = decoded[0].buffer; setActive(0); setStart(0); setEnd(first.duration); setCurrentTime(0); } setResult(null);
    } catch { setError('This browser could not decode one of these files. Try a standard MP3 or WAV file. Your audio stays on this device.'); }
    finally { setBusy(false); }
  }
  function select(index) { sourceRef.current?.stop?.(); setPlaying(false); setActive(index); setStart(0); setEnd(items[index].buffer.duration); setCurrentTime(0); setResult(null); }
  function stopPlayback() { sourceRef.current?.stop?.(); sourceRef.current = null; setPlaying(false); }
  async function play() {
    if (!selected) return; stopPlayback();
    try { const context = contextRef.current || (contextRef.current = audioContext()); await context.resume(); const source = context.createBufferSource(); const gain = context.createGain(); source.buffer = selected.buffer; source.playbackRate.value = speed; gain.gain.value = volume; source.connect(gain).connect(context.destination); const from = currentTime >= end ? start : Math.max(start, currentTime); offsetRef.current = from; playStartRef.current = context.currentTime; source.onended = () => { if (sourceRef.current === source) { sourceRef.current = null; setPlaying(false); setCurrentTime(end); } }; source.start(0, from, end - from); sourceRef.current = source; setCurrentTime(from); setPlaying(true); }
    catch { setError('Audio preview is unavailable in this browser.'); }
  }
  function downloadBuffer(buffer, filename, options = {}) { const blob = wavBlob(buffer, options); const url = URL.createObjectURL(blob); setResult({ url, filename, size: blob.size }); }
  function downloadSelection(name = 'audio-trimmed.wav') { if (!selected) return; const ctx = contextRef.current || (contextRef.current = audioContext()); downloadBuffer(sliceBuffer(ctx, selected.buffer, start, end), name, { volume, fadeIn, fadeOut, speed }); }
  function splitSelection() { if (!selected || end - start < .2) return; const ctx = contextRef.current || (contextRef.current = audioContext()); const middle = (start + end) / 2; downloadBuffer(sliceBuffer(ctx, selected.buffer, start, middle), 'audio-part-1.wav', { volume, speed }); setTimeout(() => { const second = sliceBuffer(ctx, selected.buffer, middle, end); const blob = wavBlob(second, { volume, speed }); const url = URL.createObjectURL(blob); setResult((previous) => ({ ...previous, second: { url, filename: 'audio-part-2.wav', size: blob.size } })); }, 0); }
  async function mergeFiles() { if (items.length < 2) return; setError(''); setBusy(true); try { const ctx = contextRef.current || (contextRef.current = audioContext()); const buffers = items.map((item) => item.buffer); const sampleRate = buffers[0].sampleRate; const length = buffers.reduce((total, buffer) => total + Math.round(buffer.duration * sampleRate), 0); const channels = Math.min(2, Math.max(...buffers.map((buffer) => buffer.numberOfChannels))); const merged = ctx.createBuffer(channels, length, sampleRate); let offset = 0; for (const buffer of buffers) { const frames = Math.round(buffer.duration * merged.sampleRate); for (let c = 0; c < channels; c++) { const source = buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1)); const target = merged.getChannelData(c); for (let i = 0; i < frames; i++) target[offset + i] = source[Math.min(source.length - 1, Math.floor(i * buffer.sampleRate / merged.sampleRate))]; } offset += frames; } downloadBuffer(merged, 'audio-merged.wav', { volume }); } catch { setError('The selected audio could not be combined.'); } finally { setBusy(false); } }
  function removeSilence() { if (!selected) return; const ctx = contextRef.current || (contextRef.current = audioContext()); const compacted = compactSilence(ctx, sliceBuffer(ctx, selected.buffer, start, end)); if (compacted.duration >= end - start - .1) { setError('No long silent gaps were found in this selection.'); return; } downloadBuffer(compacted, 'audio-silence-removed.wav', { volume, speed }); }
  async function toggleRecording() {
    if (recording) { recorderRef.current?.stop(); setRecording(false); return; }
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('unsupported');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/ogg'].find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) { stream.getTracks().forEach(track => track.stop()); throw new Error('unsupported'); }
      const recorder = new MediaRecorder(stream, { mimeType }), chunks = []; recorderRef.current = recorder;
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => { stream.getTracks().forEach(track => track.stop()); setRecording(false); setError('Microphone recording failed. Check your browser permission and try again.'); };
      recorder.onstop = async () => { stream.getTracks().forEach(track => track.stop()); setRecording(false); if (!chunks.length) return; const blob = new Blob(chunks, { type: mimeType }); const file = new File([blob], `voice-recording.${mimeType.includes('ogg') ? 'ogg' : 'webm'}`, { type: mimeType }); await addFiles([file]); };
      recorder.start(); setRecording(true);
    } catch { setError('Allow microphone access to record. The recording is processed on this device.'); }
  }
  function removeFile(index) { stopPlayback(); const next = items.filter((_, i) => i !== index); setItems(next); if (!next.length) { setActive(0); setStart(0); setEnd(0); setCurrentTime(0); setResult(null); } else select(Math.min(active, next.length - 1)); }

  const labels = lang === 'mr' ? { title: 'ऑडिओ एडिटर', desc: 'ऑडिओ ऐका, निवडलेला भाग ट्रिम किंवा स्प्लिट करा, फाईल्स जोडा आणि WAV म्हणून डाउनलोड करा.', upload: 'ऑडिओ जोडा', play: 'प्ले', pause: 'थांबवा', trim: 'निवड ट्रिम करा', split: 'निवड दोन भागांत करा', merge: 'फाईल्स क्रमाने जोडा', volume: 'आवाज', speed: 'प्ले स्पीड', fades: 'फेड (सेकंद)', start: 'सुरुवात', end: 'शेवट', export: 'WAV एक्सपोर्ट', local: 'ऑडिओ याच डिव्हाइसवर प्रक्रिया होतो', formats: 'MP3, WAV, AAC, OGG, M4A · कमाल 100 MB प्रत्येक फाईल' } : lang === 'hi' ? { title: 'ऑडियो एडिटर', desc: 'ऑडियो सुनें, चुने हुए हिस्से को ट्रिम या बाँटें, फाइलें जोड़ें और WAV डाउनलोड करें।', upload: 'ऑडियो जोड़ें', play: 'चलाएँ', pause: 'रोकें', trim: 'चयन ट्रिम करें', split: 'चयन को दो हिस्सों में बाँटें', merge: 'फाइलें क्रम से जोड़ें', volume: 'आवाज़', speed: 'प्ले स्पीड', fades: 'फेड (सेकंड)', start: 'शुरुआत', end: 'अंत', export: 'WAV डाउनलोड', local: 'ऑडियो इसी डिवाइस पर संसाधित होता है', formats: 'MP3, WAV, AAC, OGG, M4A · हर फाइल अधिकतम 100 MB' } : { title: 'Audio editor', desc: 'Preview audio, trim or split a selection, combine files, and download a WAV export.', upload: 'Add audio', play: 'Play', pause: 'Pause', trim: 'Trim selection', split: 'Split selection in two', merge: 'Merge files in order', volume: 'Volume', speed: 'Playback speed', fades: 'Fades (seconds)', start: 'Selection start', end: 'Selection end', export: 'Download WAV', local: 'Audio is processed on this device', formats: 'MP3, WAV, AAC, OGG, M4A · up to 100 MB per file' };
  Object.assign(labels, lang === 'mr' ? { workspace:'ब्राउझरमधील ऑडिओ साधन', timeline:'टाइमलाइन', choose:'ऑडिओ फाईल निवडा', reading:'ऑडिओ वाचत आहे…', settings:'एक्सपोर्ट सेटिंग्ज', wav:'WAV एक्सपोर्ट', wavInfo:'असंपीडित PCM ऑडिओ. या आवृत्तीत MP3/OGG एक्सपोर्ट उपलब्ध नाही.', ready:'एक्सपोर्ट तयार', part2:'दुसरा भाग डाउनलोड करा', record:'आवाज रेकॉर्ड करा', stopRecord:'रेकॉर्डिंग थांबवा', silence:'शांत भाग काढा' } : lang === 'hi' ? { workspace:'ब्राउज़र ऑडियो टूल', timeline:'टाइमलाइन', choose:'ऑडियो फाइल चुनें', reading:'ऑडियो पढ़ रहे हैं…', settings:'एक्सपोर्ट सेटिंग', wav:'WAV एक्सपोर्ट', wavInfo:'यह असंपीडित PCM ऑडियो है। इस बिल्ड में MP3/OGG एक्सपोर्ट उपलब्ध नहीं है।', ready:'एक्सपोर्ट तैयार', part2:'दूसरा भाग डाउनलोड करें', record:'आवाज़ रिकॉर्ड करें', stopRecord:'रिकॉर्डिंग रोकें', silence:'खामोशी हटाएँ' } : { workspace:'Browser audio workspace', timeline:'Timeline', choose:'Choose audio files', reading:'Reading audio…', settings:'Export settings', wav:'WAV export', wavInfo:'Uncompressed PCM audio. MP3/OGG export is not enabled in this browser build.', ready:'Export ready', part2:'Download part 2', record:'Record voice', stopRecord:'Stop recording', silence:'Remove silence' });

  return <main className="container audio-page">
    <p className="crumb"><Link to="/tools">Tools</Link> / Audio</p>
    <header className="audio-page-heading"><span className="tool-directory-icon"><AudioLines size={21}/></span><span className="eyebrow">{labels.workspace}</span><h1>{labels.title}</h1><p>{labels.desc}</p><small>{labels.local}</small></header>
    <div className="audio-layout"><section className="card audio-editor-main">
        <div className="audio-toolbar"><div><strong>{labels.timeline}</strong><span>{selected ? `${selected.file.name} · ${duration.toFixed(1)} s` : labels.formats}</span></div><div className="audio-toolbar-actions"><button className="btn btn-outline-secondary" type="button" onClick={toggleRecording}>{recording ? labels.stopRecord : labels.record}</button><button className="btn btn-outline-secondary" type="button" onClick={() => picker.current?.click()}><Upload size={16}/>{labels.upload}</button></div><input ref={picker} className="visually-hidden" type="file" multiple accept="audio/*,.m4a,.aac,.flac" onChange={(event) => { addFiles(Array.from(event.target.files || [])); event.target.value = ''; }}/></div>
      {!selected ? <button className="audio-drop" type="button" onClick={() => picker.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); addFiles(Array.from(event.dataTransfer.files || [])); }}><AudioLines size={30}/><strong>{busy ? labels.reading : labels.choose}</strong><span>{labels.formats}</span></button> : <>
        <Waveform buffer={selected.buffer} start={start} end={end} currentTime={currentTime}/>
        <div className="audio-time-labels"><span>{currentTime.toFixed(2)} s</span><span>{duration.toFixed(2)} s</span></div>
        <div className="audio-playback"><button className="primary btn btn-warning" onClick={playing ? stopPlayback : play}>{playing ? <Pause size={17}/> : <Play size={17}/>} {playing ? labels.pause : labels.play}</button><label>{labels.speed}<select className="form-select" value={speed} onChange={(event) => setSpeed(+event.target.value)}>{[0.5, 0.75, 1, 1.25, 1.5, 2].map((value) => <option key={value} value={value}>{value}×</option>)}</select></label></div>
        <div className="audio-selection-controls"><label>{labels.start}<input type="range" min="0" max={duration} step="0.01" value={Math.min(start, duration)} onChange={(event) => { const next = Math.min(+event.target.value, end - .05); setStart(Math.max(0, next)); setCurrentTime(next); }} className="form-range"/><small>{start.toFixed(2)} s</small></label><label>{labels.end}<input type="range" min="0" max={duration} step="0.01" value={Math.min(end, duration)} onChange={(event) => setEnd(Math.max(start + .05, +event.target.value))} className="form-range"/><small>{end.toFixed(2)} s</small></label></div>
        <div className="audio-action-row"><button className="btn btn-outline-secondary" onClick={() => downloadSelection()}><Scissors size={16}/>{labels.trim}</button><button className="btn btn-outline-secondary" onClick={removeSilence}>{labels.silence}</button><button className="btn btn-outline-secondary" disabled={end - start < .2} onClick={splitSelection}>{labels.split}</button><button className="btn btn-outline-secondary" disabled={items.length < 2 || busy} onClick={mergeFiles}>{labels.merge}</button></div>
      </>}
      {items.length > 0 && <ul className="audio-track-list">{items.map((item, index) => <li className={active === index ? 'active' : ''} key={`${item.file.name}-${index}`}><button onClick={() => select(index)}><AudioLines size={15}/><span>{item.file.name}</span><small>{item.buffer.duration.toFixed(1)} s</small></button><button className="audio-remove" aria-label={`Remove ${item.file.name}`} onClick={() => removeFile(index)}><Trash2 size={15}/></button></li>)}</ul>}
    </section><aside className="card audio-settings"><h2>{labels.settings}</h2><label>{labels.volume}<input type="range" min="0" max="1.5" step="0.01" value={volume} onChange={(event) => setVolume(+event.target.value)} className="form-range"/><small>{Math.round(volume * 100)}%</small></label><div className="form-grid"><label>{labels.fades} · in<input className="form-control" type="number" min="0" max="10" step="0.1" value={fadeIn} onChange={(event) => setFadeIn(Math.max(0, +event.target.value))}/></label><label>{labels.fades} · out<input className="form-control" type="number" min="0" max="10" step="0.1" value={fadeOut} onChange={(event) => setFadeOut(Math.max(0, +event.target.value))}/></label></div><div className="audio-format-note"><strong>{labels.wav}</strong><span>{labels.wavInfo}</span></div>{result && <div className="audio-export-result"><strong>{labels.ready} · {(result.size / 1024).toFixed(0)} KB</strong><a className="primary btn btn-warning" href={result.url} download={result.filename}><Download size={16}/>{labels.export}</a>{result.second && <a className="btn btn-outline-secondary" href={result.second.url} download={result.second.filename}>{labels.part2}</a>}</div>}</aside></div>
    {error && <p className="error audio-error" role="alert">{error}</p>}
  </main>;
}
