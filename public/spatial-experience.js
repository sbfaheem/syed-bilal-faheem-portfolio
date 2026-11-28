// Dependency-free 3D projection + pointer depth. Decorative geometry is never required to navigate.
const solutions = {
  ai: { code:'AI', color:'#7dd3fc', title:'AI appointment receptionist', copy:'Explore how an automated assistant can guide customer enquiries towards a booking.', href:'#ai-experience', label:'Try the demo ↗', shape:'orbit' },
  software: { code:'SAAS', color:'#c4b5fd', title:'Custom SaaS and enterprise platforms', copy:'Build a tailored digital product, CMS or business workflow around your requirements.', href:'/services', label:'Explore services ↗', shape:'cube' },
  data: { code:'BI', color:'#6ee7b7', title:'Business intelligence dashboards', copy:'Turn structured information into useful dashboards, reporting and decision support.', href:'/portfolio', label:'View portfolio ↗', shape:'bars' },
  video: { code:'MEDIA', color:'#fdba74', title:'Creative media and storytelling', copy:'Explore video editing, post-production and content support for your brand.', href:'/portfolio#media-work', label:'View media work ↗', shape:'orbit' }
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function initSpatialExperience(main) {
  if (!main) return ()=>{};
  const cleanup=[];
  const listen=(el,event,fn,opts)=>{ if(!el)return; el.addEventListener(event,fn,opts);cleanup.push(()=>el.removeEventListener(event,fn,opts)); };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover:hover) and (pointer:fine)');
  const paused=()=>reduced.matches||document.body.classList.contains('modern-motion-off');
  let active=null, pointerFrame=0, pending=null;
  const reset=()=>{ if(active){active.classList.remove('v3-depth-active');active.style.removeProperty('--v3-rx');active.style.removeProperty('--v3-ry');active=null;} pending=null; if(pointerFrame)cancelAnimationFrame(pointerFrame);pointerFrame=0; };
  const selector='[data-depth-stage],.home-featured-card,.enterprise-portfolio-card,.product-portfolio-card,.dashboard-card,.expertise-card,.service-card';
  listen(main,'pointermove',e=>{
    if(!fine.matches||paused()||e.pointerType==='touch'){reset();return;}
    const card=e.target instanceof Element?e.target.closest(selector):null;
    if(card!==active){reset();active=card;} if(!card)return;
    pending=[e.clientX,e.clientY]; if(pointerFrame)return;
    pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;if(!active||!pending||paused())return;const r=active.getBoundingClientRect();if(!r.width||!r.height)return;active.style.setProperty('--v3-rx',`${clamp((.5-(pending[1]-r.top)/r.height)*12,-6,6)}deg`);active.style.setProperty('--v3-ry',`${clamp(((pending[0]-r.left)/r.width-.5)*14,-7,7)}deg`);active.classList.add('v3-depth-active');});
  },{passive:true});
  listen(main,'pointerleave',reset);listen(main,'focusin',reset);listen(fine,'change',reset);
  const stage=main.querySelector('[data-goal-scene]'), canvas=stage?.querySelector('canvas'), buttons=[...main.querySelectorAll('[data-goal]')];
  const ctx=canvas?.getContext('2d'); let solution=solutions.ai, visible=false, raf=0, last=0, angle=.55, width=0,height=0,dpr=1;
  const draw=()=>{
    if(!ctx||!width||!height)return; ctx.clearRect(0,0,width,height);
    const scale=Math.min(width,height)*.36, cx=width/2,cy=height/2;
    // Rotate vertices around Y then X, and perspective-project from a virtual camera.
    const project=([x,y,z])=>{const a=angle,b=.43;let X=x*Math.cos(a)+z*Math.sin(a), Z=-x*Math.sin(a)+z*Math.cos(a);let Y=y*Math.cos(b)-Z*Math.sin(b); Z=y*Math.sin(b)+Z*Math.cos(b);const k=3.8/(3.8-Z);return [cx+X*k*scale,cy+Y*k*scale,Z];};
    const line=(a,b,opacity=.32)=>{const p=project(a),q=project(b);ctx.globalAlpha=opacity;ctx.strokeStyle=solution.color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();};
    const dot=(v,r=2)=>{const p=project(v);ctx.globalAlpha=clamp(.55+p[2]*.3,.25,1);ctx.fillStyle=solution.color;ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fill();};
    const box=(x,y,z,w,h,d)=>{let v=[];for(let i=0;i<8;i++)v.push([x+(i&1?w:0),y+(i&2?h:0),z+(i&4?d:0)]);for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit))line(v[i],v[i|bit],.65);v.forEach(p=>dot(p,1.8));};
    if(solution.shape==='cube'){box(-.72,-.72,-.72,1.44,1.44,1.44);box(-.42,-.42,-.42,.84,.84,.84);}
    else if(solution.shape==='bars'){[.55,.92,1.42].forEach((h,i)=>box(-.95+i*.66,.65-h,-.25,.38,h,.5));}
    else {for(let ring=0;ring<3;ring++){const points=[];for(let j=0;j<48;j++){const t=j*Math.PI/24, x=Math.cos(t)*1.1,y=Math.sin(t)*1.1;points.push(ring===0?[x,y,0]:ring===1?[x,0,y]:[0,x,y]);}points.forEach((p,j)=>{line(p,points[(j+1)%48],.43);if(j%8===0)dot(p,2.6);});}}
    ctx.globalAlpha=1;
  };
  const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;};
  const frame=t=>{raf=0;if(!visible||paused()||document.hidden)return; if(last)angle+=(Math.min(t-last,50)/1000)*.34;last=t;draw();raf=requestAnimationFrame(frame);};
  const sync=()=>{stop();reset();draw();if(ctx&&visible&&!paused()&&!document.hidden)raf=requestAnimationFrame(frame);};
  const resize=()=>{if(!ctx)return;const r=canvas.getBoundingClientRect();width=r.width;height=r.height;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();};
  if(stage&&buttons.length){
    const select=key=>{solution=solutions[key];if(!solution)return;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.goal===key)));stage.style.setProperty('--v3-accent',solution.color);stage.querySelector('.v3-scene-core').textContent=solution.code;stage.querySelector('[data-goal-title]').textContent=solution.title;stage.querySelector('[data-goal-copy]').textContent=solution.copy;const a=stage.querySelector('[data-goal-explore]');a.href=solution.href;a.textContent=solution.label;stage.querySelector('[data-goal-contact]').href=`/contact?category=${key}#project-form`;draw();};
    buttons.forEach(b=>listen(b,'click',()=>select(b.dataset.goal)));select('ai');
    if(ctx){resize();if('ResizeObserver'in window){const ro=new ResizeObserver(resize);ro.observe(canvas);cleanup.push(()=>ro.disconnect());}else listen(window,'resize',resize);
      if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();});io.observe(canvas);cleanup.push(()=>io.disconnect());}else {visible=false;draw();}
    }
  }
  const observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});cleanup.push(()=>observer.disconnect());
  listen(reduced,'change',sync);listen(document,'visibilitychange',sync);
  return ()=>{stop();reset();cleanup.forEach(fn=>fn());};
}
