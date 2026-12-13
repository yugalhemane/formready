import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Copy, RotateCcw, Wrench } from 'lucide-react';
import { toolById } from '../data/tools';

const ui = {
  en: { run: 'Run', reset: 'Clear', copy: 'Copy result', copied: 'Copied', input: 'Input', output: 'Result', text: 'Text', first: 'First text', second: 'Second text', sample: 'Sample text', pattern: 'Regular expression', flags: 'Flags', invalid: 'Could not process this input. Check its format and try again.', words: 'Words', characters: 'Characters', noDuplicates: 'No duplicate lines found.', upper: 'UPPERCASE', lower: 'lowercase', titleCase: 'Title Case', sentence: 'Sentence case', encode: 'Encode', decode: 'Decode', timestampHelp: 'Enter a date above, or enter a Unix timestamp in seconds below.', date: 'Date and time', unix: 'Unix timestamp (seconds)', matches: 'Matches', noMatch: 'No match found.', digest: 'SHA-256 digest' },
  hi: { run: 'चलाएँ', reset: 'मिटाएँ', copy: 'नतीजा कॉपी करें', copied: 'कॉपी हुआ', input: 'इनपुट', output: 'नतीजा', text: 'टेक्स्ट', first: 'पहला टेक्स्ट', second: 'दूसरा टेक्स्ट', sample: 'टेस्ट टेक्स्ट', pattern: 'रेगुलर एक्सप्रेशन', flags: 'फ्लैग', invalid: 'इनपुट संसाधित नहीं हुआ। प्रारूप जाँचकर फिर कोशिश करें।', words: 'शब्द', characters: 'अक्षर', noDuplicates: 'दोहराई गई पंक्तियाँ नहीं मिलीं।', upper: 'बड़े अक्षर', lower: 'छोटे अक्षर', titleCase: 'शीर्षक शैली', sentence: 'वाक्य शैली', encode: 'कोड करें', decode: 'डिकोड करें', timestampHelp: 'ऊपर तारीख डालें या नीचे Unix timestamp डालें।', date: 'तारीख और समय', unix: 'Unix timestamp (सेकंड)', matches: 'मिलान', noMatch: 'कोई मिलान नहीं मिला।', digest: 'SHA-256 हैश' },
  mr: { run: 'चालवा', reset: 'पुसून टाका', copy: 'निकाल कॉपी करा', copied: 'कॉपी झाले', input: 'इनपुट', output: 'निकाल', text: 'मजकूर', first: 'पहिला मजकूर', second: 'दुसरा मजकूर', sample: 'तपासणीचा मजकूर', pattern: 'रेग्युलर एक्सप्रेशन', flags: 'फ्लॅग', invalid: 'हा इनपुट प्रक्रिया करता आला नाही. स्वरूप तपासून पुन्हा प्रयत्न करा.', words: 'शब्द', characters: 'अक्षरे', noDuplicates: 'डुप्लिकेट ओळी सापडल्या नाहीत.', upper: 'मोठी अक्षरे', lower: 'लहान अक्षरे', titleCase: 'शीर्षक शैली', sentence: 'वाक्य शैली', encode: 'कोड करा', decode: 'डिकोड करा', timestampHelp: 'वर तारीख द्या किंवा खाली Unix timestamp द्या.', date: 'तारीख आणि वेळ', unix: 'Unix timestamp (सेकंद)', matches: 'जुळलेले', noMatch: 'काहीही जुळले नाही.', digest: 'SHA-256 हॅश' },
};

