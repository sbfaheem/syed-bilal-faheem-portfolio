// Original procedural energy filaments. No external media, textures or services.
export function initVioletExperience(main) {
  if (!main) return () => {};
  const removers = [], motion = matchMedia('(prefers-reduced-motion: reduce)');
  const listen = (target, event, fn, opts) => { target?.addEventListener(event, fn, opts); removers.push(() => target?.removeEventListener(event, fn, opts)); };
  const paused = () => motion.matches || document.body.classList.contains('modern-motion-off');
  const canvas = main.querySelector('[data-v4-orb]');
  const ctx = canvas?.getContext('2d');
  let raf=0, visible=false, w=0,h=0, t=0,last=0, aimX=0,aimY=0, rx=0,ry=0;
  const draw = () => {
    if (!ctx || !w || !h) return;
    ctx.clearRect(0,0,w,h);
    const scale=Math.min(w,h)*.31, cx=w/2,cy=h/2;
    const gradient=ctx.createRadialGradient(cx,cy,scale*.15,cx,cy,scale*1.65);
    gradient.addColorStop(0,'rgba(101,36,190,.12)');gradient.addColorStop(.62,'rgba(118,37,220,.10)');gradient.addColorStop(1,'rgba(31,5,60,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    const project=(x,y,z)=>{const a=t*.17+ry,b=.32+rx;const X=x*Math.cos(a)+z*Math.sin(a);let Z=-x*Math.sin(a)+z*Math.cos(a);const Y=y*Math.cos(b)-Z*Math.sin(b);Z=y*Math.sin(b)+Z*Math.cos(b);const k=4.8/(4.8-Z);return [cx+X*k*scale,cy+Y*k*scale,Z];};
    ctx.globalCompositeOperation='lighter';
    const count=w<440?12:20;
    for(let j=0;j<count;j++){
      const tilt=j*2.39996, phase=j*.71, points=[];
      for(let i=0;i<=90;i++){
        const a=i*Math.PI*2/90;
        const bend=.16*Math.sin(3*a+phase+t*.75)+.075*Math.sin(7*a-phase-t*.43);
        const r=1+.075*Math.cos(4*a+phase+t*.6);
        const x=r*Math.cos(a), y=r*Math.sin(a), z=bend;
        const Y=y*Math.cos(tilt)-z*Math.sin(tilt), Z=y*Math.sin(tilt)+z*Math.cos(tilt);
        const yaw=phase*.8;
        points.push(project(x*Math.cos(yaw)+Z*Math.sin(yaw),Y,-x*Math.sin(yaw)+Z*Math.cos(yaw)));
      }
      const path=()=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));};
      path();ctx.strokeStyle='rgba(133,46,235,.12)';ctx.lineWidth=7;ctx.stroke();
      path();ctx.strokeStyle=j%3===0?'rgba(225,167,255,.42)':'rgba(157,78,255,.28)';ctx.lineWidth=1.15;ctx.stroke();
      const p=points[(j*13+Math.floor(t*16))%90];ctx.fillStyle='rgba(238,207,255,.8)';ctx.beginPath();ctx.arc(p[0],p[1],1.6,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';
  };
  const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;};
  const frame=now=>{raf=0;if(!visible||paused()||document.hidden)return;if(last)t+=Math.min(now-last,50)/1000;last=now;rx+=(aimX-rx)*.045;ry+=(aimY-ry)*.045;draw();raf=requestAnimationFrame(frame);};
  const sync=()=>{stop();if(!canvas||!ctx)return;canvas.classList.toggle('v4-orb-active',!paused()&&visible);if(!paused()&&visible&&!document.hidden){draw();raf=requestAnimationFrame(frame);}};
  const resize=()=>{if(!ctx)return;const r=canvas.getBoundingClientRect();w=r.width;h=r.height;const d=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);draw();};
  if(ctx){resize();if('ResizeObserver'in window){const ro=new ResizeObserver(resize);ro.observe(canvas);removers.push(()=>ro.disconnect());}else listen(window,'resize',resize);
    if('IntersectionObserver'in window){const io=new IntersectionObserver(e=>{visible=e.some(x=>x.isIntersecting);sync();});io.observe(canvas);removers.push(()=>io.disconnect());}
    const area=canvas.parentElement;listen(area,'pointermove',e=>{if(e.pointerType==='touch'||paused())return;const r=area.getBoundingClientRect();aimY=((e.clientX-r.left)/r.width-.5)*.65;aimX=((e.clientY-r.top)/r.height-.5)*.65;},{passive:true});listen(area,'pointerleave',()=>{aimX=aimY=0;});
  }
  const selectors='.project-visual,.enterprise-thumbnail,.dashboard-image-wrap,.media-placeholder,.v4-product-visual';
  // Only animate existing image elements or locally authored illustrations. No remote media is fetched by this controller.
  const observed=new WeakSet();
  const previewObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{entries.forEach(({target,isIntersecting})=>{if(!isIntersecting)return;if(!paused())target.classList.add('v4-preview-enter');previewObserver.unobserve(target);});},{threshold:.45}):null;
  if(previewObserver)removers.push(()=>previewObserver.disconnect());
  const decorate=()=>{main.querySelectorAll(selectors).forEach(el=>{if(!el.querySelector('img'))return;el.classList.add('v4-motion-preview');if(!observed.has(el)){observed.add(el);previewObserver?.observe(el);}});};
  decorate();listen(window,'portfolio:cms-ready',decorate);
  const observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});removers.push(()=>observer.disconnect());
  listen(motion,'change',sync);listen(document,'visibilitychange',sync);
  return ()=>{stop();removers.forEach(fn=>fn());canvas?.classList.remove('v4-orb-active');};
}
