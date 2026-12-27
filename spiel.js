'use strict';
/* Spiel ohne gedruckte Karten, 1 bis 6 Personen an einem Gerät. Songs kommen aus PLAYLIST und werden beim Ziehen bei Spotify gesucht.
   Stand S: p [{n Name, k [Songnummern], c Chips}], dran, fehler, stapel, lied (Songnummer), wahl [[Stelle, Person]…] in der Reihenfolge des Setzens, erg (Ergebnis nach dem Auflösen) */
const SPIEL=(()=>{
const ZIEL=10,CHIPS=2,CHIPS_MAX=5,FEHLER=3,PERSONEN=6,ORT='spiel '+PLAYLIST.name;
const lied=LIED;
let S=lies(ORT,null);
/* Später ergänzte Songs in ein laufendes Spiel mischen; ihre Nummern sind höher als alle bisherigen. */
const HOECHSTE=Math.max(...PLAYLIST.songs.map(s=>s[0]));
if(S&&(S.bis||148)<HOECHSTE){S.stapel=mischen([...S.stapel,...PLAYLIST.songs.map(s=>s[0]).filter(n=>n>(S.bis||148))]);S.bis=HOECHSTE;merke(ORT,S)}
const sicher=()=>merke(ORT,S),solo=()=>S.p.length===1,ich=()=>S.p[S.dran],zahl=(n,e,m)=>`${n}\u00a0${n===1?e:m}`;
const karten=n=>zahl(n,'Karte','Karten');
const CHIP='<svg class="chip" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#161214"/><circle cx="20" cy="20" r="17" fill="#f2563f"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="#fff7e8" stroke-width="5" stroke-dasharray="5.7 5.69"/><circle cx="20" cy="20" r="10" fill="#fff7e8" stroke="#161214" stroke-width="2"/><circle cx="20" cy="20" r="5" fill="#f2563f"/></svg>';
const chips=n=>`<span class="chips" role="img" aria-label="${zahl(n,'Chip','Chips')}">${CHIP.repeat(n)||'<i></i>'}</span>`;
const PFEIL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 20L1 12l3-3 5 5L20 3l3 3z"/></svg>';
const PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/></svg>';
function mischen(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const passt=(reihe,i,j)=>(!i||lied[reihe[i-1]].jahr<=j)&&(i===reihe.length||j<=lied[reihe[i]].jahr);
/* Karte in der Übersicht, rechts die Zeichnung */
const zeile=n=>{const k=lied[n];return`<li class="karte" style="--f:${farbe(k.jahr)}"><div><i></i>${ZEICHNUNG(n)}<b>${k.jahr}</b><span>${esc(k.titel)}</span><span>${esc(k.interpret)}</span></div></li>`};
const stand=()=>`<ul class="stand">${S.p.map((p,i)=>`<li ${i===S.dran?'aria-current="true"':''}><b>${esc(p.n)}</b><span>${solo()?`${p.k.length} von ${karten(ZIEL)}`:karten(p.k.length)}</span>${solo()?'':chips(p.c)}</li>`).join('')}</ul>${solo()?`<p class="klein">Fehler: ${S.fehler} von ${FEHLER}</p>`:''}`;

/* Personen festlegen */
function wahl(){beende();let namen=lies('spiel-namen',[]),n=Math.min(PERSONEN,Math.max(1,namen.length||2));
seite(`${kopf('Ohne Karten spielen')}<p id="regel"></p><div class="feld"><h3 id="wieviele">Personen</h3><div class="zahlen" role="group" aria-labelledby="wieviele">${Array.from({length:PERSONEN},(_,i)=>`<button data-n="${i+1}">${i+1}</button>`).join('')}</div></div><div class="feld" id="namen"></div><div class="unten"><button class="voll" id="los">Spiel beginnen</button></div>`);
const mal=()=>{m.querySelectorAll('[data-n]').forEach(b=>{const a=+b.dataset.n===n;b.className=a?'voll':'';b.setAttribute('aria-pressed',a)});$('#regel').textContent=n>1?`Jede Person beginnt mit 1 Karte und ${CHIPS} Chips. Wer zuerst ${ZIEL} Karten hat, gewinnt.`:`Das Spiel beginnt mit 1 Karte. Ziel sind ${ZIEL} Karten, nach ${FEHLER} Fehlern endet das Spiel.`;
$('#namen').innerHTML='<h3>'+(n>1?'Namen':'Name')+'</h3>'+Array.from({length:n},(_,i)=>`<input type="text" maxlength="14" autocomplete="off" aria-label="Name von Person ${i+1}" placeholder="Person ${i+1}" value="${esc(namen[i]||'')}">`).join('');
m.querySelectorAll('#namen input').forEach((e,i)=>e.oninput=()=>namen[i]=e.value)};mal();
m.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{n=+b.dataset.n;mal()});an('#zurueck',()=>start());
an('#los',()=>{namen=Array.from({length:n},(_,i)=>(namen[i]||'').trim());merke('spiel-namen',namen);const st=mischen(PLAYLIST.songs.map(s=>s[0]));
S={p:namen.map((x,i)=>({n:x||'Person '+(i+1),k:[st.pop()],c:CHIPS})),dran:0,fehler:0,stapel:st,bis:HOECHSTE,lied:null,wahl:[],erg:null};S.lied=S.stapel.pop();sicher();zug()})}

/* Beginn eines Zuges */
function zug(){beende();seite(`${kopf(dran())}${stand()}<ol class="reihe">${ich().k.map(zeile).join('')}</ol><div class="unten"><button class="voll" id="hoer">Song hören</button><button id="ende">Spiel beenden</button></div>`);
an('#zurueck',()=>start());an('#hoer',hoer);an('#ende',()=>{const b=$('#ende');if(b.dataset.sicher){S=null;sicher();return start()}b.dataset.sicher=1;b.textContent='Spielstand löschen'})}
const dran=()=>solo()?'Ohne Karten spielen':esc(ich().n)+' ist dran';
const hoer=()=>hoeren({...lied[S.lied],spiel:true});

/* Song suchen: Findet Spotify keine sichere Originalfassung, wird der nächste Song gezogen. */
async function laden(h){try{for(let i=0;;i++){const k=lied[S.lied],id=await suchen(k,()=>H===h);if(H!==h)return;
if(id){h.song=await songLaden(k,id);if(H!==h)return;h.k={...k,spiel:true};await W.vorbereiten();if(H===h&&h.z==='laden')setze(h,'bereit');return}
if(i>7||!S.stapel.length)throw new Stoerung('song',NICHT);S.lied=S.stapel.pop();sicher()}}catch(e){fehl(h,e)}}
function neuesLied(){S.wahl.forEach(w=>{if(w[1]!==S.dran)S.p[w[1]].c++});S.wahl=[];if(!S.stapel.length)return schluss();S.lied=S.stapel.pop();sicher();hoer()}
const knoepfe=ok=>`<button class="voll" id="ordnen" ${ok?'':'disabled'}>Einordnen</button>${solo()?'':`<button id="skip" class="mitchip" aria-label="Song überspringen, kostet 1 Chip" ${ok&&ich().c?'':'disabled'}><span>Song überspringen für</span>${CHIP}</button>`}`;
function verbinde(h){an('#ordnen',()=>ordnen(h.song));an('#skip',()=>{ich().c--;neuesLied()})}

/* Einordnen: Zuerst wählt die Person am Zug eine Stelle, danach können andere je 1 Chip auf eine andere Stelle setzen. */
function ordnen(song){beende();if(song){S.rot=song.nichtJugendfrei;sicher()}let wer=S.dran;
seite(`${kopf(dran())}<div class="klebt"><p id="lage" role="status"></p>${solo()?'':`<div class="wer" role="group" aria-label="Person">${S.p.map((p,i)=>`<button data-p="${i}"></button>`).join('')}</div>`}</div><ol class="reihe">${ich().k.map((n,i)=>`<li class="stelle"><button class="platz" data-i="${i}"></button></li>${zeile(n)}`).join('')}<li class="stelle"><button class="platz" data-i="${ich().k.length}"></button></li></ol><div class="unten"><button class="voll" id="auf">Auflösen</button><button id="nochmal">Song noch einmal hören</button></div>`);
const von=i=>S.wahl.find(w=>w[1]===i),an_=i=>S.wahl.find(w=>w[0]===i);
const mal=()=>{const fest=!!von(S.dran);if(!fest)wer=S.dran;$('#auf').disabled=!fest;
$('#lage').textContent=wer===S.dran?solo()?'Stelle für den Song wählen.':`${ich().n} wählt die Stelle für den Song.`:von(wer)?`${S.p[wer].n} hat 1\u00a0Chip gesetzt.`:`${S.p[wer].n} setzt 1\u00a0Chip auf eine andere Stelle.`;
m.querySelectorAll('[data-p]').forEach(b=>{const i=+b.dataset.p,p=S.p[i];b.innerHTML=`<span>${esc(p.n)}</span>${i===S.dran?'':chips(p.c)}`;b.className=i===wer?'voll':'';b.setAttribute('aria-pressed',i===wer);b.disabled=i!==S.dran&&(!fest||!p.c&&!von(i))});
m.querySelectorAll('.platz').forEach(b=>{const i=+b.dataset.i,w=an_(i),l=ich().k.length;b.innerHTML=(w?w[1]===S.dran?PFEIL:CHIP:PLUS)+`<span>${w?esc(S.p[w[1]].n):!i?'Früher einordnen':i===l?'Später einordnen':'Hier einordnen'}</span>`;b.classList.toggle('voll',!!w);b.disabled=!!w&&w[1]!==wer})};
m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{wer=+b.dataset.p;mal()});
m.querySelectorAll('.platz').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,w=von(wer),neu=!w||w[0]!==i;if(wer!==S.dran){if(!w)S.p[wer].c--;else if(!neu)S.p[wer].c++}
if(w&&neu)w[0]=i;else if(w)S.wahl.splice(S.wahl.indexOf(w),1);else S.wahl.push([i,wer]);
if(!von(S.dran)){S.wahl.forEach(x=>S.p[x[1]].c++);S.wahl=[]}sicher();mal()});
an('#zurueck',()=>start());an('#nochmal',hoer);an('#auf',aufloesen);mal()}

