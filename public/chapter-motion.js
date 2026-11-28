import { chapterGeometry, projectChapter } from './chapter-geometry.js';
// A single shared scheduler for all chapter scenes. No continuous work offscreen.
export function initChapterMotion(root=document){
 const stages=[...root.querySelectorAll('[data-v7-scene]')]; if(!stages.length)return()=>{};
 const media=matchMedia('(prefers-reduced-motion: reduce)'), mobile=matchMedia('(max-width: 680px), (pointer: coarse)'), connection=navigator.connection;
 const paused=()=>media.matches||connection?.saveData||document.body.classList.contains('modern-motion-off')||document.hidden;
 let raf=0,last=0,elapsed=0,dead=false;const cleanup=[],visible=new Set();
 const listen=(el,event,fn,opts)=>{if(!el?.addEventListener)return;el.addEventListener(event,fn,opts);cleanup.push(()=>el.removeEventListener(event,fn,opts));};
 const scenes=stages.map((el,i)=>({el,i,canvas:el.querySelector('canvas'),geometry:chapterGeometry(el.dataset.v7Scene),x:0,y:0,tx:0,ty:0,w:0,h:0,ctx:null}));
 function size(s){const r=s.canvas.getBoundingClientRect();if(!r.width||!r.height)return false;let d=Math.min(devicePixelRatio||1,mobile.matches?1:1.5);let w=Math.round(r.width*d),h=Math.round(r.height*d);if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h;}s.w=r.width;s.h=r.height;s.ctx.setTransform(d,0,0,d,0,0);return true;}
 function draw(s){if(!s.ctx){try{s.ctx=s.canvas.getContext('2d');}catch{return false;}}if(!s.ctx||!size(s))return false;
 const {ctx,w,h}=s;ctx.clearRect(0,0,w,h);const rect=s.el.getBoundingClientRect();const scroll=Math.max(-1,Math.min(1,(innerHeight/2-(rect.top+rect.height/2))/Math.max(innerHeight/2,1)));s.x+=(s.tx-s.x)*.15;s.y+=(s.ty-s.y)*.15;
 const yaw=.55+elapsed*.25+s.x*.36+scroll*.22+s.i*.09,pitch=.24+s.y*.22;
 const shapes=projectChapter(s.geometry,w,h,yaw,pitch,Math.sin(elapsed*1.1+s.i)*3);
 for(const shape of shapes){ctx.beginPath();shape.p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(shape.type==='face'){ctx.closePath();ctx.fillStyle=shape.fill;ctx.globalAlpha=.91;ctx.fill();ctx.strokeStyle='#e2c7ff';ctx.globalAlpha=.25;ctx.lineWidth=.8;ctx.stroke();}else{ctx.strokeStyle=shape.fill;ctx.globalAlpha=.68;ctx.lineWidth=1.1;ctx.stroke();}}ctx.globalAlpha=1;return true;}
 const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;};
 function tick(t){raf=0;if(dead||!visible.size)return;if(paused()){for(const s of scenes)s.el.classList.remove('v7-rendered');return;}if(!last||t-last>=(mobile.matches?66:32)){elapsed+=last?Math.min(t-last,80)/1000:0;last=t;for(const s of visible){if(draw(s))s.el.classList.add('v7-rendered');}}raf=requestAnimationFrame(tick);}
 function sync(){if(dead)return;stop();if(paused()){for(const s of scenes)s.el.classList.remove('v7-rendered');return;}if(visible.size)raf=requestAnimationFrame(tick);}
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{for(const e of entries){const s=scenes.find(x=>x.el===e.target);if(!s)continue;if(e.isIntersecting)visible.add(s);else {visible.delete(s);s.el.classList.remove('v7-rendered');}}sync();},{threshold:0.05});scenes.forEach(s=>observer.observe(s.el));cleanup.push(()=>observer.disconnect());}
 for(const s of scenes){listen(s.el,'pointermove',e=>{if(paused()||e.pointerType==='touch')return;const r=s.el.getBoundingClientRect();s.tx=(e.clientX-r.left)/r.width-.5;s.ty=(e.clientY-r.top)/r.height-.5;},{passive:true});listen(s.el,'pointerleave',()=>{s.tx=s.ty=0;});}
 const mutation=new MutationObserver(sync);mutation.observe(document.body,{attributes:true,attributeFilter:['class']});cleanup.push(()=>mutation.disconnect());listen(media,'change',sync);listen(mobile,'change',sync);listen(connection,'change',sync);listen(document,'visibilitychange',sync);sync();
 return()=>{dead=true;stop();cleanup.forEach(fn=>fn());visible.clear();scenes.forEach(s=>{s.el.classList.remove('v7-rendered');s.canvas.width=1;s.canvas.height=1;});};
}
