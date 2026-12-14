import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { toolCategories, tools } from '../src/data/tools.js';

const origin = 'http://127.0.0.1:5198';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5198', '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser;

function wavFixture(seconds, frequency = 440) {
  const sampleRate = 8000, frames = seconds * sampleRate, bytes = Buffer.alloc(44 + frames * 2);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(36 + frames * 2, 4); bytes.write('WAVE', 8); bytes.write('fmt ', 12); bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22); bytes.writeUInt32LE(sampleRate, 24); bytes.writeUInt32LE(sampleRate * 2, 28); bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) bytes.writeInt16LE(Math.round(Math.sin(2 * Math.PI * frequency * i / sampleRate) * 9000), 44 + i * 2);
  return bytes;
}
function wavSilenceFixture() { const bytes = wavFixture(2, 440), sampleRate = 8000; for (let frame = 4000; frame < 12000; frame++) bytes.writeInt16LE(0, 44 + frame * 2); return bytes; }

try {
  let ready = false;
  for (let i = 0; i < 40; i++) { try { if ((await fetch(origin)).ok) { ready = true; break; } } catch {} await sleep(250); }
  if (!ready) throw new Error('Vite server did not start');
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(() => { localStorage.setItem('fr-lang', 'en'); localStorage.setItem('fr-consent', 'declined'); localStorage.setItem('fr-tour-seen-v1', '1'); });
  await page.route('https://pagead2.googlesyndication.com/**', (route) => route.abort());

  const linkedPaths = [];
  for (const route of ['/tools', ...toolCategories.map((category) => `/tools/category/${category.id}`), ...tools.filter((tool) => tool.path.startsWith('/tools/')).map((tool) => tool.path)]) {
    const response = await page.goto(`${origin}${route}`);
    const heading = await page.locator('main h1').first().textContent().catch(() => '');
    if (!response?.ok() || !heading?.trim()) throw new Error(`Tool route failed to load: ${route} (${response?.status()})`);
    linkedPaths.push(route);
  }

  await page.goto(origin);
  await page.locator('.tool-mega-trigger').click();
  await page.locator('.tool-mega-search input').fill('JSON');
  if (await page.locator('.tool-mega-card').count() !== 1 || !(await page.locator('.tool-mega-card').innerText()).includes('JSON formatter')) throw new Error('Mega-menu search did not filter tools');
  await page.keyboard.press('Escape');
  if (await page.locator('#tools-mega-panel').getAttribute('aria-hidden') !== 'true') throw new Error('Escape did not close the mega menu');
  await page.mouse.move(5, 300); await page.locator('.tool-mega-wrap').hover();
  if (await page.locator('#tools-mega-panel').getAttribute('aria-hidden') !== 'false') throw new Error('Hover did not open the mega menu');
  await page.locator('#tools-mega-panel').hover(); await page.waitForTimeout(350);
  if (await page.locator('#tools-mega-panel').getAttribute('aria-hidden') !== 'false') throw new Error('Mega menu closed while the pointer was over its panel');
  await page.evaluate(() => window.scrollTo(0, 300)); await page.waitForFunction(() => document.querySelector('#tools-mega-panel')?.getAttribute('aria-hidden') === 'true');
  await page.locator('.tool-mega-trigger').click(); await page.locator('.tool-mega-browse-all').click();
  if (new URL(page.url()).pathname !== '/tools') throw new Error('Browse all tools did not navigate to the directory page');
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${origin}/tools`);
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) throw new Error('Tools page overflows at 360px');

  async function openTool(id) { await page.goto(`${origin}/tools/${id}`); await page.locator('main h1').waitFor(); }
  async function inputText(selector, text) { await page.locator(selector).fill(text); }
  async function resultText() { return page.locator('#utility-output').inputValue(); }

  await openTool('word-counter'); await inputText('#utility-input', 'two words');
  if (!(await page.locator('.word-count-summary').innerText()).includes('2')) throw new Error('Word counter returned an incorrect count');
  await openTool('case-converter'); await inputText('#utility-input', 'hello formready'); await page.getByRole('button', { name: 'UPPERCASE' }).click();
  if ((await resultText()) !== 'HELLO FORMREADY') throw new Error('Case converter failed');
  await openTool('duplicate-lines'); await inputText('#utility-input', 'alpha\nbeta\nalpha'); await page.getByRole('button', { name: 'Run' }).click();
  if ((await resultText()) !== 'alpha\nbeta') throw new Error('Duplicate-line remover failed');
  await openTool('text-compare'); await inputText('#utility-input', 'alpha\nbeta'); await page.locator('.utility-textarea').nth(1).fill('alpha\ngamma'); await page.getByRole('button', { name: 'Run' }).click();
  if (!(await resultText()).includes('gamma')) throw new Error('Text compare failed');
  await openTool('url-encoder'); await inputText('#utility-input', 'hello world'); await page.getByRole('button', { name: 'Encode' }).click();
  if ((await resultText()) !== 'hello%20world') throw new Error('URL encoder failed');
  await inputText('#utility-input', 'hello%20world'); await page.getByRole('button', { name: 'Decode' }).click(); if ((await resultText()) !== 'hello world') throw new Error('URL decoder failed');
  await openTool('json-formatter'); await inputText('#utility-input', '{"ok":true}'); await page.getByRole('button', { name: 'Run' }).click();
  if ((await resultText()) !== '{\n  "ok": true\n}') throw new Error('JSON formatter failed');
  await openTool('base64'); await inputText('#utility-input', 'FormReady ✓'); await page.getByRole('button', { name: 'Encode' }).click();
  if ((await resultText()) !== 'Rm9ybVJlYWR5IOKckw==') throw new Error('Base64 encoder failed');
  await inputText('#utility-input', 'Rm9ybVJlYWR5IOKckw=='); await page.getByRole('button', { name: 'Decode' }).click(); if ((await resultText()) !== 'FormReady ✓') throw new Error('Base64 decoder failed');
  await openTool('uuid-generator'); await page.getByRole('button', { name: 'Run' }).click();
  if (!/^[0-9a-f-]{36}$/i.test(await resultText())) throw new Error('UUID generator failed');
  await openTool('timestamp'); await inputText('#utility-input', '2025-01-01T00:00:00.000Z'); await page.getByRole('button', { name: 'Run' }).click();
  if (!(await resultText()).includes('1735689600')) throw new Error('Timestamp converter failed');
  await openTool('regex-tester'); await inputText('#utility-input', 'one two'); await page.locator('.form-grid input').first().fill('two'); await page.getByRole('button', { name: 'Run' }).click();
  if (!(await resultText()).includes('two')) throw new Error('Regex tester failed');
  await openTool('hash-generator'); await inputText('#utility-input', 'abc'); await page.getByRole('button', { name: 'Run' }).click();
  if ((await resultText()) !== 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad') throw new Error('SHA-256 generator returned an incorrect digest');
  await openTool('password-generator'); await page.getByRole('button', { name: 'Run' }).click();
  if ((await resultText()).length !== 20) throw new Error('Password generator returned the wrong default length');
  await openTool('lorem-ipsum'); await page.getByRole('button', { name: 'Run' }).click();
  if ((await resultText()).split(/\s+/).length !== 80) throw new Error('Lorem ipsum generator returned the wrong word count');

  await page.goto(`${origin}/tools/image-studio`);
  await page.locator('input[type="file"]').setInputFiles('test-assets/signature.jpg');
  await page.getByRole('button', { name: 'Create image' }).click();
  const imageOutput = page.locator('.media-export-result a'); await imageOutput.waitFor();
  const imageInfo = await imageOutput.evaluate(async link => { const blob = await (await fetch(link.href)).blob(); const bitmap = await createImageBitmap(blob); const result={ type:blob.type, size:blob.size, width:bitmap.width, height:bitmap.height }; bitmap.close(); return result; });
  if (imageInfo.width !== 1200 || imageInfo.height !== 500 || imageInfo.type !== 'image/jpeg' || !imageInfo.size) throw new Error(`Image studio export failed: ${JSON.stringify(imageInfo)}`);

  await page.goto(`${origin}/tools/video-trimmer`);
  const videoBytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas'); canvas.width=160; canvas.height=90; const ctx=canvas.getContext('2d');
    const audio=new AudioContext(), oscillator=audio.createOscillator(), gain=audio.createGain(), destination=audio.createMediaStreamDestination(); gain.gain.value=.04; oscillator.connect(gain).connect(destination); oscillator.start(); await audio.resume();
    const stream=canvas.captureStream(10); stream.addTrack(destination.stream.getAudioTracks()[0]); const recorder=new MediaRecorder(stream,{mimeType:'video/webm'}), chunks=[];
    recorder.ondataavailable=e=>e.data.size&&chunks.push(e.data); const done=new Promise(resolve=>recorder.onstop=resolve); recorder.start();
    let frame=0; const draw=()=>{ctx.fillStyle=frame++%2?'#f59e0b':'#2563eb';ctx.fillRect(0,0,160,90); if(frame<20)setTimeout(draw,100);else setTimeout(()=>recorder.stop(),150)}; draw(); await done; stream.getTracks().forEach(track=>track.stop()); oscillator.stop(); await audio.close();
    const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer()); let binary=''; for(let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000)); return btoa(binary);
  });
  await page.locator('input[type="file"]').setInputFiles({name:'sample.webm',mimeType:'video/webm',buffer:Buffer.from(videoBytes,'base64')});
  await page.locator('video').waitFor();
  await page.waitForFunction(() => Number(document.querySelector('video')?.duration) > 0);
  await page.locator('.video-meta').waitFor();
  const clipEnd = Math.min(1, await page.locator('video').evaluate(video => video.duration));
  await page.locator('.form-grid input').nth(1).fill(String(clipEnd));
  await page.getByRole('button', { name: 'Export selection' }).click();
  const videoOutput = page.locator('.media-export-result a'); await videoOutput.waitFor({ timeout: 15000 });
  const videoInfo = await videoOutput.evaluate(async link => { const blob=await (await fetch(link.href)).blob(); return {type:blob.type,size:blob.size}; });
  if (!videoInfo.type.startsWith('video/webm') || !videoInfo.size) throw new Error(`Video trim failed: ${JSON.stringify(videoInfo)}`);

  await page.goto(`${origin}/tools/audio-extractor`);
  await page.locator('input[type="file"]').setInputFiles({name:'source-with-audio.webm',mimeType:'video/webm',buffer:Buffer.from(videoBytes,'base64')});
  await page.locator('video').waitFor(); await page.waitForFunction(()=>Number(document.querySelector('video')?.duration)>0);
  await page.getByRole('button',{name:'Extract audio'}).click();
  const extracted=page.locator('.media-export-result a'); await extracted.waitFor({timeout:15000});
  const extractedInfo=await extracted.evaluate(async link=>{const blob=await(await fetch(link.href)).blob();return{type:blob.type,size:blob.size}});
  if(!extractedInfo.type.startsWith('audio/')||!extractedInfo.size)throw new Error(`Audio extraction failed: ${JSON.stringify(extractedInfo)}`);

  await page.setViewportSize({ width: 1280, height: 900 });
  await openTool('audio-editor');
  const audioInput = page.locator('input[type="file"]');
  await audioInput.setInputFiles([
    { name: 'tone-a.wav', mimeType: 'audio/wav', buffer: wavFixture(1, 440) },
    { name: 'tone-b.wav', mimeType: 'audio/wav', buffer: wavFixture(1, 660) },
  ]);
  await page.locator('.audio-waveform').waitFor();
  if (await page.locator('.audio-track-list li').count() !== 2) throw new Error('Audio upload did not add both tracks');
  await page.getByRole('button', { name: 'Play' }).click(); await page.getByRole('button', { name: 'Pause' }).waitFor(); await page.getByRole('button', { name: 'Pause' }).click();
  await page.locator('.audio-playback select').selectOption('2');
  await page.getByRole('button', { name: 'Trim selection' }).click();
  const trimLink = page.locator('.audio-export-result a[download="audio-trimmed.wav"]'); await trimLink.waitFor();
  const trimAudio = await trimLink.evaluate(async (link) => { const view = new DataView(await (await fetch(link.href)).arrayBuffer()); return { bytes: view.getUint32(40, true), sampleRate: view.getUint32(24, true), channels: view.getUint16(22, true), bits: view.getUint16(34, true) }; });
  const trimSeconds = trimAudio.bytes / (trimAudio.sampleRate * trimAudio.channels * trimAudio.bits / 8);
  if (trimAudio.bytes <= 0 || trimSeconds < .45 || trimSeconds > .55) throw new Error(`Audio speed export should be a 0.5 second 2x WAV clip, got ${trimSeconds}s (${JSON.stringify(trimAudio)})`);
  await page.getByRole('button', { name: 'Split selection in two' }).click(); await page.getByRole('link', { name: 'Download part 2' }).waitFor();
  await page.getByRole('button', { name: 'Merge files in order' }).click();
  await page.locator('.audio-export-result a[download="audio-merged.wav"]').waitFor();
  await audioInput.setInputFiles({ name: 'tone-with-silence.wav', mimeType: 'audio/wav', buffer: wavSilenceFixture() });
  await page.locator('.audio-track-list li').nth(2).locator('button').first().click();
  await page.locator('.audio-playback select').selectOption('1');
  await page.getByRole('button', { name: 'Remove silence' }).click();
  const silenceLink = page.locator('.audio-export-result a[download="audio-silence-removed.wav"]'); await silenceLink.waitFor();
  const compactedSeconds = await silenceLink.evaluate(async link => { const view = new DataView(await (await fetch(link.href)).arrayBuffer()); return view.getUint32(40, true) / (view.getUint32(24, true) * view.getUint16(22, true) * view.getUint16(34, true) / 8); });
  if (compactedSeconds >= 1.6 || compactedSeconds < .6) throw new Error(`Silence remover returned an unexpected duration: ${compactedSeconds}s`);
  await page.context().grantPermissions(['microphone'], { origin });
  await page.getByRole('button', { name: 'Record voice' }).click(); await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.audio-track-list li').length >= 4, { timeout: 10000 });
  if (pageErrors.length) throw new Error(`Browser errors: ${pageErrors.join('; ')}`);
  console.log(JSON.stringify({ menuSearchAndEscape: 'PASS', hoverCloseOnLeaveAndScroll: 'PASS', allToolsDirectoryLink: 'PASS', routesLoaded: linkedPaths.length, toolOperations: ['word counter', 'case conversion', 'duplicate lines', 'text compare', 'URL encode/decode', 'JSON format', 'Base64 encode/decode', 'UUID', 'timestamp', 'regex', 'SHA-256', 'password', 'lorem ipsum'], imageStudio: imageInfo, videoTrim: videoInfo, audioExtractor: extractedInfo, audio: ['multi-file upload', 'waveform', 'play/pause', 'trim WAV at selected speed', 'split', 'merge', `remove silence (${compactedSeconds.toFixed(2)}s result)`, 'microphone capture and decode'], mobile360NoOverflow: 'PASS', pageErrors }, null, 2));
} finally { await browser?.close(); server.kill(); }
