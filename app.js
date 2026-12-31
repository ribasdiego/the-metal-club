"use strict";
/* The Metal Club 2.0. Sem servidor: o estado fica no aparelho; o audio vem do Deezer. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- catalogo ---------- */
const bands=CATALOG.bands, STY=CATALOG.styles, band={}, album={}, track={};
bands.forEach(b=>{band[b.id]=b;b.al=b.albums.map(([id,t,c,k,tr])=>{const a=album[id]={id:String(id),t,c,k,b,tr:[]};a.tr=tr.map(([i,n])=>track[i]=track[i]||{id:String(i),t:n,a,b});return a;});b.hits=b.top.map(([i])=>track[i]).filter(Boolean);});
const img=(c,s=500)=>`https://cdn-images.dzcdn.net/images/cover/${c}/${s}x${s}-000000-80-0-0.jpg`;
const pic=(b,s=500)=>`https://cdn-images.dzcdn.net/images/artist/${b.pic}/${s}x${s}-000000-80-0-0.jpg`;
const crest=s=>"img/"+s.toLowerCase().replace(" & ","-").replaceAll(" ","-")+".png";

/* ---------- recomendador: cosseno sobre tags com IDF, Rocchio, MMR e desconto de popularidade ---------- */
const tagset=b=>[...b.tags,"style:"+b.style,"sub:"+b.sub], df={}, IDF={}, BV={};
bands.forEach(b=>new Set(tagset(b)).forEach(x=>df[x]=(df[x]||0)+1));
Object.keys(df).forEach(x=>IDF[x]=Math.log(1+bands.length/df[x]));
const norm=v=>{let s=0;for(const k in v)s+=v[k]*v[k];s=Math.sqrt(s)||1;for(const k in v)v[k]/=s;return v;};
const dot=(a,b)=>{let s=0;for(const k in a)if(b[k])s+=a[k]*b[k];return s;};
bands.forEach(b=>{const v={};tagset(b).forEach(x=>v[x]=IDF[x]);BV[b.id]=norm(v);});
/* afinidade relativa: a banda mais proxima do perfil vale 99% */
const match=b=>Math.max(0,Math.round(dot(S.profile,BV[b.id])/(Math.max(...bands.map(x=>dot(S.profile,BV[x.id])))||1)*99));
const near=(b,n)=>bands.filter(x=>x!==b).map(x=>({x,s:dot(BV[b.id],BV[x.id])})).sort((a,c)=>c.s-a.s).slice(0,n).map(o=>o.x);
function learn(b,w){for(const k in BV[b.id])S.profile[k]=(S.profile[k]||0)+BV[b.id][k]*w;norm(S.profile);save();}
const seen=t=>S.liked.includes(t.id)||S.skip[t.id]||S.rate[t.id]!=null||S.heard[t.id];
const adj=b=>dot(S.profile,BV[b.id])-.18*(b.pop-1)/4;
function forYou(n,used=new Set()){
  const pool=[];bands.forEach(b=>{if(!S.seeds.includes(b.id))b.hits.forEach(t=>{if(!seen(t)&&!used.has(t.id))pool.push({t,s:adj(b)});});});
  pool.sort((a,b)=>b.s-a.s);const known=new Set(S.seeds.map(i=>band[i].style)),far=pool.filter(x=>!known.has(x.t.b.style)),c=pool.slice(0,60),out=[];
  while(out.length<n&&c.length){let bi=0,bs=-9;c.forEach((x,i)=>{let m=0,same=0;out.forEach(o=>{m=Math.max(m,dot(BV[x.t.b.id],BV[o.t.b.id]));if(o.t.b===x.t.b)same=.5;});const s=x.s-.35*m-same;if(s>bs){bs=s;bi=i;}});out.push(c.splice(bi,1)[0]);}
  if(out.length>4&&far.length){const x=far[Math.floor(Math.random()*Math.min(12,far.length))];if(!out.includes(x))out[out.length-1]={...x,far:1};}
  return out;}

/* ---------- estado ---------- */
const KEY="tmc3", fresh=()=>({seeds:[],profile:{},rate:{},liked:[],albums:[],stamps:{},heard:{},skip:{},notes:{},shows:[],elo:{},picks:{},lineup:null,recent:[],club:STY[0],lang:null});
let S=fresh();try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&Array.isArray(o.seeds))S=Object.assign(S,o);}catch(e){}
S.seeds=S.seeds.filter(i=>band[i]);["liked","recent"].forEach(k=>S[k]=S[k].filter(i=>track[i]));S.albums=S.albums.filter(i=>album[i]);
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
const LG=["pt","en","es"];let li=Math.max(0,LG.indexOf(S.lang||(navigator.language||"pt").slice(0,2).toLowerCase()));if(!S.lang&&!LG.includes((navigator.language||"pt").slice(0,2).toLowerCase()))li=1;
const L=(...a)=>a[li]??a[0];
const langTag=()=>["pt-BR","en","es"][li];document.documentElement.lang=langTag();
const nf=n=>Number(n).toLocaleString(langTag(),{minimumFractionDigits:1,maximumFractionDigits:1});
const PT={aggressive:["agressivo","aggressive","agresivo"],melodic:["melódico","melodic","melódico"],heavy:["pesado","heavy","pesado"],dark:["sombrio","dark","oscuro"],epic:["épico","epic","épico"],modern:["moderno","modern","moderno"],progressive:["progressivo","progressive","progresivo"],atmospheric:["atmosférico","atmospheric","atmosférico"],hardrock:["hard rock"],classic:["clássico","classic","clásico"],virtuoso:["virtuoso"],gothic:["gótico","gothic","gótico"],technical:["técnico","technical","técnico"],instrumental:["instrumental"],melancholic:["melancólico","melancholic","melancólico"],traditional:["tradicional","traditional","tradicional"],bluesy:["blues"],femalevocals:["vocal feminino","female vocals","voz femenina"],speed:["veloz","fast","veloz"],symphonic:["sinfônico","symphonic","sinfónico"],keyboard:["teclados","keyboards","teclados"]};
const tagTx=x=>{x=x.replace(/^(sub|style):/,"");const m=x.match(/^era(?:20)?(\d0)s$/);return m?L("anos ","the ","años ")+m[1]+L("","s",""):PT[x]?L(...PT[x]):x;};
const why=t=>{const top=Object.entries(S.profile).filter(([k])=>!k.startsWith("style:")).sort((a,b)=>b[1]-a[1]).slice(0,7).map(x=>x[0]),w=tagset(t.b).filter(x=>top.includes(x)).slice(0,2).map(tagTx);return w.length?L("Porque você curte ","Because you like ","Porque te gusta ")+w.join(L(" e "," and "," y ")):t.b.style;};