/* Auflösen: Stimmt die Stelle der Person am Zug, erhält sie die Karte, sonst die erste Person, die auf eine richtige Stelle gesetzt hat. */
function aufloesen(){const j=lied[S.lied].jahr,r=ich().k,gut=S.wahl.filter(w=>passt(r,w[0],j)),w=gut.find(x=>x[1]===S.dran)||gut[0];
if(w){const k=S.p[w[1]].k;let i=w[0];if(w[1]!==S.dran){i=k.findIndex(n=>lied[n].jahr>j);if(i<0)i=k.length}k.splice(i,0,S.lied)}else if(solo())S.fehler++;
S.erg={wer:w?w[1]:null,rot:S.rot,chip:false};S.wahl=[];sicher();ergebnis(true)}
function fertig(){return S.p.some(p=>p.k.length>=ZIEL)||solo()&&S.fehler>=FEHLER||!S.stapel.length}
/* Spielkarte im Aufbau der gedruckten Karten, Maße in mm. bild: Strahlenkranz, Scheibe und Zeichnung */
const KRANZ='<svg class="kranz" viewBox="-67 -67 134 134" aria-hidden="true">'+Array.from({length:48},(_,i)=>{const h=[19,8,14,8][i%4];return`<rect x="-1.3" y="${-40-h}" width="2.6" height="${2+h}" rx="1.3" fill="#fff7e8" transform="rotate(${i*7.5})"/>`}).join('')+'</svg>';
const bild=n=>`<div class="bild">${KRANZ}<i></i>${ZEICHNUNG(n)}</div>`;
const rand=j=>`style="margin-left:${j<2000?-.103:-.033}em"`;
const VON=1979,BIS=2027,skala=j=>{const x=a=>(Math.min(Math.max(a,VON),BIS)-VON)/(BIS-VON)*53;let a=VON;return`<svg class="skala" viewBox="0 0 53 2.6" aria-hidden="true">${STAPEL.zeiten.map(z=>{const b=z.bis+1,r=`<rect x="${x(a)}" width="${x(b)-x(a)+.02}" height="2.6" fill="${z.farbe}"/>`;a=b;return r}).join('')}<rect x="${Math.max(0,x(j+.5)-.6)}" y="-1.2" width="1.2" height="3.8" fill="#fff7e8"/></svg>`};
const spielkarte=n=>{const k=lied[n];return`<div class="spielkarte"><div class="wende"><div class="seite vorn" aria-hidden="true">${SCHEIBE}<b>Hip Hopster</b></div><div class="seite hinten" style="--f:${farbe(k.jahr)}"><b class="kjahr" ${rand(k.jahr)}>${k.jahr}</b>${bild(n)}<div class="band"><h2>${esc(k.titel)}</h2><h3>${esc(k.interpret)}</h3></div>${skala(k.jahr)}</div></div></div>`};
const gewonnen=p=>`<ol class="gewonnen">${p.k.map((n,i)=>`<li style="--f:${farbe(lied[n].jahr)};--i:${i}"><b ${rand(lied[n].jahr)}>${lied[n].jahr}</b>${bild(n)}</li>`).join('')}</ol>`;
/* Nach dem Aufbau: lange Titel kleiner setzen. neu: Die Karte liegt zuerst verdeckt und dreht sich dann um. Beim Fortsetzen eines Spiels liegt sie gleich offen. */
function umdrehen(neu=true){const h2=$('.band h2');if(h2.offsetHeight>2.5*parseFloat(getComputedStyle(h2).lineHeight))h2.classList.add('lang');if(neu===true)m.classList.add('verdeckt'),setTimeout(()=>m.classList.remove('verdeckt'),600)}
function ergebnis(neu=false){beende();const k=lied[S.lied],e=S.erg,n=ich().n,t=e.wer===null?`Falsch eingeordnet: Niemand erhält die Karte.`:e.wer===S.dran?`Richtig eingeordnet: ${n} erhält die Karte.`:`${S.p[e.wer].n} hat richtig gesetzt und erhält die Karte.`,ende=fertig();
seite(`${kopf('Auflösung')}${spielkarte(S.lied)}<div class="danach"><p><b>${esc(solo()&&e.wer===null?'Falsch eingeordnet: Die Karte fällt weg.':t)}</b></p>${e.rot?'<p class="klein">Text nicht jugendfrei</p>':''}<div id="punkte"></div></div><div class="unten danach">${ende||solo()?'':'<button id="genannt" class="mitchip"></button>'}<button class="voll" id="weiter">${ende?'Ergebnis zeigen':solo()?'Nächster Song':esc(S.p[(S.dran+1)%S.p.length].n)+' ist dran'}</button></div>`);
umdrehen(neu);
const mal=()=>{$('#punkte').innerHTML=stand();const b=$('#genannt');if(b){b.innerHTML=`<span>Interpret und Titel genannt</span><span>+</span>${CHIP}`;b.setAttribute('aria-label','Interpret und Titel genannt, bringt 1 Chip');b.setAttribute('aria-pressed',e.chip);b.disabled=!e.chip&&ich().c>=CHIPS_MAX}};mal();
an('#genannt',()=>{e.chip=!e.chip;ich().c+=e.chip?1:-1;sicher();mal()});
an('#zurueck',()=>start());an('#weiter',()=>{if(ende)return schluss();S.erg=null;S.dran=(S.dran+1)%S.p.length;S.lied=S.stapel.pop();sicher();zug()})}

function schluss(){beende();const h=Math.max(...S.p.map(p=>p.k.length)),erste=S.p.filter(p=>p.k.length===h),t=solo()?h>=ZIEL?'Ziel erreicht':S.fehler>=FEHLER?'Fehlergrenze erreicht':'Alle Songs gespielt':erste.length>1?`Gleichstand: ${erste.map(p=>p.n).join(', ')}`:`${erste[0].n} gewinnt`;
seite(`${kopf('Spielende')}<h2>${esc(t)}</h2>${erste.map(p=>(erste.length>1?`<h3>${esc(p.n)}</h3>`:'')+gewonnen(p)).join('')}${stand()}<div class="unten"><button class="voll" id="neu">Neues Spiel</button></div>`,'',true);S=null;sicher();an('#zurueck',()=>start());an('#neu',wahl)}
return{KRANZ,CHIP,allein:solo,da:()=>!!S,start:()=>!S?wahl():S.erg?ergebnis():S.wahl.length?ordnen():zug(),laden,spielkarte,umdrehen,anderer:neuesLied,dran,knoepfe,verbinde,_s:()=>S}})();
