import { useEffect, useRef, useState } from 'react';
import { AudioLines, Download, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

const copy = {
  en: { title:'Extract audio from video', intro:'Upload a video file you own or have permission to process. Save its audio track on this device.', choose:'Choose video', extract:'Extract audio', extracting:'Capturing audio…', download:'Download audio', reset:'Choose another video', unsupported:'Audio capture is not supported in this browser. Try recent Chrome or Edge.', noTrack:'No audio track was found in this video.', failed:'Could not extract this audio. Try a smaller MP4 or WebM file.', policy:'For YouTube or Instagram videos, use the platform’s official download/export option where available, then upload a file you are authorized to use. This tool does not download from social links or bypass platform controls.', local:'The file stays in your browser. Extraction runs at video playback speed.' },
  hi: { title:'वीडियो से ऑडियो निकालें', intro:'अपना या अनुमति वाला वीडियो अपलोड करें। उसका ऑडियो इसी डिवाइस पर सेव करें।', choose:'वीडियो चुनें', extract:'ऑडियो निकालें', extracting:'ऑडियो तैयार हो रहा है…', download:'ऑडियो डाउनलोड करें', reset:'दूसरा वीडियो चुनें', unsupported:'इस ब्राउज़र में ऑडियो कैप्चर उपलब्ध नहीं है। नया Chrome या Edge आज़माएँ।', noTrack:'इस वीडियो में ऑडियो ट्रैक नहीं मिला।', failed:'ऑडियो नहीं निकला। छोटी MP4 या WebM फाइल आज़माएँ।', policy:'YouTube या Instagram वीडियो के लिए, जहाँ उपलब्ध हो वहाँ प्लेटफ़ॉर्म का आधिकारिक डाउनलोड या एक्सपोर्ट विकल्प इस्तेमाल करें। यह टूल सोशल लिंक डाउनलोड नहीं करता और सुरक्षा पाबंदी को नहीं तोड़ता।', local:'फाइल ब्राउज़र में ही रहती है। प्रक्रिया वीडियो चलने की गति से होती है।' },
  mr: { title:'व्हिडिओतून ऑडिओ काढा', intro:'तुमचा किंवा वापरण्याची परवानगी असलेला व्हिडिओ अपलोड करा. त्यातील ऑडिओ याच डिव्हाइसवर सेव्ह करा.', choose:'व्हिडिओ निवडा', extract:'ऑडिओ काढा', extracting:'ऑडिओ तयार होत आहे…', download:'ऑडिओ डाउनलोड करा', reset:'दुसरा व्हिडिओ निवडा', unsupported:'या ब्राउझरमध्ये ऑडिओ कॅप्चर उपलब्ध नाही. नवीन Chrome किंवा Edge वापरून पाहा.', noTrack:'या व्हिडिओमध्ये ऑडिओ ट्रॅक सापडला नाही.', failed:'ऑडिओ काढता आला नाही. छोटी MP4 किंवा WebM फाईल वापरून पाहा.', policy:'YouTube किंवा Instagram व्हिडिओसाठी, उपलब्ध असल्यास प्लॅटफॉर्मचा अधिकृत डाउनलोड किंवा एक्सपोर्ट पर्याय वापरा. हे टूल सोशल लिंक डाउनलोड करत नाही किंवा संरक्षणाला बगल देत नाही.', local:'फाईल ब्राउझरमध्येच राहते. प्रक्रिया व्हिडिओच्या प्लेबॅक गतीने होते.' },
};

export default function AudioExtractor({ lang='en' }) {
  const t = copy[lang] || copy.en;
  const [file,setFile]=useState(null),[url,setUrl]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null);
  const picker=useRef(null),videoRef=useRef(null),recorderRef=useRef(null),stopTimer=useRef(null);
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);if(result?.url)URL.revokeObjectURL(result.url);clearTimeout(stopTimer.current);if(recorderRef.current?.state==='recording')recorderRef.current.stop()},[url,result]);
  function choose(files){const selected=files?.[0];if(!selected)return;if(selected.size>500*1024*1024){setError(t.failed);return}setFile(selected);setUrl(URL.createObjectURL(selected));setResult(null);setError('')}
  async function extract(){const video=videoRef.current;setError('');setResult(null);if(!video?.captureStream||!window.MediaRecorder){setError(t.unsupported);return}setBusy(true);
    try {
      video.pause(); if(video.readyState<2) await new Promise((resolve,reject)=>{video.addEventListener('loadeddata',resolve,{once:true});setTimeout(()=>reject(new Error('load')),10000)});
      video.currentTime=0; if(video.currentTime!==0) await new Promise(resolve=>video.addEventListener('seeked',resolve,{once:true}));
      const source=video.captureStream(),audioTracks=source.getAudioTracks();
      if(!audioTracks.length){source.getTracks().forEach(track=>track.stop());throw new Error('no-track')}
      const stream=new MediaStream(audioTracks),mimeType=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm','audio/ogg'].find(type=>MediaRecorder.isTypeSupported(type));
      if(!mimeType){source.getTracks().forEach(track=>track.stop());throw new Error('unsupported')}
      const recorder=new MediaRecorder(stream,{mimeType}),chunks=[];recorderRef.current=recorder;
      const finished=new Promise((resolve,reject)=>{recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};recorder.onerror=()=>reject(new Error('recording'));recorder.onstop=()=>{source.getTracks().forEach(track=>track.stop());resolve()}});
      recorder.start(300);await video.play();
      await new Promise(resolve=>{const stop=()=>{video.pause();if(recorder.state!=='inactive')recorder.stop();resolve()};const check=()=>{if(video.ended||video.currentTime>=video.duration)stop();else requestAnimationFrame(check)};check();stopTimer.current=setTimeout(stop,Math.min(video.duration+4,604)*1000)});
      await finished;clearTimeout(stopTimer.current);const blob=new Blob(chunks,{type:mimeType});if(!blob.size)throw new Error('empty');const extension=mimeType.includes('ogg')?'ogg':'webm';setResult({blob,url:URL.createObjectURL(blob),name:`${file.name.replace(/\.[^.]+$/,'')}-audio.${extension}`});
    } catch(cause){setError(cause.message==='no-track'?t.noTrack:cause.message==='unsupported'?t.unsupported:t.failed)} finally{setBusy(false);video?.pause()}
  }
  return <main className="container media-tool-page"><p className="crumb"><Link to="/tools">Tools</Link> / Audio</p><header className="media-tool-heading"><span className="tool-directory-icon"><AudioLines size={21}/></span><span className="eyebrow">Browser audio workspace</span><h1>{t.title}</h1><p>{t.intro}</p></header>
    <section className="card video-tool-workspace audio-extractor-workspace">{!file?<button className="audio-drop" type="button" onClick={()=>picker.current?.click()} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();choose(event.dataTransfer.files)}}><Upload size={28}/><strong>{t.choose}</strong><span>MP4 · WebM · MOV</span></button>:<><div className="video-preview"><video ref={videoRef} src={url} controls playsInline/></div><div className="video-meta"><strong>{file.name}</strong><span>{(file.size/1024/1024).toFixed(1)} MB</span></div><div className="media-tool-actions"><button className="primary btn btn-warning" onClick={extract} disabled={busy}>{busy?t.extracting:t.extract}</button><button className="btn btn-outline-secondary" onClick={()=>{setFile(null);setUrl('');setResult(null);setError('')}}>{t.reset}</button></div>{result&&<div className="media-export-result"><strong>{result.blob.type} · {(result.blob.size/1024).toFixed(0)} KB</strong><a className="primary btn btn-warning" href={result.url} download={result.name}><Download size={16}/>{t.download}</a></div>}</>}
      <input ref={picker} className="visually-hidden" type="file" accept="video/*,.mp4,.webm,.mov" onChange={event=>{choose(event.target.files);event.target.value=''}}/>{error&&<p className="error" role="alert">{error}</p>}
      <aside className="audio-extractor-note"><strong>{t.local}</strong><p>{t.policy}</p></aside>
    </section></main>;
}
