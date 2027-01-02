// YouTube Studio, page « Contenu » (videos/upload): paste in javascript_tool, then `all(1)`, check, `all(12)`; read LOG.
// Fills each draft (title, description, thumbnail, not for kids, playlist), makes it public. About 40 s per video.
// Paste the code itself (the page refuses eval). Work in a tab that nobody clicks in; a hidden tab is slow:
// keep calling `await zz(43000);1` (one call at a time) while it runs. New playlists: order « Date d'ajout (plus anciens) ».
// SHA = last commit of the branch (thumbs/pub.json is written by pub.py). DONE = numbers to skip (already public).
window.SHA='5e57d33ffa0f5af34a8cb81c63e286c1723cd8d9';window.DONE=new Set(Array.from({length:62},(_,i)=>i+1));
window.zz=ms=>new Promise(r=>setTimeout(r,ms));window.vis=e=>e&&e.offsetParent!==null;
window.RAW='https://raw.githubusercontent.com/CoqueRojo/qcm-medecine-midterm/'+SHA+'/efm2/build/clips/yt/thumbs/';
window.PUB=await (await fetch(RAW+'pub.json')).json();
window.nz=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
window.LATER=new Set();window.LIST=n=>LATER.has(n)?[]:[PUB[n].pl]; // LATER = no playlist now (edited after); // plan.py: titles, playlist and order of the lessons
window.wf=async(f,ms=20000)=>{for(let t=0;t<ms;t+=250){const v=f();if(v)return v;await zz(250)}throw Error('wait '+f)};
window.LOG=[];
window.drafts=()=>[...document.querySelectorAll('ytcp-video-row')].map(r=>{const a=r.querySelector('#video-title');const b=[...r.querySelectorAll('ytcp-button,button')].find(b=>/Modifier le brouillon/.test(b.innerText));if(!a||!b)return null;const t=nz(a.innerText.replace(/(Semiology 1|Clinical Biochemistry|Physiology 2|Anatomy 3|Vital Functions|First Aid)\s*$/,''));const n=Object.keys(PUB).find(k=>+k>8&&nz((PUB[k].old||PUB[k].t).split('|')[0]).startsWith(t.slice(0,34))||nz(PUB[k].t)===nz(a.innerText));return {n:n&&+n,t:a.innerText,b}}).filter(Boolean);
window.one=async(x)=>{const n=x.n,P=PUB[n];x.b.click();
const D=await wf(()=>{const d=document.querySelector('ytcp-uploads-dialog');return d&&vis(d.querySelector('#description-textarea #textbox'))&&d.querySelector('#title-textarea #textbox').innerText.trim()&&d.querySelector('input#file-loader')&&d});await zz(4000);
const cur=D.querySelector('#title-textarea #textbox').innerText;if(nz(cur).slice(0,12)!==nz(x.t).slice(0,12))throw Error('other video '+cur);
const put=async(sel,txt)=>{const b=D.querySelector(sel);b.focus();await zz(200);const r=document.createRange();r.selectNodeContents(b);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('insertText',false,txt);await zz(500);b.blur();if(nz(b.innerText)!==nz(txt))throw Error('text '+sel)};
await put('#title-textarea #textbox',P.t);await put('#description-textarea #textbox',P.d);
const im=await fetch(RAW+'t'+n+'.jpg');if(!im.ok)throw Error('thumb '+n);const bl=await im.blob();const dt=new DataTransfer();dt.items.add(new File([bl],'t'+n+'.jpg',{type:'image/jpeg'}));const i=D.querySelector('input#file-loader');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));await zz(4000);
const k=D.querySelector('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]');k.click();await zz(500);
D.querySelector('ytcp-video-metadata-playlists ytcp-dropdown-trigger').click();
const g=await wf(()=>{const g=document.querySelector('ytcp-playlist-dialog');return g&&/First Aid/.test(g.innerText)&&g});await zz(700);
if(LIST(n).length)for(const nm of LIST(n)){const row=[...g.querySelectorAll('label[id^=checkbox-item]')].find(e=>e.innerText.trim()===nm);const c=row&&row.querySelector('ytcp-checkbox-lit');if(!c)throw Error('playlist '+nm);c.click();await zz(500)}
[...g.querySelectorAll('ytcp-button')].find(b=>vis(b)&&b.innerText.trim()==='OK').click();await zz(1500);
const pl=D.querySelector('ytcp-video-metadata-playlists').innerText.replace(/\s+/g,' ').slice(-40);
if(LIST(n).length&&!pl.includes(LIST(n)[0]))throw Error('pl '+pl);
for(let j=0;j<3;j++){D.querySelector('#next-button').click();await zz(2500)}
const r=D.querySelector('tp-yt-paper-radio-button[name="PUBLIC"]');r.click();await zz(1200);
if(r.getAttribute('aria-checked')!=='true'||k.getAttribute('aria-checked')!=='true')throw Error('radio');
const link=(D.querySelector('.video-url-fadeable a, ytcp-video-info a')||{}).href;
const b=D.querySelector('#done-button');if(b.innerText.trim()!=='Publier')throw Error('btn '+b.innerText);b.click();
const sh=await wf(()=>[...document.querySelectorAll('ytcp-video-share-dialog, ytcp-uploads-still-processing-dialog, ytcp-prechecks-warning-dialog')].find(e=>/Vidéo mise en ligne|traitement|Vérification|vérification/.test(e.innerText)),30000);await zz(800);
LOG.push([n,link,pl,sh.innerText.replace(/\s+/g,' ').slice(0,60)]);const f=[...sh.querySelectorAll('ytcp-button')].find(b=>b.innerText.trim()==='Fermer');if(!f)throw Error('close');f.click();await zz(4000)};
window.drafts2=()=>drafts().filter(d=>d.n&&!DONE.has(d.n)).sort((a,b)=>PUB[a.n].o-PUB[b.n].o);
window.all=async(max)=>{try{for(let q=0;q<max;q++){const x=drafts2()[0];if(!x)break;LOG.push('start '+x.n);await one(x);DONE.add(x.n)}LOG.push('END')}catch(e){LOG.push('ERR '+e.message)}};
// Public videos: new title, and out of every playlist then into the right one, at the end (order = date added). `edits([24,23,...])`
window.save=async()=>{const s=[...document.querySelectorAll('ytcp-button')].find(b=>vis(b)&&b.innerText.trim()==='Enregistrer');if(s.hasAttribute('disabled'))return 0;s.click();await wf(()=>s.hasAttribute('disabled'),20000);await zz(2500);return 1};
window.lists=async(want)=>{document.querySelector('ytcp-video-metadata-playlists ytcp-dropdown-trigger').click();const g=await wf(()=>{const g=document.querySelector('ytcp-playlist-dialog');return g&&vis(g.querySelector('ytcp-checkbox-lit'))&&/First Aid/.test(g.innerText)&&g});await zz(900);let ch=0,seen=0;
for(const li of g.querySelectorAll('label[id^=checkbox-item]')){const c=li.querySelector('ytcp-checkbox-lit');if(!c)continue;const on=c.hasAttribute('checked')||c.getAttribute('aria-checked')==='true'||!!li.querySelector('[aria-checked=true]');const w=want.includes(li.innerText.trim());if(w)seen++;if(on!==w){c.click();ch++;await zz(400)}}
if(seen!==want.length)throw Error('playlist '+want);[...g.querySelectorAll('ytcp-button')].find(b=>vis(b)&&b.innerText.trim()==='OK').click();await zz(1200);return ch};
window.edit=async(n)=>{const find=()=>[...document.querySelectorAll('ytcp-video-row')].find(r=>{const t=nz(r.querySelector('#video-title').innerText);return !/Modifier le brouillon/.test(r.innerText)&&(t===nz(PUB[n].t)||t===nz(PUB[n].old||'')||(PUB[n].alt&&t===nz(PUB[n].alt)))});const r=await wf(find);r.querySelector('a#video-title').click();
const T=await wf(()=>{const t=document.querySelector('ytcp-video-metadata-editor #title-textarea #textbox');return vis(t)&&t.innerText.trim()&&vis(document.querySelector('ytcp-video-metadata-playlists'))&&t});await zz(3500);
if(nz(T.innerText)!==nz(PUB[n].t)){T.focus();await zz(200);const q=document.createRange();q.selectNodeContents(T);const s=getSelection();s.removeAllRanges();s.addRange(q);document.execCommand('insertText',false,PUB[n].t);await zz(500);T.blur();if(nz(T.innerText)!==nz(PUB[n].t))throw Error('title')}
const a=await lists([]);await save();const b=await lists([PUB[n].pl]);await save();LOG.push([n,T.innerText.slice(0,30),a,b,document.querySelector('ytcp-video-metadata-playlists').innerText]);
document.querySelector('ytcp-navigation-drawer #back-button, #back-button').click();await wf(find);await zz(2000)};
window.edits=async(v)=>{try{for(const n of v){LOG.push('edit '+n);await edit(n)}LOG.push('END')}catch(e){LOG.push('ERR '+e.message)}};
JSON.stringify(drafts2().map(d=>[d.n,d.t]))
