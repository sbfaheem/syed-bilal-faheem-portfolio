import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chapterGeometry, projectChapter } from '../public/chapter-geometry.js';
const manifest=JSON.parse(await readFile(new URL('./v7-chapters.json',import.meta.url),'utf8'));
const dir=new URL('../public/assets/chapters/',import.meta.url);await mkdir(dir,{recursive:true});
for(const kind of new Set(Object.values(manifest).flat())){
 const shapes=projectChapter(chapterGeometry(kind),440,180,.65,.27);
 const art=shapes.map(s=>{const p=s.p.map(v=>v.slice(0,2).map(n=>n.toFixed(2)).join(',')).join(' ');return s.type==='face'?`<polygon points="${p}" fill="${s.fill}" fill-opacity=".91" stroke="#e2c7ff" stroke-opacity=".25" stroke-width=".8"/>`:`<polyline points="${p}" fill="none" stroke="${s.fill}" stroke-opacity=".68" stroke-width="1.1"/>`;}).join('');
 await writeFile(new URL(`${kind}.svg`,dir),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 180" width="440" height="180">${art}</svg>\n`);
}
