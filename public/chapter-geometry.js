// Original procedural 3D geometry; used by the live renderer and static SVG generator.
const TAU=Math.PI*2;
const colors=['#ad79ff','#7549bc','#e7d4ff','#44306e','#c09aff'];
const mix=(hex,m)=>{const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*m))).toString(16).padStart(2,'0')).join('');};
export function chapterGeometry(kind){
 const faces=[],lines=[],dots=[];
 const poly=(v,c=0)=>faces.push({v,c:colors[c%colors.length]});
 const line=(a,b,c=0)=>lines.push({a,b,c:colors[c%colors.length]});
 const cube=(x,y,z,w,h,d,c=0)=>{const v=Array.from({length:8},(_,i)=>[x+(i&1?w:0),y+(i&2?h:0),z+(i&4?d:0)]);for(const f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])poly(f.map(i=>v[i]),c);};
 const ring=(r,tilt=0,center=[0,0,0],c=0)=>{const v=Array.from({length:48},(_,i)=>{let a=i*TAU/48;return[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)*Math.cos(tilt),center[2]+r*Math.sin(a)*Math.sin(tilt)]});v.forEach((p,i)=>line(p,v[(i+1)%v.length],c));};
 const gem=(x,y,z,r,c=0)=>{let top=[x,y+r,z],bot=[x,y-r,z],v=Array.from({length:6},(_,i)=>[x+r*.76*Math.cos(i*TAU/6),y,z+r*.76*Math.sin(i*TAU/6)]);v.forEach((p,i)=>{poly([top,p,v[(i+1)%6]],c);poly([bot,v[(i+1)%6],p],c+1);});};
 const nodes=(count=8)=>Array.from({length:count},(_,i)=>{let a=i*2.399963,b=Math.acos(1-2*(i+.5)/count);return [1.5*Math.sin(b)*Math.cos(a),1.15*Math.cos(b),1.2*Math.sin(b)*Math.sin(a)]});
 switch(kind){
 case 'metrics': case 'analytics': [0.6,1.1,1.55,1.0,2.1].forEach((h,i)=>cube(-1.7+i*.69,-1,-.35,.42,h,.7,i));ring(1.95,Math.PI/2,[0,-1.04,0],1);break;
 case 'ai': {const v=nodes(12);gem(0,0,0,.47,2);v.forEach((p,i)=>{gem(...p,.15,i%3);line([0,0,0],p,0);line(p,v[(i+3)%v.length],1);});ring(1.8,.8,[0,0,0],2);break;}
 case 'network': {let v=nodes(14);v.forEach((p,i)=>{gem(...p,.17,i%3);line(p,v[(i+1)%v.length],0);line(p,v[(i+5)%v.length],1);});break;}
 case 'identity': gem(0,0,0,1.02,0);ring(1.52,.5,[0,0,0],2);ring(1.52,1.5,[0,0,0],1);break;
 case 'architecture': case 'enterprise': for(let i=0;i<4;i++){cube(-1.65+i*.86,-.95,-.58,.64,.7+i*.33,1.16,i);};line([-1.8,-1.02,0],[1.9,-1.02,0],2);break;
 case 'projects': case 'product': case 'portfolio': for(let i=0;i<3;i++){const x=-1.35+i*.45,y=-.82+i*.35,z=-.62+i*.64;cube(x,y,z,2.02,1.13,.09,i);for(let j=0;j<3;j++)line([x+.19,y+.29+j*.18,z+.1],[x+1.72-j*.28,y+.29+j*.18,z+.1],2);}break;
 case 'services': for(let i=0;i<4;i++){const a=i*TAU/4;let x=Math.cos(a)*1.02,z=Math.sin(a)*1.02;cube(x-.36,-.43,z-.36,.72,.86,.72,i);line([0,0,0],[x,0,z],2);}gem(0,0,0,.37,2);break;
 case 'journey': case 'approach': {let prev;for(let i=0;i<7;i++){let p=[-1.8+i*.59,-.75+i*.25,.5*Math.sin(i*1.6)];cube(p[0]-.19,p[1]-.14,p[2]-.25,.38,.28,.5,i);if(prev)line(prev,p,2);prev=p;}break;}
 case 'credentials': case 'awards': {gem(0,.05,0,1.15,2);for(let i=0;i<3;i++)ring(1.28+i*.19,i*.55+.3,[0,0,0],i);cube(-.58,-1.18,-.58,1.16,.18,1.16,1);break;}
 case 'media': {for(let i=0;i<4;i++){let x=-1.35+i*.73;cube(x,-.72,-.38,.56,1.44,.1,i);poly([[x+.13,-.21,-.27],[x+.13,.21,-.27],[x+.43,0,-.27]],2);}ring(1.82,1.4,[0,-.5,0],1);break;}
 case 'questions': for(let i=0;i<3;i++){let y=-.72+i*.63;cube(-1.28,y,-.36+i*.26,2.56,.36,.12,i);line([-.96,y+.18,-.22+i*.26],[.52,y+.18,-.22+i*.26],2);gem(.92,y+.18,-.18+i*.26,.09,2);}break;
 case 'contact': case 'footer': {for(let i=0;i<3;i++){ring(1.05+i*.27,.25+i*.62,[0,0,0],i);}gem(0,0,0,.55,2);for(let i=0;i<5;i++){let a=i*TAU/5;let p=[1.72*Math.cos(a),.4*Math.sin(a*2),1.72*Math.sin(a)];gem(...p,.11,i);line([0,0,0],p,1);}break;}
 case 'philosophy': {for(let i=0;i<3;i++)ring(.72+i*.45,.5+i*.48,[0,0,0],i);gem(0,0,0,.72,1);break;}
 default: {gem(0,0,0,.72,0);ring(1.6,.4,[0,0,0],2);ring(1.45,1.3,[0,0,0],1);}
 }
 return {faces,lines,dots};
}
export function projectChapter(geometry,width,height,yaw=.65,pitch=.27,offset=0){
 const scale=Math.min(width*.22,height*.34),cx=width*.5,cy=height*.5;
 const rotate=([x,y,z])=>{let X=x*Math.cos(yaw)+z*Math.sin(yaw),Z=-x*Math.sin(yaw)+z*Math.cos(yaw);return [X,y*Math.cos(pitch)-Z*Math.sin(pitch),y*Math.sin(pitch)+Z*Math.cos(pitch)];};
 const project=([x,y,z])=>{let k=6/(6-z);return [cx+x*k*scale,cy-y*k*scale+offset,z];};
 const face=({v,c})=>{let r=v.map(rotate),p=r.map(project);let a=r[0],b=r[1],d=r[2],u=b.map((n,i)=>n-a[i]),w=d.map((n,i)=>n-a[i]);let normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],len=Math.hypot(...normal)||1;let light=.55+.55*Math.abs((normal[0]*-.3+normal[1]*.55+normal[2]*.65)/len);return {p,fill:mix(c,light),depth:r.reduce((s,v)=>s+v[2],0)/r.length};};
 const drawables=[...geometry.faces.map(f=>({type:'face',...face(f)})),...geometry.lines.map(l=>{const a=project(rotate(l.a)),b=project(rotate(l.b));return {type:'line',p:[a,b],fill:l.c,depth:(a[2]+b[2])/2};})];
 return drawables.sort((a,b)=>a.depth-b.depth);
}