/* ---------- icones ---------- */
const P={home:"M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",feed:"M5 3h14v18H5zM10 9l5 3-5 3z",club:"M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M16 3a4 4 0 0 1 0 8M18 14c3 1 4 4 4 7",show:"M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 7v12",col:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",heart:"M12 21S3 15 3 8.500A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.500C21 15 12 21 12 21z",share:"M12 15V3M7 8l5-5 5 5M5 13v8h14v-8",plus:"M12 5v14M5 12h14",check:"M5 12l5 5L20 7",search:"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",back:"M15 4l-8 8 8 8",down:"M4 8l8 8 8-8",stamp:"M5 4h14v12H5zM5 20h14M9 8h6v4H9z",x:"M5 5l14 14M19 5L5 19",gear:"M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6",ext:"M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"};
const F={play:"M7 3l14 9-14 9z",pause:"M6 4h4v16H6zM14 4h4v16h-4z",next:"M4 4l11 8-11 8zM17 4h3v16h-3z",prev:"M20 4L9 12l11 8zM4 4h3v16H4z",pick:"M12 3C17 3 21 4 21 7c0 6-6 14-9 14S3 13 3 7c0-3 4-4 9-4z",eq:"M4 11h3v9H4zM10.500 4h3v16h-3zM17 8h3v12h-3z"};
const ic=(n,s=24,f)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" ${F[n]?'fill="currentColor"':`fill="${f?"currentColor":"none"}" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"`}><path d="${P[n]||F[n]}"/></svg>`;
const pick=v=>`<span class="pick${v==null?" no":""}">${ic("pick")}<b>${v==null?"+":nf(v)}</b></span>`;
const cv=(c,s=250)=>`<img class="cv" alt="" loading="lazy" decoding="async" src="${img(c,s)}">`;

/* ---------- audio ---------- */
const au=$("#audio"), pv={};let q=[],qi=-1,cur=null,loading=false,unlocked=false,ask=0,fails=0,jn=0;
const SIL="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
function jsonp(u){return new Promise(res=>{const cb="__dz"+(jn++),s=document.createElement("script");let d=0;const end=v=>{if(d)return;d=1;s.remove();window[cb]=()=>{};res(v);};window[cb]=end;s.onerror=()=>end(null);s.src=u+(u.includes("?")?"&":"?")+"output=jsonp&callback="+cb;document.head.append(s);setTimeout(()=>end(null),8000);});}
/* os links de previa vencem em cerca de 15 minutos: guardar por 8 */
function preview(t){const c=pv[t.id];if(c&&Date.now()-c.at<48e4)return c.p;const e=pv[t.id]={at:Date.now(),p:jsonp("https://api.deezer.com/track/"+t.id).then(async d=>{if(d&&d.preview)return d.preview;
   if(!d||(d.error&&d.error.code===4)){delete pv[t.id];return null;}
   const r=await jsonp("https://api.deezer.com/search?q="+encodeURIComponent(`artist:"${t.b.name}" track:"${t.t}"`)+"&limit=5"),h=r&&r.data&&r.data.find(x=>x.preview&&x.artist&&String(x.artist.id)===String(t.b.dz));return h?h.preview:null;})};return e.p;}
function unlock(){if(unlocked)return;unlocked=true;au.src=SIL;const p=au.play();if(p)p.catch(()=>{});}
async function playAt(i,list){
  if(list)q=list.slice();if(i<0||i>=q.length){stop();return;}
  unlock();qi=i;cur=q[i];loading=true;const me=++ask,t=cur;paint();
  const u=await preview(t);if(me!==ask)return;
  if(!u){loading=false;if(++fails<4&&qi+1<q.length){toast(L("Sem prévia desta faixa, pulei para a próxima","No preview for this track, skipping","Sin avance de este tema, paso al siguiente"));return playAt(qi+1);}fails=0;stop();toast(L("O Deezer não respondeu. Tente de novo.","Deezer did not answer. Try again.","Deezer no respondió. Inténtalo de nuevo."));return;}
  au.src=u;try{await au.play();if(me!==ask)return;fails=0;}catch(e){if(me!==ask)return;loading=false;paint();if(e.name!=="AbortError")toast(L("Toque no play para ouvir","Tap play to listen","Toca play para escuchar"));return;}
  loading=false;S.recent=[t.id,...S.recent.filter(x=>x!==t.id)].slice(0,20);save();media(t);paint();if(q[qi+1])preview(q[qi+1]);}
function stop(){ask++;au.pause();cur=null;q=[];qi=-1;loading=false;closeFull();paint();}
function toggle(t,list){if(cur&&t.id===cur.id){if(loading)return;if(au.paused){if(!au.src||au.src.startsWith("data:")||Date.now()-(pv[t.id]?.at||0)>48e4)return playAt(qi);au.play().catch(()=>{});}else au.pause();return;}
  const l=list&&list.includes(t)?list:[t];playAt(l.indexOf(t),l);}
function media(t){if(!("mediaSession" in navigator))return;const m=navigator.mediaSession;m.metadata=new MediaMetadata({title:t.t,artist:t.b.name,album:t.a.t,artwork:[{src:img(t.a.c,500),sizes:"500x500",type:"image/jpeg"}]});m.setActionHandler("nexttrack",()=>step(1));m.setActionHandler("previoustrack",()=>step(-1));m.setActionHandler("play",()=>au.play());m.setActionHandler("pause",()=>au.pause());}
function step(d){if(route().name==="feed"&&feedOn()){feedStep(d);return;}if(qi+d>=0&&qi+d<q.length)playAt(qi+d);else if(d>0)stop();}
au.onplay=au.onpause=()=>paint();
au.onended=()=>{if(!cur||au.src.startsWith("data:"))return;hear(cur);if(route().name==="feed"&&feedOn())feedStep(1);else if(qi+1<q.length)playAt(qi+1);else paint();};
au.ontimeupdate=()=>{if(!cur||au.src.startsWith("data:")||loading)return;const p=au.duration?au.currentTime/au.duration*100:0;$$("[data-pb]").forEach(e=>e.style.width=p+"%");const r=$("#seek");if(r&&!r.matches(":active")){r.value=p;r.style.setProperty("--v",p+"%");}if(au.currentTime>10)hear(cur);};
function hear(t){if(S.heard[t.id])return;S.heard[t.id]=1;learn(t.b,.08);const e=$("#seal");if(e&&route().id===t.a.id)e.outerHTML=sealBtn(t.a);}
const playing=()=>cur&&!au.paused&&!loading;
/* espelha o estado do player em tudo o que esta na tela */
function paint(){
  $$("[data-tk]").forEach(e=>{const on=!!cur&&e.dataset.tk===cur.id;e.classList.toggle("on",on&&(loading||!au.paused||e.classList.contains("tr")));const i=$(".pp",e);if(i){const n=on&&!au.paused?"pause":"play";if(i.dataset.i!==n){i.dataset.i=n;i.innerHTML=ic(n,e.classList.contains("sl")?30:19);}}});
  const m=$("#mini"),inFeed=route().name==="feed";m.hidden=!cur||inFeed;
  if(cur){const pb=`<div class="pb"><i data-pb></i></div>`,k=cur.id+li;if(m.dataset.k!==k){m.dataset.k=k;m.innerHTML=`<button class="o" data-do="full" aria-label="${L("Abrir player","Open player","Abrir reproductor")}">${cv(cur.a.c,120)}<span><b>${esc(cur.t)}</b><small>${esc(cur.b.name)}, ${L("prévia de 30 s","30 s preview","avance de 30 s")}</small></span></button><button class="ib" data-do="pp" aria-label="${L("Tocar ou pausar","Play or pause","Reproducir o pausar")}"></button><button class="ib" data-do="next" aria-label="${L("Próxima","Next","Siguiente")}">${ic("next",20)}</button>${pb}`;}
    $("[data-do=pp]",m).innerHTML=ic(playing()||loading?"pause":"play",22);if(!$("#full").hidden){if($("#full").dataset.k!==k)openFull();$("#full .pl").innerHTML=ic(playing()||loading?"pause":"play",30);}}
}
let backTo=null;
function openFull(){if(!cur)return;const f=$("#full"),t=cur;if(f.hidden)backTo=document.activeElement;f.dataset.k=t.id+li;f.style.setProperty("--c","#"+t.a.k);f.hidden=false;
  f.innerHTML=`<div class="bg" style="background-image:url(${img(t.a.c,120)})"></div><div class="w"><div class="top"><button class="ib" data-do="unfull" aria-label="${L("Fechar","Close","Cerrar")}">${ic("down",26)}</button><span class="sm">${L("Prévia de 30 segundos","30 second preview","Avance de 30 segundos")}</span><button class="ib" data-do="share" data-u="album/${t.a.id}" data-x="${esc(t.b.name+", "+t.t)}" aria-label="${L("Compartilhar","Share","Compartir")}">${ic("share")}</button></div><img class="cv" alt="${esc(t.a.t)}" src="${img(t.a.c,800)}"><div class="ti"><div><h2>${esc(t.t)}</h2><a href="#/album/${t.a.id}" data-do="unfull">${esc(t.b.name)}, ${esc(t.a.t)}</a></div>${likeBtn(t)}<button class="rt" data-do="rate" data-t="${t.id}" aria-label="${L("Dar nota","Rate","Puntuar")}">${pick(S.rate[t.id])}</button></div><input id="seek" type="range" min="0" max="100" step=".5" value="0" aria-label="${L("Posição","Position","Posición")}"><div class="ctl"><button class="ib" data-do="prev" aria-label="${L("Anterior","Previous","Anterior")}">${ic("prev",30)}</button><button class="ib pl" data-do="pp" aria-label="${L("Tocar ou pausar","Play or pause","Reproducir o pausar")}"></button><button class="ib" data-do="next" aria-label="${L("Próxima","Next","Siguiente")}">${ic("next",30)}</button></div><a class="btn g" target="_blank" rel="noopener" href="https://www.deezer.com/track/${t.id}">${ic("ext",19)}${L("Ouvir inteira no Deezer","Full track on Deezer","Completa en Deezer")}</a></div>`;
  $("#seek").oninput=e=>{if(au.duration)au.currentTime=e.target.value/100*au.duration;e.target.style.setProperty("--v",e.target.value+"%");};$(".pl",f).innerHTML=ic(playing()||loading?"pause":"play",30);if(backTo&&!f.contains(document.activeElement))$("[data-do=unfull]",f).focus();}
function closeFull(){const f=$("#full");if(f.hidden)return;f.hidden=true;f.innerHTML="";f.dataset.k="";if(backTo&&backTo.isConnected)backTo.focus();}

/* ---------- pecas ---------- */
const likeBtn=t=>`<button class="ib${S.liked.includes(t.id)?" on":""}" data-do="like" data-t="${t.id}" aria-pressed="${S.liked.includes(t.id)}" aria-label="${L("Curtir","Like","Me gusta")}">${ic("heart",26,S.liked.includes(t.id))}</button>`;
const albC=a=>`<a class="card" href="#/album/${a.id}">${cv(a.c)}<b>${esc(a.t)}</b><span class="s">${esc(a.b.name)}</span></a>`;
const trkC=t=>`<button class="card" data-tk="${t.id}" data-do="play"><span class="bx">${cv(t.a.c)}<span class="pp">${ic("play",19)}</span></span><b>${esc(t.t)}</b><span class="s">${esc(t.b.name)}</span></button>`;
const bandC=b=>`<a class="card bandc" href="#/band/${b.id}"><img class="cv" alt="" loading="lazy" src="${pic(b,250)}"><b>${esc(b.name)}</b></a>`;
const trow=(t,n)=>`<div class="tr" data-tk="${t.id}"><button class="go" data-do="play">${n?`<span class="n"><span class="nn">${n}</span><span class="eq">${ic("eq",17)}</span></span><span class="tx"><b>${esc(t.t)}</b></span>`:`${cv(t.a.c,120)}<span class="tx"><b>${esc(t.t)}</b><span>${esc(t.b.name)}</span></span>`}</button><button class="rt" data-do="rate" data-t="${t.id}" aria-label="${L("Dar nota para","Rate","Puntuar")} ${esc(t.t)}">${pick(S.rate[t.id])}</button></div>`;
const sec=(h,b)=>`<section><h2>${h}</h2>${b}</section>`, row=x=>`<div class="row">${x.join("")}</div>`;
const shareB=(u,x)=>`<button class="ib" data-do="share" data-u="${u}" data-x="${esc(x)}" aria-label="${L("Compartilhar","Share","Compartir")}">${ic("share")}</button>`;
const backB=()=>`<button class="ib" data-do="back" aria-label="${L("Voltar","Back","Volver")}">${ic("back",26)}</button>`;
const searchB=()=>`<button class="ib" data-do="search" aria-label="${L("Buscar","Search","Buscar")}">${ic("search",25)}</button>`;
let sid=0;const mark=(top,mid,c="#1b1b22",r=-14)=>{const i="pm"+(sid++);return `<svg aria-hidden="true" width="68" height="68" viewBox="0 0 100 100" style="transform:rotate(${r}deg)"><defs><path id="${i}" d="M50 50m-35 0a35 35 0 1 1 70 0a35 35 0 1 1 -70 0"/></defs><g fill="none" stroke="${c}" stroke-width="2.200"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="28"/></g><text font-family="Arial,sans-serif" font-weight="700" font-size="11.500" letter-spacing="1.400" fill="${c}"><textPath href="#${i}">${esc(top)}</textPath></text><text x="50" y="54" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="12" fill="${c}">${esc(mid)}</text></svg>`;};
const stampH=(src,l,m,cls="")=>`<span class="st ${cls}"><span class="pa"></span><span class="in"></span><img alt="" loading="lazy" src="${src}"><span class="l">${esc(l)}</span>${m}</span>`;
const dm=d=>new Date(d).toLocaleDateString(langTag(),{day:"2-digit",month:"2-digit"});
const albStamp=(a,n)=>`<a href="#/album/${a.id}">${stampH(img(a.c,250),a.t,mark("THE METAL CLUB",dm(S.stamps[a.id])),n?"new":"")}</a>`;
const showStamp=x=>stampH(pic(band[x.b],250),band[x.b].name,mark((x.c||L("AO VIVO","LIVE","EN VIVO")).toUpperCase().slice(0,16),x.y||L("SHOW","LIVE","SHOW"),"#8c1420",11));
const avg=a=>{const r=a.tr.map(t=>S.rate[t.id]).filter(x=>x!=null);return r.length?r.reduce((x,y)=>x+y,0)/r.length:null;};
const need=a=>Math.min(3,a.tr.length), done=a=>a.tr.filter(t=>S.heard[t.id]||S.rate[t.id]!=null).length;
const sealBtn=a=>S.stamps[a.id]?`<button class="btn g" id="seal" data-do="stamps">${ic("check",20)}${L("Selado","Stamped","Sellado")}</button>`:`<button class="btn ${done(a)>=need(a)?"y":"g"}" id="seal" data-do="seal" data-a="${a.id}">${ic("stamp",20)}${done(a)>=need(a)?L("Selar","Stamp","Sellar"):L("Selo ","Stamp ","Sello ")+done(a)+"/"+need(a)}</button>`;
function amb(k,src){document.body.style.setProperty("--k",k?"#"+k:"#121214");$('meta[name=theme-color]').content=k?"#"+k:"#121214";$("#amb").innerHTML=src?`<i style="background-image:url(${src})"></i>`:"";}

/* ---------- rotas ---------- */
const TABS=()=>[["","home",L("Início","Home","Inicio")],["feed","feed","Feed"],["clubs","club",L("Clubes","Clubs","Clubes")],["shows","show","Shows"],["collection","col",L("Coleção","Collection","Colección")]];
const route=()=>{const [n,id,x]=location.hash.replace(/^#\/?/,"").split("/");return {name:n||"home",id,x};};
const V=$("#view"),pos={};let last=null,moves=0;
function render(keep){
  const r=route();if(last!=null&&!keep)pos[last]=scrollY;
  const on={album:"home",band:"home",week:"home",home:"home"}[r.name]||({feed:"feed",clubs:"club",shows:"show",collection:"col"}[r.name])||"home";
  document.body.classList.add("app");$("#dock").hidden=false;
  if(!S.seeds.length&&r.name!=="album"&&r.name!=="band"){onb();return;}
  $("#nav").innerHTML=`<img class="lg" alt="The Metal Club" src="img/logo.png">`+TABS().map(([h,i,l])=>`<a href="#/${h}" class="${i===on?"on":""}"${i===on?' aria-current="page"':""}>${ic(i,24,i===on&&(i==="home"||i==="col"))}<span>${l}</span></a>`).join("");
  const y=keep?scrollY:0;let t="The Metal Club 2.0";
  if(r.name==="album"&&album[r.id]){vAlbum(album[r.id]);t=album[r.id].t+" · TMC";}else if(r.name==="band"&&band[r.id]){vBand(band[r.id]);t=band[r.id].name+" · TMC";}
  else ({feed:vFeed,clubs:vClubs,shows:vShows,collection:vCol,week:vWeek}[r.name]||vHome)(r);
  document.title=t;last=location.hash;if(r.name!=="feed")scrollTo(0,keep?y:back1?pos[location.hash]||0:0);back1=false;paint();}
let back1=false;addEventListener("popstate",()=>{back1=true;});
addEventListener("hashchange",()=>{moves++;closeSheet();closeFull();render();V.focus({preventScroll:true});});

/* entrada */
let of="*";
function onb(){amb("2a0f10",img(album[band.b3.albums[0][0]].c,120));document.body.classList.remove("app");$("#dock").hidden=true;
  V.innerHTML=`<div class="onb"><div class="hd"><img class="lg" alt="The Metal Club" src="img/logo.png"><h1>${L("Quais bandas são a sua cara?","Which bands are you?","¿Qué bandas te definen?")}</h1><p class="dim" style="margin-top:10px">${L("Escolha de 3 a 5. O clube aprende com elas e com cada nota sua.","Pick 3 to 5. The club learns from them and from every score you give.","Elige de 3 a 5. El club aprende de ellas y de cada nota tuya.")}</p></div><div class="chips">${["*",...STY].map(s=>`<button class="chip${s===of?" on":""}" data-s="${esc(s)}">${s==="*"?L("Todas","All","Todas"):esc(s)}</button>`).join("")}</div><div class="obs"></div></div><div class="obar"><span id="oc"></span><button class="btn" id="og">${L("Entrar","Enter","Entrar")}</button></div>`;
  let sel=[];const cnt=()=>{$("#oc").textContent=sel.length<3?L("Faltam ","Pick ","Faltan ")+(3-sel.length)+L(""," more",""):sel.length+L(" de 5"," of 5"," de 5");$("#og").disabled=sel.length<3;};
  const g=()=>{$(".obs").innerHTML=bands.filter(b=>of==="*"||b.style===of).sort((a,b)=>b.pop-a.pop).map(b=>`<button data-b="${b.id}" class="${sel.includes(b.id)?"on":""}" aria-pressed="${sel.includes(b.id)}"><span class="im"><img class="cv" alt="" loading="lazy" src="${pic(b,250)}">${ic("check",30)}</span>${esc(b.name)}</button>`).join("");};
  g();cnt();$(".chips").onclick=e=>{const c=e.target.closest("[data-s]");if(!c)return;of=c.dataset.s;$$(".chips .chip").forEach(x=>x.classList.toggle("on",x===c));g();};
  $(".obs").onclick=e=>{const b=e.target.closest("[data-b]");if(!b)return;const i=sel.indexOf(b.dataset.b);if(i>=0)sel.splice(i,1);else if(sel.length>4)return toast(L("O limite são 5 bandas","The limit is 5 bands","El límite son 5 bandas"));else sel.push(b.dataset.b);b.classList.toggle("on");b.setAttribute("aria-pressed",b.classList.contains("on"));cnt();};
  $("#og").onclick=()=>{S.seeds=sel;S.profile={};sel.forEach(id=>learn(band[id],1));S.club=band[sel[0]].style;save();location.hash="#/";render();scrollTo(0,0);};}

/* inicio */
const week=()=>Math.floor((Date.now()/864e5+3)/7);
function weekAlbum(){const c=bands.filter(b=>b.al.length).map(b=>({b,s:dot(S.profile,BV[b.id])})).sort((a,b)=>b.s-a.s).slice(0,12),b=c[week()%c.length].b;return b.al[week()%Math.min(3,b.al.length)];}
let hm=null;
function vHome(){const w=weekAlbum();amb(w.k,img(w.c,120));
  const sb=[...S.seeds].map(i=>band[i]),src=sb[week()%sb.length],rec=S.recent.map(i=>track[i]).filter(Boolean);
  if(!hm||hm.k!==S.seeds.join()+Object.keys(S.rate).length+S.liked.length)hm={k:S.seeds.join()+Object.keys(S.rate).length+S.liked.length,f:forYou(12).map(x=>x.t)};
  const gems=bands.filter(b=>b.pop<=2&&!S.seeds.includes(b.id)).sort((a,b)=>dot(S.profile,BV[b.id])-dot(S.profile,BV[a.id])).slice(0,8);
  V.innerHTML=`<div class="top p"><h1>${L("Para você","For you","Para ti")}</h1>${searchB()}</div><a class="hero" style="--c:#${w.k}" href="#/album/${w.id}"><img class="cv" alt="" src="${img(w.c,800)}"><div><small>${L("Álbum da semana","Album of the week","Álbum de la semana")}</small><b>${esc(w.t)}</b><span>${esc(w.b.name)}, ${match(w.b)}% ${L("de afinidade","match","de afinidad")}</span></div></a>`
   +sec(L("Feitas para o seu gosto","Made for your taste","Hechas para tu gusto"),row(hm.f.map(trkC)))
   +`<section class="p"><a class="btn g" style="width:100%" href="#/week">${L("Abrir as 7 faixas da semana","Open this week's 7 tracks","Abrir los 7 temas de la semana")}</a></section>`
   +sec(L("Porque você escolheu ","Because you picked ","Porque elegiste ")+esc(src.name),row(near(src,10).filter(b=>!S.seeds.includes(b.id)&&b.al.length).map(b=>albC(b.al[0]))))
   +sec(L("Suas bandas","Your bands","Tus bandas"),row(sb.map(bandC)))
   +sec(L("Menos conhecidas, som parecido","Lesser known, similar sound","Menos conocidas, sonido parecido"),row(gems.filter(b=>b.al.length).map(b=>albC(b.al[0]))))
   +(rec.length?sec(L("Ouvidas há pouco","Recently played","Escuchadas hace poco"),row(rec.slice(0,10).map(trkC))):"");}
/* edicao da semana: fixa durante a semana, muda com o numero dela */
function weekList(){if(S.week&&S.week.n===week()&&S.week.k===S.seeds.join()){const l=S.week.l.map(i=>track[i]).filter(Boolean);if(l.length)return l;}const l=forYou(7).map(x=>x.t);S.week={n:week(),k:S.seeds.join(),l:l.map(t=>t.id)};save();return l;}
function vWeek(){const l=weekList();amb(l[0].a.k,img(l[0].a.c,120));const x="The Metal Club: "+L("7 faixas da semana","7 tracks of the week","7 temas de la semana")+"\n"+l.map((t,i)=>`${i+1}. ${t.b.name}, ${t.t}`).join("\n");
  V.innerHTML=`<div class="top p">${backB()}${shareB("week",x)}</div><div class="p"><h1 style="margin:6px 0 8px">${L("Sete faixas da semana","Seven tracks of the week","Siete temas de la semana")}</h1><p class="dim">${L("Escolhidas pelo seu gosto. Mudam toda segunda-feira.","Picked from your taste. They change every Monday.","Elegidos por tu gusto. Cambian cada lunes.")}</p><div class="btns" style="margin:16px 0 10px;max-width:360px"><button class="btn" data-do="playall">${ic("play",17)}${L("Ouvir","Play","Escuchar")}</button></div></div>`+l.map(t=>trow(t)).join("");}

/* album */
function vAlbum(a){amb(a.k,img(a.c,120));const v=avg(a),sv=S.albums.includes(a.id),o=a.b.al.filter(x=>x!==a),n=S.notes[a.id];
  V.innerHTML=`<div class="top p">${backB()}<span>${shareB("album/"+a.id,a.b.name+", "+a.t)}<button class="ib${sv?" on":""}" data-do="keep" data-a="${a.id}" aria-pressed="${sv}" aria-label="${L("Guardar na coleção","Save to collection","Guardar en la colección")}">${ic(sv?"check":"plus",27)}</button></span></div><div class="alb"><img class="cv big" alt="${L("Capa de ","Cover of ","Portada de ")+esc(a.t)}" src="${img(a.c,800)}"><h1>${esc(a.t)}</h1><a class="by" href="#/band/${a.b.id}">${esc(a.b.name)}</a><div class="btns p" style="padding-top:12px;padding-bottom:8px"><button class="btn" data-do="playall">${ic("play",17)}${L("Ouvir","Play","Escuchar")}</button>${sealBtn(a)}<span id="av" title="${L("Sua média","Your average","Tu media")}">${pick(v)}</span></div><p class="dim sm p ex">${v==null?L("Dê nota às músicas. A média vira a sua nota do álbum.","Rate the songs. The average becomes your album score.","Puntúa las canciones. La media es tu nota del álbum."):L("Sua média neste álbum","Your average for this album","Tu media en este álbum")}</p><div>${a.tr.map((t,i)=>trow(t,i+1)).join("")}</div></div>`
   +`<section><h2>${L("Sua opinião","Your take","Tu opinión")}</h2><button class="quote" data-do="note" data-a="${a.id}"><span>${n?esc(n):L("Escreva o que achou deste disco","Write what you think of this record","Escribe qué te pareció este disco")}</span></button></section>`
   +(o.length?sec(L("Mais de ","More from ","Más de ")+esc(a.b.name),row(o.map(albC))):"")+sec(L("Som parecido","Similar sound","Sonido parecido"),row(near(a.b,8).filter(b=>b.al.length).map(b=>albC(b.al[0]))));}
/* banda */
function vBand(b){const f=S.seeds.includes(b.id);amb(b.al[0]?.k,pic(b,120));
  V.innerHTML=`<div class="bandhd"><img alt="${L("Foto de ","Photo of ","Foto de ")+esc(b.name)}" src="${pic(b,1000)}"><div class="top p">${backB()}${shareB("band/"+b.id,b.name)}</div><div class="t p"><h1>${esc(b.name)}</h1></div></div><p class="p" style="margin:6px 0 14px">${esc(b.style)}, ${esc(b.sub)}. ${match(b)}% ${L("de afinidade","match","de afinidad")}.</p><div class="btns p" style="max-width:480px"><button class="btn" data-do="playall">${ic("play",17)}${L("Ouvir","Play","Escuchar")}</button><button class="btn g" data-do="follow" data-b="${b.id}" aria-pressed="${f}">${ic(f?"check":"plus",20)}${f?L("Seguindo","Following","Siguiendo"):L("Seguir","Follow","Seguir")}</button></div>`
   +`<section><h2>${L("Músicas","Songs","Canciones")}</h2>${b.hits.map(t=>trow(t)).join("")}</section>`+sec(L("Álbuns","Albums","Álbumes"),row(b.al.map(albC)))+sec(L("Som parecido","Similar sound","Sonido parecido"),row(near(b,8).map(bandC)))
   +`<section class="p"><a class="btn g" target="_blank" rel="noopener" href="https://www.songkick.com/search?query=${encodeURIComponent(b.name)}">${ic("ext",19)}${L("Ver agenda de shows","See tour dates","Ver agenda de shows")}</a></section>`;}

/* feed: uma faixa por tela; depois do primeiro play, a rolagem troca a musica */
let fl=[],fa=0,fscr=0;
const slide=x=>{const t=x.t;return `<article class="sl" data-tk="${t.id}" style="--c:#${t.a.k}"><div class="bg" style="background-image:url(${img(t.a.c,120)})"></div><div class="mid"><button class="art" data-do="fplay" aria-label="${L("Tocar ","Play ","Reproducir ")+esc(t.t)}"><img class="cv" alt="" src="${img(t.a.c,500)}"><span class="pp">${ic("play",30)}</span></button></div><div class="inf"><h2>${esc(t.t)}</h2><a href="#/album/${t.a.id}">${esc(t.b.name)}, ${esc(t.a.t)}</a><div class="why">${x.far?L("Fora da sua rota: ","Off your usual path: ","Fuera de tu ruta: ")+esc(t.b.style):esc(why(t))}</div><div class="pb"><i></i></div></div><div class="rail">${rail(t)}</div></article>`;};
const rail=t=>{const l=S.liked.includes(t.id);return `<button data-do="like" data-t="${t.id}" class="${l?"on":""}" aria-pressed="${l}">${ic("heart",31,l)}${L("Curtir","Like","Me gusta")}</button><button data-do="rate" data-t="${t.id}">${pick(S.rate[t.id])}${L("Nota","Score","Nota")}</button><button data-do="keep" data-a="${t.a.id}" class="${S.albums.includes(t.a.id)?"on":""}">${ic(S.albums.includes(t.a.id)?"check":"plus",30)}${L("Guardar","Save","Guardar")}</button><button data-do="share" data-u="album/${t.a.id}" data-x="${esc(t.b.name+", "+t.t)}">${ic("share",28)}${L("Enviar","Send","Enviar")}</button><button data-do="less" data-t="${t.id}">${ic("x",28)}${L("Menos","Less","Menos")}</button>`;};
function more(n){const u=new Set(fl.map(x=>x.t.id)),x=forYou(n,u);fl.push(...x);$("#feed").insertAdjacentHTML("beforeend",x.map(slide).join(""));}
const feedOn=()=>cur&&fl[fa]&&fl[fa].t.id===cur.id;
function feedStep(d){const s=$$(".sl")[fa+d];if(s){$("#feed").scrollTo({top:s.offsetTop,behavior:"smooth"});}}
function vFeed(){amb();fa=0;const keepT=fl.length&&back1;V.innerHTML=`<div id="feed" tabindex="0" aria-label="Feed"></div><div class="fh"><h1>Feed</h1>${searchB()}</div>`;const f=$("#feed");
  if(keepT)f.innerHTML=fl.map(slide).join("");else{fl=[];more(6);fscr=0;}
  f.scrollTop=fscr;fa=Math.round(fscr/f.clientHeight);bar();
  if(cur&&!feedOn())stop();
  let k=0;f.onscroll=()=>{fscr=f.scrollTop;clearTimeout(k);k=setTimeout(()=>{const i=Math.round(f.scrollTop/f.clientHeight);if(i===fa||!fl[i])return;const was=unlocked&&cur;fa=i;bar();if(was&&!au.paused||was&&au.ended||was&&loading)playAt(0,[fl[i].t]);else if(cur)stop();if(fl[i+1])preview(fl[i+1].t);if(i>fl.length-4)more(6);},110);};
  if(fl[0])preview(fl[fa].t);}
function bar(){$$(".sl .pb i").forEach((e,i)=>{if(i===fa)e.dataset.pb="";else{delete e.dataset.pb;e.style.width=0;}});}
function reflow(){const f=$("#feed");if(!f)return;$$(".sl",f).slice(fa+1).forEach(e=>e.remove());fl=fl.slice(0,fa+1);more(6);}

/* clubes */
let du=null;const elo=i=>S.elo[i]||1000, clubAl=s=>bands.filter(b=>b.style===s).flatMap(b=>b.al.slice(0,3));
function pair(){const l=clubAl(S.club),r=()=>l[Math.floor(Math.random()*l.length)];const a=r();let b=r();while(b.b===a.b)b=r();du=[a,b];}
function vClubs(){const s=S.club;amb(CLUBK[s]);if(!du||du[0].b.style!==s)pair();
  const rk=clubAl(s).filter(a=>S.elo[a.id]).sort((a,b)=>elo(b.id)-elo(a.id)).slice(0,10),nt=Object.keys(S.notes).filter(i=>album[i]&&album[i].b.style===s);
  const sc=$(".clubs")?.scrollLeft||0;
  V.innerHTML=`<div class="top p"><h1>${L("Clubes","Clubs","Clubes")}</h1>${searchB()}</div><div class="clubs">${STY.map(k=>`<button data-do="club" data-s="${esc(k)}" class="${k===s?"on":""}" aria-pressed="${k===s}"><img alt="" src="${crest(k)}">${esc(k)}</button>`).join("")}</div>`
   +sec(L("Qual disco você salva?","Which record do you keep?","¿Qué disco salvas?"),`<div class="duel">${du.map((a,i)=>`<button data-do="vote" data-i="${i}">${cv(a.c,500)}<b>${esc(a.t)}</b><span class="dim sm">${esc(a.b.name)}</span></button>`).join("")}</div>`)
   +sec(L("Seu ranking","Your ranking","Tu ranking"),rk.length?rk.map((a,i)=>`<div class="tr"><a class="go" href="#/album/${a.id}"><span class="n">${i+1}</span>${cv(a.c,120)}<span class="tx"><b>${esc(a.t)}</b><span>${esc(a.b.name)}</span></span></a></div>`).join(""):`<p class="dim">${L("Escolha um disco acima e o ranking começa aqui.","Pick a record above and your ranking starts here.","Elige un disco arriba y tu ranking empieza aquí.")}</p>`)
   +(nt.length?sec(L("Suas opiniões","Your takes","Tus opiniones"),nt.map(i=>`<a class="quote" href="#/album/${i}">${cv(album[i].c,120)}<span><b>${esc(album[i].t)}</b><br>${esc(S.notes[i])}</span></a>`).join("")):"")
   +sec(L("Bandas do clube","Club bands","Bandas del club"),row(bands.filter(b=>b.style===s).sort((a,b)=>match(b)-match(a)).map(bandC)))
   +`<section class="p"><h2>${L("Você tem uma banda?","Are you in a band?","¿Tienes una banda?")}</h2><p class="dim" style="margin:6px 0 14px">${L("Descreva o som e veja com quais fãs falar primeiro.","Describe your sound and see which fans to reach first.","Describe tu sonido y mira a qué fans hablar primero.")}</p><button class="btn g" data-do="mode">${L("Abrir modo banda","Open band mode","Abrir modo banda")}</button></section>`;
  $(".clubs").scrollLeft=sc;}
const CLUBK={"Heavy Metal":"4a1512","Classic Rock":"46300f","Power & Prog Metal":"14304f","Thrash Metal":"333c14","Hard Rock & AOR":"431736","Extreme Metal":"23282f","Modern Metal":"0f3a36","Guitar Oriented Rock":"40310c","Gothic Metal":"2b1c49"};

/* shows */
const HR=["15h","17h","19h","21h","23h"],LINE=[["b32","b78"],["b99","b41"],["b46","b103"],["b75","b30"],["b3","b81"]];
const opts=v=>[...bands].sort((a,b)=>a.name.localeCompare(b.name)).map(b=>`<option value="${b.id}"${b.id===v?" selected":""}>${esc(b.name)}</option>`).join("");
const lineup=()=>S.lineup||LINE, picked=(p,i)=>S.picks[i]??(match(band[p[0]])>=match(band[p[1]])?0:1);
function vShows(){const l=lineup(),b0=band[S.shows[0]?.b||S.seeds[0]];amb(b0.al[0]?.k,pic(b0,120));
  V.innerHTML=`<div class="top p"><h1>Shows</h1><button class="btn" data-do="addshow">${ic("plus",19)}${L("Fui a um show","I was there","Fui a un show")}</button></div>`
   +sec(L("Shows a que você foi","Shows you went to","Shows a los que fuiste"),S.shows.length?`<div class="stamps">${S.shows.map((x,i)=>`<button data-do="delshow" data-i="${i}" aria-label="${L("Selo de ","Stamp: ","Sello de ")+esc(band[x.b].name)}">${showStamp(x)}</button>`).join("")}</div>`:`<div class="empty"><p>${L("Cada show que você viveu vira um selo carimbado com a cidade e o ano.","Every show you lived becomes a stamp with city and year.","Cada show que viviste es un sello con la ciudad y el año.")}</p><button class="btn" data-do="addshow">${L("Adicionar o primeiro","Add the first","Agregar el primero")}</button></div>`)
   +sec(L("Agenda das suas bandas","Tour dates for your bands","Agenda de tus bandas"),`<div class="p">${S.seeds.map(i=>`<a class="li" target="_blank" rel="noopener" href="https://www.songkick.com/search?query=${encodeURIComponent(band[i].name)}"><span>${esc(band[i].name)}</span><span class="dim sm">Songkick</span>${ic("ext",18)}</a>`).join("")}</div>`)
   +`<section><h2>${L("Monte seu roteiro de festival","Plan your festival","Arma tu festival")}</h2><p class="dim" style="margin-bottom:14px">${S.lineup?L("Seu line-up. O clube marca pelo seu gosto e você troca.","Your line-up. The club picks from your taste, you change it.","Tu line-up. El club elige por tu gusto y tú cambias."):L("Line-up de exemplo. Edite com as bandas do seu festival.","Sample line-up. Edit it with your festival's bands.","Line-up de ejemplo. Edítalo con las bandas de tu festival.")}</p><div class="lineup">${l.map((p,i)=>`<b>${HR[i]}</b>`+p.map((b,j)=>`<button data-do="slot" data-i="${i}" data-j="${j}" class="${picked(p,i)===j?"on":""}" aria-pressed="${picked(p,i)===j}">${esc(band[b].name)}<small>${match(band[b])}% ${L("de afinidade","match","de afinidad")}</small></button>`).join("")).join("")}</div><div class="btns p" style="margin-top:16px;max-width:480px"><button class="btn g" data-do="editline">${L("Editar line-up","Edit line-up","Editar line-up")}</button><button class="btn g" data-do="share" data-u="shows" data-x="${esc(L("Meu roteiro","My plan","Mi plan")+"\n"+l.map((p,i)=>HR[i]+" "+band[p[picked(p,i)]].name).join("\n"))}">${ic("share",19)}${L("Enviar","Send","Enviar")}</button></div></section>`;}

/* colecao */
function vCol(r){const s=["albums","songs","bands","stamps"].includes(r.id)?r.id:"albums",ids=[...new Set([...S.albums,...Object.keys(S.stamps)])].filter(i=>album[i]),st=Object.keys(S.stamps).filter(i=>album[i]).sort((a,b)=>S.stamps[b]-S.stamps[a]);
  const rt=Object.keys(S.rate).filter(i=>track[i]).sort((a,b)=>S.rate[b]-S.rate[a]),so=[...new Set([...rt,...S.liked])].map(i=>track[i]);const a0=album[ids[0]]||weekAlbum();amb(a0.k,img(a0.c,120));
  const E=(t,h,b)=>`<div class="empty"><p>${t}</p><a class="btn" href="#/${h}">${b}</a></div>`,go=L("Abrir o feed","Open the feed","Abrir el feed");
  const body={albums:()=>ids.length?`<div class="grid">${ids.map(i=>albC(album[i])).join("")}</div>`:E(L("Sua estante de capas começa vazia. Guarde um álbum no + para ela aparecer aqui.","Your shelf starts empty. Save an album with + and it shows up here.","Tu estante empieza vacía. Guarda un álbum con + y aparecerá aquí."),"feed",go),
   songs:()=>so.length?so.map(t=>trow(t)).join(""):E(L("Curta ou dê nota às músicas e elas ficam aqui, da maior nota para a menor.","Like or rate songs and they stay here, best score first.","Dale me gusta o nota a las canciones y quedan aquí, de mayor a menor."),"feed",go),
   bands:()=>`<div class="grid">${S.seeds.map(i=>bandC(band[i])).join("")}</div>`,
   stamps:()=>st.length||S.shows.length?`<div class="stamps">${st.map(i=>albStamp(album[i])).join("")}${S.shows.map(showStamp).join("")}</div>`:E(L("Ouça ou avalie 3 músicas de um álbum e carimbe o selo dele.","Play or rate 3 songs of an album, then stamp it.","Escucha o puntúa 3 canciones de un álbum y séllalo."),"album/"+weekAlbum().id,L("Começar pelo álbum da semana","Start with the album of the week","Empezar por el álbum de la semana"))}[s]();
  const tg=Object.entries(S.profile).filter(([k,v])=>!k.startsWith("style:")&&v>0).sort((a,b)=>b[1]-a[1]).slice(0,6);
  V.innerHTML=`<div class="top p"><h1>${L("Coleção","Collection","Colección")}</h1><span>${searchB()}<button class="ib" data-do="gear" aria-label="${L("Ajustes","Settings","Ajustes")}">${ic("gear",25)}</button></span></div><div class="stats p">${[[ids.length,L("álbuns","albums","álbumes")],[rt.length,L("notas","scores","notas")],[st.length+S.shows.length,L("selos","stamps","sellos")]].map(([n,l])=>`<div><b>${n}</b><span class="dim sm">${l}</span></div>`).join("")}</div><div class="seg">${[["albums",L("Álbuns","Albums","Álbumes")],["songs",L("Músicas","Songs","Temas")],["bands",L("Bandas","Bands","Bandas")],["stamps",L("Selos","Stamps","Sellos")]].map(([k,l])=>`<button data-do="seg" data-s="${k}" class="${k===s?"on":""}" aria-pressed="${k===s}">${l}</button>`).join("")}</div>${body}`
   +`<section class="p"><h2>${L("O que o clube aprendeu de você","What the club learned about you","Lo que el club aprendió de ti")}</h2><div class="bars" style="margin-top:10px;max-width:520px">${tg.map(([k,v])=>`<div><span>${esc(tagTx(k))}</span><i style="width:${Math.round(v/tg[0][1]*100)}%"></i></div>`).join("")}</div></section>`;}

/* ---------- folhas ---------- */
let sback=null;
function sheet(t,h){$("#toast").classList.remove("on");if($("#veil").hidden)sback=document.activeElement;$("#veil").hidden=false;$("#sheet").innerHTML=`<div class="hd"><h2>${t}</h2><button class="ib" data-do="closesheet" aria-label="${L("Fechar","Close","Cerrar")}">${ic("x",22)}</button></div>${h}`;$("#sheet").setAttribute("aria-label",t.replace(/<.*?>/g,""));$("#sheet").scrollTop=0;$("#sheet").focus();}
function closeSheet(){if($("#veil").hidden)return;$("#veil").hidden=true;$("#sheet").innerHTML="";if(sback&&sback.isConnected)sback.focus();}
function rateSheet(t){let v=S.rate[t.id]??7;const had=S.rate[t.id]!=null,W=[L("Não volto a ouvir","Never again","No vuelvo a escucharla"),L("Fraca","Weak","Floja"),L("Ok","Ok","Pasable"),L("Boa","Good","Buena"),L("Muito boa","Very good","Muy buena"),L("Clássico absoluto","Absolute classic","Clásico absoluto")];
  sheet(esc(t.t),`<p class="dim">${esc(t.b.name)}, ${esc(t.a.t)}</p><div class="score"><span class="pick">${ic("pick")}<b id="sv"></b></span><span id="sw" style="font-weight:600;margin-top:4px"></span></div><input id="sr" type="range" min="0" max="10" step=".5" value="${v}" style="--rc:var(--ac)" aria-label="${L("Nota de 0 a 10","Score from 0 to 10","Nota de 0 a 10")}"><div class="btns" style="margin-top:14px"><button class="btn y" id="ss">${L("Salvar nota","Save score","Guardar nota")}</button>${had?`<button class="btn g" id="sd">${L("Apagar","Remove","Borrar")}</button>`:""}</div>`);
  const u=()=>{v=+$("#sr").value;$("#sv").textContent=nf(v);$("#sr").style.setProperty("--v",v*10+"%");$("#sw").textContent=W[v<3?0:v<5?1:v<7?2:v<8.5?3:v<9.5?4:5];$("#sr").setAttribute("aria-valuetext",nf(v));};$("#sr").oninput=u;u();
  const w=x=>x==null?0:(x-6)*.15;
  $("#ss").onclick=()=>{const o=S.rate[t.id];S.rate[t.id]=v;learn(t.b,w(v)-w(o));closeSheet();refresh(t);toast(v>=7?L("Anotado. Mais nessa linha.","Noted. More like this.","Anotado. Más así."):v<5?L("Anotado. Menos nessa linha.","Noted. Less like this.","Anotado. Menos así."):L("Nota salva","Score saved","Nota guardada"));if($("#feed"))reflow();};
  if(had)$("#sd").onclick=()=>{const o=S.rate[t.id];delete S.rate[t.id];learn(t.b,-w(o));closeSheet();refresh(t);};}
/* atualiza so o que mudou, sem redesenhar a tela */
function refresh(t){$$(`[data-do=rate][data-t="${t.id}"] .pick`).forEach(e=>e.outerHTML=pick(S.rate[t.id]));const l=S.liked.includes(t.id);$$(`[data-do=like][data-t="${t.id}"]`).forEach(e=>{e.classList.toggle("on",l);e.setAttribute("aria-pressed",l);$("svg",e).outerHTML=ic("heart",e.closest(".rail")?31:26,l);});const r=route();if(r.name==="album"&&r.id===t.a.id){$("#av").innerHTML=pick(avg(t.a));if($("#seal"))$("#seal").outerHTML=sealBtn(t.a);}if(r.name==="collection"&&r.id==="songs")render(true);}
const flat=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function search(){sheet(L("Buscar","Search","Buscar"),`<input id="sq" type="search" autocomplete="off" placeholder="${L("Banda, álbum ou música","Band, album or song","Banda, álbum o canción")}" aria-label="${L("Buscar","Search","Buscar")}"><div id="sres" style="margin-top:10px;min-height:46vh"></div>`);
  const go=()=>{const k=flat($("#sq").value.trim());if(k.length<2){$("#sres").innerHTML=`<p class="dim" style="padding-top:8px">${bands.length} ${L("bandas","bands","bandas")}, ${Object.keys(album).length} ${L("álbuns e","albums and","álbumes y")} ${Object.keys(track).length.toLocaleString(langTag())} ${L("músicas","songs","canciones")}.</p>`;return;}
    const m=s=>{s=flat(s);return s.startsWith(k)?2:s.includes(k)?1:0;},top=(l,f,n)=>l.map(x=>[m(f(x)),x]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1]);
    const B=top(bands,b=>b.name,5),A=top(Object.values(album),a=>a.t,6),T=top(Object.values(track),t=>t.t,12);
    $("#sres").innerHTML=B.map(b=>`<a class="li" href="#/band/${b.id}"><span>${esc(b.name)}<br><span class="dim sm">${esc(b.style)}</span></span>${ic("back",16).replace("<svg",'<svg style="transform:scaleX(-1)"')}</a>`).join("")+A.map(a=>`<div class="tr" style="margin:0"><a class="go" href="#/album/${a.id}">${cv(a.c,120)}<span class="tx"><b>${esc(a.t)}</b><span>${esc(a.b.name)}, ${L("álbum","album","álbum")}</span></span></a></div>`).join("")+T.map(t=>trow(t).replace('class="tr"','class="tr" style="margin:0"')).join("")||`<p class="dim" style="padding-top:8px">${L("Nada encontrado no catálogo.","Nothing found in the catalog.","Nada en el catálogo.")}</p>`;paint();};$("#sq").oninput=go;go();$("#sq").focus();}
function gear(){sheet(L("Ajustes","Settings","Ajustes"),`<label>${L("Idioma","Language","Idioma")}</label><div class="chips wr">${["Português","English","Español"].map((l,i)=>`<button class="chip${i===li?" on":""}" data-do="lang" data-i="${i}">${l}</button>`).join("")}</div><button class="li" data-do="about"><span>${L("O que é real aqui","What is real here","Qué es real aquí")}</span></button><button class="li" data-do="reset"><span>${L("Recomeçar do zero","Start over","Empezar de cero")}</span></button>`);}
const about=()=>sheet(L("O que é real aqui","What is real here","Qué es real aquí"),`<p><b>${L("Funciona:","Works:","Funciona:")}</b> ${L("prévias de 30 segundos, capas e fotos vêm do Deezer. As recomendações são calculadas com as suas bandas, notas e curtidas.","30 second previews, covers and photos come from Deezer. Recommendations are computed from your bands, scores and likes.","los avances de 30 segundos, portadas y fotos vienen de Deezer. Las recomendaciones usan tus bandas, notas y me gusta.")}</p><p><b>${L("Só neste aparelho:","Only on this device:","Solo en este dispositivo:")}</b> ${L("notas, selos, opiniões e rankings são seus. Não há conta nem servidor, então ninguém mais os vê, e limpar o navegador apaga tudo.","scores, stamps, takes and rankings are yours. There is no account or server, so no one else sees them, and clearing the browser erases them.","notas, sellos, opiniones y rankings son tuyos. No hay cuenta ni servidor: nadie más los ve, y limpiar el navegador lo borra todo.")}</p><p><b>${L("É exemplo:","Sample:","Es ejemplo:")}</b> ${L("o line-up inicial do festival.","the initial festival line-up.","el line-up inicial del festival.")}</p><p class="dim sm">${bands.length} ${L("bandas","bands","bandas")}, ${Object.keys(album).length} ${L("álbuns","albums","álbumes")}, ${Object.keys(track).length} ${L("músicas","songs","canciones")}.</p>`);
const cnt={};bands.forEach(b=>b.tags.forEach(x=>cnt[x]=(cnt[x]||0)+1));let bt=new Set();
function mode(){const o=Object.keys(cnt).filter(x=>!x.startsWith("era")&&cnt[x]>2).sort((a,b)=>cnt[b]-cnt[a]).slice(0,24);sheet(L("Modo banda","Band mode","Modo banda"),`<p class="dim">${L("Marque de 2 a 5 palavras que descrevem o seu som.","Pick 2 to 5 words that describe your sound.","Marca de 2 a 5 palabras que describen tu sonido.")}</p><div class="chips wr">${o.map(x=>`<button class="chip${bt.has(x)?" on":""}" data-g="${esc(x)}" aria-pressed="${bt.has(x)}">${esc(tagTx(x))}</button>`).join("")}</div><div id="bm"></div>`);
  const res=()=>{if(bt.size<2){$("#bm").innerHTML="";return;}const v={};bt.forEach(x=>v[x]=IDF[x]);norm(v);const r=bands.map(b=>({b,s:dot(v,BV[b.id])})).sort((a,b)=>b.s-a.s).slice(0,5),c={};r.forEach(x=>c[x.b.style]=(c[x.b.style]||0)+x.s);const s=Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0];$("#bm").innerHTML=`<p style="display:flex;gap:12px;align-items:center"><img alt="" src="${crest(s)}" style="height:70px"><span>${L("Comece pelo clube","Start with the club","Empieza por el club")}<br><b>${esc(s)}</b></span></p><h3>${L("Fale com quem ouve","Reach people who like","Habla con quienes escuchan")}</h3>`+r.map(x=>`<a class="li" href="#/band/${x.b.id}"><span>${esc(x.b.name)}</span><span class="dim">${Math.round(x.s*100)}%</span></a>`).join("");};
  $("#sheet .chips").onclick=e=>{const c=e.target.closest("[data-g]");if(!c)return;const k=c.dataset.g;if(bt.has(k))bt.delete(k);else if(bt.size<5)bt.add(k);else return toast(L("São até 5 palavras","Up to 5 words","Hasta 5 palabras"));c.classList.toggle("on",bt.has(k));c.setAttribute("aria-pressed",bt.has(k));res();};res();}
let tt=0;function toast(m){const e=$("#toast");e.textContent=m;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2400);}
async function share(u,x){const url=location.origin+location.pathname+"#/"+u;try{if(navigator.share){await navigator.share({title:"The Metal Club",text:x,url});return;}await navigator.clipboard.writeText(x+"\n"+url);toast(L("Copiado. É só colar na conversa.","Copied. Paste it in a chat.","Copiado. Pégalo en un chat."));}catch(e){if(e.name!=="AbortError")sheet(L("Copie e envie","Copy and send","Copia y envía"),`<textarea rows="8" readonly>${esc(x+"\n"+url)}</textarea>`);}}