export default function UtilityTool({ lang = 'en' }) {
  const { toolId } = useParams();
  const tool = toolById[toolId];
  const t = ui[lang] || ui.en;
  const [value, setValue] = useState('');
  const [second, setSecond] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [flags, setFlags] = useState('g');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const counts = useMemo(() => ({ words: value.trim() ? value.trim().split(/\s+/u).length : 0, chars: value.length, lines: value ? value.split(/\r?\n/).length : 0 }), [value]);

  if (!tool || !['text', 'developer'].includes(tool.kind)) return <main className="container tools-directory"><h1>Tool not found</h1><Link to="/tools">Browse tools</Link></main>;

  async function run(action) {
    setError(''); setResult(''); setBusy(true);
    try {
      let output = '';
      switch (toolId) {
        case 'case-converter':
          output = action === 'upper' ? value.toLocaleUpperCase() : action === 'lower' ? value.toLocaleLowerCase() : action === 'title' ? value.toLocaleLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase()) : value.toLocaleLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (letter) => letter.toLocaleUpperCase()); break;
        case 'duplicate-lines': { const seen = new Set(); output = value.split(/\r?\n/).filter((line) => { const key = line.trim(); if (!key || seen.has(key)) return false; seen.add(key); return true; }).join('\n'); if (!output) output = t.noDuplicates; break; }
        case 'text-compare': { const a = value.split(/\r?\n/), b = second.split(/\r?\n/), max = Math.max(a.length, b.length); output = Array.from({ length: max }, (_, i) => a[i] === b[i] ? `  ${a[i] ?? ''}` : `− ${a[i] ?? ''}\n+ ${b[i] ?? ''}`).join('\n'); break; }
        case 'url-encoder': output = action === 'decode' ? decodeURIComponent(value.replace(/\+/g, '%20')) : encodeURIComponent(value); break;
        case 'json-formatter': output = JSON.stringify(JSON.parse(value), null, 2); break;
        case 'base64': output = action === 'decode' ? new TextDecoder().decode(Uint8Array.from(atob(value.trim()), (character) => character.charCodeAt(0))) : btoa(Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join('')); break;
        case 'uuid-generator': output = Array.from({ length: Math.max(1, Math.min(100, Number(value) || 1)) }, () => crypto.randomUUID()).join('\n'); break;
        case 'timestamp': { const raw = value.trim(); const date = /^-?\d+(\.\d+)?$/.test(raw) ? new Date(Number(raw) * 1000) : new Date(raw); if (Number.isNaN(date.getTime())) throw new Error('invalid date'); output = `${date.toISOString()}\n${Math.floor(date.getTime() / 1000)}`; break; }
        case 'regex-tester': { const regex = new RegExp(second, [...new Set(flags)].join('')); const matches = [...value.matchAll(regex)]; output = matches.length ? matches.map((match, index) => `${index + 1}. ${match[0]}${match.index === undefined ? '' : ` (index ${match.index})`}`).join('\n') : t.noMatch; break; }
        case 'hash-generator': { const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)); output = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''); break; }
        case 'password-generator': { const length = Math.max(8, Math.min(128, Number(value) || 20)), alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+='; const random = crypto.getRandomValues(new Uint8Array(length)); output = Array.from(random, (byte) => alphabet[byte % alphabet.length]).join(''); break; }
        case 'lorem-ipsum': { const count = Math.max(1, Math.min(1000, Number(value) || 80)); const words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua'.split(' '); output = Array.from({ length: count }, (_, index) => words[index % words.length]).join(' '); output = output.charAt(0).toUpperCase() + output.slice(1) + '.'; break; }
        default: throw new Error('unknown tool');
      }
      setResult(output);
    } catch { setError(t.invalid); }
    finally { setBusy(false); }
  }

  const isTwoInput = toolId === 'text-compare' || toolId === 'regex-tester';
  const canLiveCount = toolId === 'word-counter';
  const simpleActions = toolId === 'url-encoder' || toolId === 'base64';
  return <main className="container utility-page">
    <p className="crumb"><Link to="/tools">Tools</Link> / {tool.title}</p>
    <header className="utility-heading"><span className="tool-directory-icon"><Wrench size={20}/></span><span className="eyebrow">{tool.category === 'developer' ? 'Developer tools' : 'Text & productivity'}</span><h1>{tool.title}</h1><p>{tool.description}</p></header>
    <section className="card utility-workspace">
      {canLiveCount ? <><label htmlFor="utility-input">{t.text}</label><textarea id="utility-input" className="form-control utility-textarea" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Type or paste text"/><div className="word-count-summary"><span>{t.words}<strong>{counts.words}</strong></span><span>{t.characters}<strong>{counts.chars}</strong></span><span>Lines<strong>{counts.lines}</strong></span></div></> : <>
        <label htmlFor="utility-input">{toolId === 'timestamp' ? t.date : toolId === 'regex-tester' ? t.sample : t.input}</label>
        <textarea id="utility-input" className="form-control utility-textarea" value={value} onChange={(event) => setValue(event.target.value)} placeholder={toolId === 'json-formatter' ? '{\n  "ready": true\n}' : 'Type or paste here'} spellCheck={toolId !== 'json-formatter'}/>
        {toolId === 'text-compare' && <label>{t.second}<textarea className="form-control utility-textarea utility-textarea-short" value={second} onChange={(event) => setSecond(event.target.value)} /></label>}
        {toolId === 'regex-tester' && <div className="form-grid"><label>{t.pattern}<input className="form-control" value={second} onChange={(event) => setSecond(event.target.value)} placeholder="\\bword\\b"/></label><label>{t.flags}<input className="form-control" value={flags} onChange={(event) => setFlags(event.target.value)} placeholder="gim"/></label></div>}
        {['uuid-generator', 'password-generator', 'lorem-ipsum'].includes(toolId) && <label>{toolId === 'uuid-generator' ? 'Number of UUIDs' : toolId === 'password-generator' ? 'Password length (8–128)' : 'Number of words'}<input className="form-control" type="number" min={toolId === 'password-generator' ? '8' : '1'} max={toolId === 'password-generator' ? '128' : toolId === 'uuid-generator' ? '100' : '1000'} value={value || (toolId === 'password-generator' ? '20' : toolId === 'lorem-ipsum' ? '80' : '')} onChange={(event) => setValue(event.target.value)}/></label>}
        {toolId === 'timestamp' && <p className="utility-help">{t.timestampHelp}</p>}
        {simpleActions ? <div className="utility-actions"><button className="primary btn btn-warning" onClick={() => run('encode')} disabled={!value || busy}>{t.encode}</button><button className="btn btn-outline-secondary" onClick={() => run('decode')} disabled={!value || busy}>{t.decode}</button></div> : toolId === 'case-converter' ? <div className="utility-actions">{[['upper', t.upper], ['lower', t.lower], ['title', t.titleCase], ['sentence', t.sentence]].map(([action, label]) => <button key={action} className="btn btn-outline-secondary" onClick={() => run(action)} disabled={!value}>{label}</button>)}</div> : <button className="primary btn btn-warning" onClick={() => run()} disabled={busy || (!value && !['uuid-generator', 'password-generator', 'lorem-ipsum'].includes(toolId))}>{busy ? 'Processing…' : t.run}</button>}
        {error && <p className="error" role="alert">{error}</p>}
        {result && <div className="utility-result"><label htmlFor="utility-output">{toolId === 'hash-generator' ? t.digest : t.output}</label><textarea id="utility-output" className="form-control utility-textarea" value={result} readOnly/><div className="utility-actions"><button className="btn btn-outline-secondary" onClick={async () => { await navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Copy size={15}/>{copied ? t.copied : t.copy}</button><button className="btn btn-outline-secondary" onClick={() => { setValue(''); setSecond(''); setResult(''); setError(''); }}><RotateCcw size={15}/>{t.reset}</button></div></div>}
      </>}
    </section>
  </main>;
}
