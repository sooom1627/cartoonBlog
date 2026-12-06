import {useEffect,useRef,useState} from 'react'
import {gsap} from 'gsap'
import {cues,clamp,smooth} from './experience/story'
import type {CityEngine,Frame} from './experience/world'
import './App.css'
const lines=['戦う君の歌を、','戦わない奴らが笑うだろう。'],title=lines.join(''),finalChars=[...'ファイト！']
const fmt=(v:number)=>{const m=Math.floor(v*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function App(){
 const journey=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null),host=useRef<HTMLDivElement>(null),article=useRef<HTMLElement>(null),shutters=useRef<HTMLDivElement>(null),hint=useRef<HTMLButtonElement>(null),final=useRef<HTMLDivElement>(null),clock=useRef<HTMLDivElement>(null),bar=useRef<HTMLDivElement>(null)
 const voiceRefs=useRef(new Map<string,HTMLDivElement>()),engineRef=useRef<CityEngine|null>(null)
 const [failed,setFailed]=useState(false),[finished,setFinished]=useState(false)
 useEffect(()=>{
  let disposed=false,tl:gsap.core.Timeline|undefined,timeout:number|undefined,done=false,lastMinute=-1,lastFinal=false
  const mount=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const measure=()=>{const j=journey.current,s=stage.current;if(j&&s)engineRef.current?.setProgress(clamp(-j.getBoundingClientRect().top/Math.max(1,j.offsetHeight-s.clientHeight)))}
  function paint(f:Frame){
   if(disposed||!stage.current)return
   const p=f.progress,w=stage.current.clientWidth,h=stage.current.clientHeight
   stage.current.dataset.progress=p.toFixed(3);stage.current.dataset.phase=p<.46?'alley':p<.605?'opening':p<.66?'plaza':p<.885?'cheer':'final'
   for(const {cue,x,y,alpha} of f.voices){const el=voiceRefs.current.get(cue.id);if(!el)continue;const ew=el.offsetWidth,eh=el.offsetHeight,left=clamp(x-ew*.48,10,Math.max(10,w-ew-10)),top=clamp(y-eh-12,18,Math.max(18,h-eh-90));el.style.transform='translate3d('+left+'px,'+(top+(1-alpha)*12)+'px,0) scale('+(.88+.12*alpha)+')';el.style.opacity=String(alpha);el.style.visibility=alpha>.004?'visible':'hidden'}
   if(final.current){final.current.style.opacity=String(f.final);final.current.setAttribute('aria-hidden',String(f.final<.8));final.current.querySelectorAll<HTMLElement>('.final-char').forEach((el,i)=>{const k=smooth(.885+i*.009,.966+i*.005,p);el.style.opacity=String(k);el.style.transform='translate3d('+((i-2)*24*(1-k))+'px,'+((i%2?-1:1)*70*(1-k))+'px,0) rotate('+((i-2)*6*(1-k))+'deg) scale('+(.7+.3*k)+')'})}
   const isFinal=f.final>.95;if(lastFinal!==isFinal){lastFinal=isFinal;setFinished(isFinal)}
   if(hint.current){const a=done?1-smooth(.006,.075,p):0;hint.current.style.opacity=String(a);hint.current.style.pointerEvents=a>.7?'auto':'none';hint.current.disabled=a<.7}
   if(bar.current)bar.current.style.transform='scaleX('+p+')'
   if(clock.current){const m=Math.floor(f.hour*60);if(m!==lastMinute){lastMinute=m;const el=clock.current.querySelector('time');if(el)el.textContent=fmt(f.hour);clock.current.dataset.phase=f.hour>=6&&f.hour<18?'day':'night'}clock.current.style.opacity=String(smooth(.72,1,f.intro)*(1-smooth(.88,.97,p)))}
  }
  function begin(e:CityEngine){
   if(disposed||!article.current||!shutters.current)return
   const complete=()=>{if(disposed)return;e.setIntro(1);article.current!.style.display='none';shutters.current!.style.display='none';done=true;stage.current?.setAttribute('data-ready','true');measure()}
   const delay=Math.max(0,1.4-(performance.now()-mount)/1000)
   if(reduced){timeout=window.setTimeout(complete,delay*1000);return}
   const chars=article.current.querySelectorAll<HTMLElement>('.title-char'),bands=shutters.current.querySelectorAll<HTMLElement>('.shutter'),reveal={p:0}
   tl=gsap.timeline({delay,onComplete:complete})
   tl.to(article.current.querySelectorAll('.eyebrow,.article-meta'),{opacity:0,duration:.32},0)
   tl.to(chars,{x:(i:number)=>(i-10)*9,y:(i:number)=>Math.sin(i*1.7)*34,scale:1.16,duration:.47,stagger:.014,ease:'power2.inOut'},.09)
   tl.to(chars,{x:(i:number)=>(Math.sin(i*2.31)*.5+(i-10)*.015)*innerWidth,y:(i:number)=>Math.cos(i*1.61)*innerHeight*.48,rotation:(i:number)=>Math.sin(i*2.9)*72,opacity:0,scale:.45,duration:.83,stagger:.013,ease:'power3.inOut'},.52)
   tl.to(bands,{yPercent:(i:number)=>i%2?103:-103,duration:1.03,stagger:{amount:.32,from:'center'},ease:'power3.inOut'},.38)
   tl.to(reveal,{p:1,duration:1.36,ease:'power2.inOut',onUpdate:()=>e.setIntro(reveal.p)},1.12)
  }
  window.addEventListener('scroll',measure,{passive:true});window.addEventListener('resize',measure,{passive:true})
  ;(async()=>{try{const {CityEngine:Engine}=await import('./experience/world');if(disposed||!host.current)return;const e=new Engine(host.current,paint,reduced);engineRef.current=e;await e.init();if(disposed){e.destroy();return}measure();begin(e)}catch(error){console.error('City renderer failed',error);if(!disposed){engineRef.current?.destroy();engineRef.current=null;setFailed(true)}}})()
  return()=>{disposed=true;tl?.kill();if(timeout!==undefined)clearTimeout(timeout);window.removeEventListener('scroll',measure);window.removeEventListener('resize',measure);engineRef.current?.destroy();engineRef.current=null}
 },[])
 const scrollIntoStory=()=>{const j=journey.current,s=stage.current;if(j&&s)window.scrollTo({top:scrollY+j.getBoundingClientRect().top+(j.offsetHeight-s.clientHeight)*.155,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 return <main className="journey" ref={journey}>
  <div className="stage" ref={stage} data-ready="false" data-phase="intro">
   <div ref={host} className="city-stage" aria-hidden="true"/>
   <div className="voice-layer" aria-hidden="true">{cues.map(c=><div key={c.id} ref={el=>{if(el)voiceRefs.current.set(c.id,el);else voiceRefs.current.delete(c.id)}} className={'voice voice-'+c.kind}>{c.text}</div>)}</div>
   <div ref={final} className="finale" aria-hidden="true"><div className="final-word" aria-label="ファイト！">{finalChars.map((c,i)=><span key={i} className="final-char" aria-hidden="true">{c}</span>)}</div></div>
   <div className="clock-stamp" ref={clock} aria-hidden="true"><svg className="sun" viewBox="0 0 20 20"><circle cx="10" cy="10" r="3.4"/><path d="M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6 5 5m10 10 1.4 1.4M16.4 3.6 15 5M5 15l-1.4 1.4"/></svg><svg className="moon" viewBox="0 0 20 20"><path d="M14.8 13.7A7 7 0 0 1 6.2 5.1 7.4 7.4 0 1 0 14.8 13.7Z"/></svg><time/></div>
   <button className="scroll-hint" ref={hint} onClick={scrollIntoStory} disabled>スクロール<span aria-hidden="true"/></button><div className="progress-line" ref={bar} aria-hidden="true"/>
   <div className="shutters" ref={shutters} aria-hidden="true">{Array.from({length:14},(_,i)=><div className="shutter" key={i}/>)}</div>
   <article className="article" ref={article}><div className="article-inner"><div className="eyebrow">エッセイ</div><h1 aria-label={title}>{lines.map((line,i)=><span className="title-line" key={i}>{[...line].map((c,j)=><span className="title-char" key={j} aria-hidden="true">{c}</span>)}</span>)}</h1><div className="article-meta"><time dateTime="2026-12-06">2026年12月6日</time></div>{failed&&<div className="fallback"><p>この端末では街のアニメーションを表示できませんでした。</p><img src={import.meta.env.BASE_URL+'assets/plaza.webp'} alt="人々が集まる街の広場"/><strong>ファイト！</strong></div>}</div></article>
   <div className="sr-only"><p>街を歩き、人々からさまざまな言葉を聞きながら、広場へ向かう。</p><p role="status">{finished?'ファイト！':''}</p></div>
  </div>
 </main>
}
export default App