/* ---------- acoes ---------- */
const ctx=e=>{const box=e.closest(".row,section,#sres,#view");return $$("[data-tk]",box||V).map(x=>track[x.dataset.tk]);};
const A={
  play(e){const t=track[e.closest("[data-tk]").dataset.tk];toggle(t,ctx(e));},
  playall(){const r=route(),l=r.name==="album"?album[r.id].tr:r.name==="band"?band[r.id].hits:weekList();if(cur&&l.includes(cur))toggle(cur);else playAt(0,l);},
  fplay(e){const t=track[e.closest("[data-tk]").dataset.tk];toggle(t,[t]);},
  pp(){if(cur)toggle(cur);},next(){step(1);},prev(){if(au.currentTime>4||qi<1)au.currentTime=0;else step(-1);},full:openFull,unfull:closeFull,
  like(e){const t=track[e.dataset.t],i=S.liked.indexOf(t.id);if(i<0)S.liked.unshift(t.id);else S.liked.splice(i,1);learn(t.b,i<0?.5:-.5);refresh(t);if(i<0&&$("#feed"))reflow();},
  rate(e){rateSheet(track[e.dataset.t]);},
  less(e){const t=track[e.dataset.t];S.skip[t.id]=1;learn(t.b,-.4);toast(L("Menos ","Less ","Menos ")+t.b.name);reflow();feedStep(1);},
  keep(e){const a=album[e.dataset.a],i=S.albums.indexOf(a.id);if(i<0){S.albums.unshift(a.id);learn(a.b,.35);toast(L("Guardado na coleção","Saved to your collection","Guardado en tu colección"));}else{S.albums.splice(i,1);learn(a.b,-.35);toast(L("Tirado da coleção","Removed from your collection","Quitado de tu colección"));}const on=i<0;$$(`[data-do=keep][data-a="${a.id}"]`).forEach(x=>{x.classList.toggle("on",on);x.setAttribute("aria-pressed",on);$("svg",x).outerHTML=ic(on?"check":"plus",x.closest(".rail")?30:27);});},
  seal(e){const a=album[e.dataset.a];if(done(a)<need(a)){toast(L(`Ouça ou avalie ${need(a)-done(a)} música(s) para selar`,`Play or rate ${need(a)-done(a)} more to stamp it`,`Escucha o puntúa ${need(a)-done(a)} más para sellarlo`));return;}S.stamps[a.id]=Date.now();if(!S.albums.includes(a.id))S.albums.unshift(a.id);save();$("#seal").outerHTML=sealBtn(a);
    sheet(L("Selo novo na coleção","New stamp in your collection","Sello nuevo en tu colección"),`<div style="display:flex;justify-content:center;padding:14px 0 24px">${stampH(img(a.c,250),a.t,mark("THE METAL CLUB",dm(Date.now())),"new")}</div><div class="btns"><a class="btn" href="#/collection/stamps">${L("Ver meus selos","See my stamps","Ver mis sellos")}</a><button class="btn g" data-do="closesheet">${L("Continuar ouvindo","Keep listening","Seguir escuchando")}</button></div>`);},
  stamps(){location.hash="#/collection/stamps";},
  follow(e){const id=e.dataset.b,i=S.seeds.indexOf(id);if(i>=0){if(S.seeds.length<2)return toast(L("Mantenha ao menos uma banda","Keep at least one band","Mantén al menos una banda"));S.seeds.splice(i,1);learn(band[id],-.6);}else{S.seeds.push(id);learn(band[id],.6);}render(true);},
  note(e){const a=album[e.dataset.a];sheet(L("Sua opinião","Your take","Tu opinión"),`<p class="dim">${esc(a.b.name)}, ${esc(a.t)}</p><textarea id="nt" rows="5" maxlength="400" aria-label="${L("Sua opinião","Your take","Tu opinión")}">${esc(S.notes[a.id]||"")}</textarea><button class="btn y" id="ns" style="margin-top:14px;width:100%">${L("Salvar","Save","Guardar")}</button>`);$("#ns").onclick=()=>{const x=$("#nt").value.trim();if(x)S.notes[a.id]=x;else delete S.notes[a.id];save();closeSheet();render(true);};},
  club(e){S.club=e.dataset.s;save();render(true);scrollTo(0,0);},
  vote(e){const w=du[+e.dataset.i],l=du[1-e.dataset.i],p=1/(1+10**((elo(l.id)-elo(w.id))/400));S.elo[w.id]=elo(w.id)+32*(1-p);S.elo[l.id]=elo(l.id)-32*(1-p);learn(w.b,.12);pair();render(true);},
  slot(e){S.picks[e.dataset.i]=+e.dataset.j;save();render(true);},
  editline(){const l=lineup();sheet(L("Editar line-up","Edit line-up","Editar line-up"),HR.map((h,i)=>`<label>${h}</label><div class="btns">${[0,1].map(j=>`<select id="l${i}${j}" aria-label="${h}, ${j+1}">${opts(l[i][j])}</select>`).join("")}</div>`).join("")+`<button class="btn y" id="ls" style="margin-top:18px;width:100%">${L("Salvar","Save","Guardar")}</button>`);$("#ls").onclick=()=>{S.lineup=HR.map((h,i)=>[0,1].map(j=>$("#l"+i+j).value));S.picks={};save();closeSheet();render(true);};},
  addshow(){sheet(L("Fui a este show","I was at this show","Fui a este show"),`<label for="sb">${L("Banda","Band","Banda")}</label><select id="sb">${opts(S.seeds[0])}</select><label for="sc">${L("Cidade ou festival","City or festival","Ciudad o festival")}</label><input id="sc" maxlength="16" autocomplete="off"><label for="sy">${L("Ano","Year","Año")}</label><input id="sy" inputmode="numeric" maxlength="4" autocomplete="off"><button class="btn y" id="sa" style="margin-top:20px;width:100%">${L("Carimbar","Stamp it","Sellar")}</button>`);$("#sa").onclick=()=>{const b=$("#sb").value;S.shows.unshift({b,c:$("#sc").value.trim(),y:$("#sy").value.replace(/\D/g,"")});learn(band[b],.5);closeSheet();render();};},
  delshow(e){const i=+e.dataset.i,x=S.shows[i];sheet(esc(band[x.b].name),`<p class="dim">${esc([x.c,x.y].filter(Boolean).join(", "))}</p><div class="btns"><a class="btn" href="#/band/${x.b}">${L("Ver banda","See band","Ver banda")}</a><button class="btn g" id="dx">${L("Apagar selo","Delete stamp","Borrar sello")}</button></div>`);$("#dx").onclick=()=>{S.shows.splice(i,1);save();closeSheet();render(true);};},
  seg(e){history.replaceState(null,"","#/collection/"+e.dataset.s);last=location.hash;render(true);},
  lang(e){li=+e.dataset.i;S.lang=LG[li];document.documentElement.lang=langTag();save();closeSheet();render(true);},
  reset(){sheet(L("Recomeçar do zero?","Start over?","¿Empezar de cero?"),`<p>${L("Bandas, notas, selos e opiniões deste aparelho serão apagados.","Bands, scores, stamps and takes on this device will be erased.","Se borrarán bandas, notas, sellos y opiniones de este dispositivo.")}</p><div class="btns"><button class="btn" id="ry">${L("Apagar tudo","Erase all","Borrar todo")}</button><button class="btn g" data-do="closesheet">${L("Manter","Keep","Mantener")}</button></div>`);$("#ry").onclick=()=>{const g=S.lang;S=fresh();S.lang=g;hm=null;fl=[];stop();save();closeSheet();location.hash="#/";render();};},
  back(){if(moves>0){back1=true;moves-=2;history.back();}else location.hash="#/";},
  share(e){share(e.dataset.u,e.dataset.x);},search,gear,about,mode,closesheet:closeSheet};
document.addEventListener("click",e=>{const b=e.target.closest("[data-do]");if(b){A[b.dataset.do](b);return;}if(e.target.id==="veil")closeSheet();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("#veil").hidden)closeSheet();else closeFull();}
  const box=!$("#veil").hidden?$("#sheet"):!$("#full").hidden?$("#full"):null;if(e.key==="Tab"&&box){const f=$$("button,a,input,select,textarea",box).filter(x=>!x.disabled),a=document.activeElement;if(e.shiftKey&&(a===f[0]||a===box)){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&a===f.at(-1)){e.preventDefault();f[0].focus();}}
  if(e.key===" "&&cur&&!/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(document.activeElement.tagName)){e.preventDefault();toggle(cur);}
  if((e.key==="ArrowDown"||e.key==="ArrowUp")&&$("#feed")&&$("#veil").hidden){e.preventDefault();feedStep(e.key==="ArrowDown"?1:-1);}});
document.addEventListener("error",e=>{if(e.target.tagName==="IMG")e.target.style.opacity=.15;},true);
render();
