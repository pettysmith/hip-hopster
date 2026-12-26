'use strict';
/* Spiel ohne gedruckte Karten, 1 bis 6 Personen an einem Gerät. Songs kommen aus PLAYLIST und werden beim Ziehen bei Spotify gesucht.
   Stand S: p [{n Name, k [Songnummern], c Chips}], dran, fehler, stapel, lied (Songnummer), wahl [[Stelle, Person]…] in der Reihenfolge des Setzens, erg (Ergebnis nach dem Auflösen) */
const SPIEL=(()=>{
const ZIEL=10,CHIPS=2,CHIPS_MAX=5,FEHLER=3,PERSONEN=6,ORT='spiel '+PLAYLIST.name,SUCHE='songs-1';
const lied=Object.fromEntries(PLAYLIST.songs.map(s=>[s[0],{nr:s[0],interpret:s[1],titel:s[2],jahr:s[3],satz:s}]));
let S=lies(ORT,null),fund=lies(SUCHE,{});
const sicher=()=>merke(ORT,S),solo=()=>S.p.length===1,ich=()=>S.p[S.dran],zahl=(n,e,m)=>`${n}\u00a0${n===1?e:m}`;
const chips=n=>zahl(n,'Chip','Chips'),karten=n=>zahl(n,'Karte','Karten');
function mischen(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const passt=(reihe,i,j)=>(!i||lied[reihe[i-1]].jahr<=j)&&(i===reihe.length||j<=lied[reihe[i]].jahr);
const zeile=n=>{const k=lied[n];return`<li class="karte" style="background:${farbe(k.jahr)}"><b>${k.jahr}</b><span>${esc(k.titel)}</span><span>${esc(k.interpret)}</span></li>`};
const stand=()=>`<ul class="stand">${S.p.map((p,i)=>`<li ${i===S.dran?'aria-current="true"':''}><b>${esc(p.n)}</b><span>${karten(p.k.length)}</span><span>${chips(p.c)}</span></li>`).join('')}</ul>${solo()?`<p class="klein">Fehler: ${S.fehler} von ${FEHLER}</p>`:''}`;

/* Personen festlegen */
function wahl(){beende();let namen=lies('spiel-namen',[]),n=Math.min(PERSONEN,Math.max(1,namen.length||2));
seite(`${kopf('Ohne Karten spielen')}<p>Jede Person beginnt mit 1 Karte und 2 Chips. Wer zuerst ${ZIEL} Karten hat, gewinnt.</p><div class="feld"><h3 id="wieviele">Personen</h3><div class="zahlen" role="group" aria-labelledby="wieviele">${Array.from({length:PERSONEN},(_,i)=>`<button data-n="${i+1}">${i+1}</button>`).join('')}</div></div><div class="feld" id="namen"></div><p id="allein">Nach ${FEHLER} Fehlern endet das Spiel.</p><div class="unten"><button class="voll" id="los">Spiel beginnen</button></div>`);
const mal=()=>{m.querySelectorAll('[data-n]').forEach(b=>{const a=+b.dataset.n===n;b.className=a?'voll':'';b.setAttribute('aria-pressed',a)});$('#allein').hidden=n>1;
$('#namen').innerHTML='<h3>Namen</h3>'+Array.from({length:n},(_,i)=>`<input type="text" maxlength="14" autocomplete="off" aria-label="Name von Person ${i+1}" placeholder="Person ${i+1}" value="${esc(namen[i]||'')}">`).join('');
m.querySelectorAll('#namen input').forEach((e,i)=>e.oninput=()=>namen[i]=e.value)};mal();
m.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{n=+b.dataset.n;mal()});an('#zurueck',()=>start());
an('#los',()=>{namen=Array.from({length:n},(_,i)=>(namen[i]||'').trim());merke('spiel-namen',namen);const st=mischen(PLAYLIST.songs.map(s=>s[0]));
S={p:namen.map((x,i)=>({n:x||'Person '+(i+1),k:[st.pop()],c:CHIPS})),dran:0,fehler:0,stapel:st,lied:null,wahl:[],erg:null};S.lied=S.stapel.pop();sicher();zug()})}

/* Beginn eines Zuges */
function zug(){beende();seite(`${kopf(dran())}${stand()}<ol class="reihe">${ich().k.map(zeile).join('')}</ol><div class="unten"><button class="voll" id="hoer">Song hören</button><button id="ende">Spiel beenden</button></div>`);
an('#zurueck',()=>start());an('#hoer',hoer);an('#ende',()=>{const b=$('#ende');if(b.dataset.sicher){S=null;sicher();return start()}b.dataset.sicher=1;b.textContent='Spielstand löschen'})}
const dran=()=>esc(ich().n)+' ist dran';
const hoer=()=>hoeren({...lied[S.lied],spiel:true});

/* Song suchen: Findet Spotify keine sichere Originalfassung, wird der nächste Song gezogen. */
async function laden(h){try{for(let i=0;;i++){const k=lied[S.lied],o=k.interpret+' | '+k.titel;let id=fund[o];
if(!id){for(const q of AUSWAHL.suchtext(k.satz)){const l=await W.finde(q);if(H!==h)return;const t=AUSWAHL.waehle(k.satz,l);if(t){id=fund[o]=t.kennung;merke(SUCHE,fund);break}}}
if(id){try{h.song=await W.song(id)}catch(e){if(e.art==='song'){delete fund[o];merke(SUCHE,fund)}throw e}if(H!==h)return;h.k={...k,spiel:true};await W.vorbereiten();if(H===h&&h.z==='laden')setze(h,'bereit');return}
if(i>7||!S.stapel.length)throw new Stoerung('song','Song nicht verfügbar: Spotify hat die Originalfassung nicht gefunden.');S.lied=S.stapel.pop();sicher()}}catch(e){fehl(h,e)}}
function neuesLied(){S.wahl.forEach(w=>{if(w[1]!==S.dran)S.p[w[1]].c++});S.wahl=[];if(!S.stapel.length)return schluss();S.lied=S.stapel.pop();sicher();hoer()}
const knoepfe=ok=>`<button class="voll" id="ordnen" ${ok?'':'disabled'}>Einordnen</button><button id="skip" ${ok&&ich().c?'':'disabled'}>Song überspringen: 1\u00a0Chip</button>`;
function verbinde(h){an('#ordnen',()=>ordnen(h.song));an('#skip',()=>{ich().c--;neuesLied()})}

/* Einordnen: Zuerst wählt die Person am Zug eine Stelle, danach können andere je 1 Chip auf eine andere Stelle setzen. */
function ordnen(song){beende();if(song){S.rot=song.nichtJugendfrei;sicher()}let wer=S.dran;
seite(`${kopf(dran())}<div class="klebt"><p id="lage" role="status"></p>${solo()?'':`<div class="wer" role="group" aria-label="Person">${S.p.map((p,i)=>`<button data-p="${i}"></button>`).join('')}</div>`}</div><ol class="reihe">${ich().k.map((n,i)=>`<li><button class="platz" data-i="${i}"></button></li>${zeile(n)}`).join('')}<li><button class="platz" data-i="${ich().k.length}"></button></li></ol><div class="unten"><button class="voll" id="auf">Auflösen</button><button id="nochmal">Song noch einmal hören</button></div>`);
const von=i=>S.wahl.find(w=>w[1]===i),an_=i=>S.wahl.find(w=>w[0]===i);
const mal=()=>{const fest=!!von(S.dran);if(!fest)wer=S.dran;$('#auf').disabled=!fest;
$('#lage').textContent=wer===S.dran?`${ich().n} wählt die Stelle für den Song.`:von(wer)?`${S.p[wer].n} hat 1\u00a0Chip gesetzt.`:`${S.p[wer].n} setzt 1\u00a0Chip auf eine andere Stelle.`;
m.querySelectorAll('[data-p]').forEach(b=>{const i=+b.dataset.p,p=S.p[i];b.textContent=i===S.dran?p.n:`${p.n}: ${chips(p.c)}`;b.className=i===wer?'voll':'';b.setAttribute('aria-pressed',i===wer);b.disabled=i!==S.dran&&(!fest||!p.c&&!von(i))});
m.querySelectorAll('.platz').forEach(b=>{const i=+b.dataset.i,w=an_(i),l=ich().k.length;b.textContent=w?S.p[w[1]].n:!i?'Früher einordnen':i===l?'Später einordnen':'Hier einordnen';b.classList.toggle('voll',!!w);b.disabled=!!w&&w[1]!==wer})};
m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{wer=+b.dataset.p;mal()});
m.querySelectorAll('.platz').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,w=von(wer),neu=!w||w[0]!==i;if(wer!==S.dran){if(!w)S.p[wer].c--;else if(!neu)S.p[wer].c++}
if(w&&neu)w[0]=i;else if(w)S.wahl.splice(S.wahl.indexOf(w),1);else S.wahl.push([i,wer]);
if(!von(S.dran)){S.wahl.forEach(x=>S.p[x[1]].c++);S.wahl=[]}sicher();mal()});
an('#zurueck',()=>start());an('#nochmal',hoer);an('#auf',aufloesen);mal()}

/* Auflösen: Stimmt die Stelle der Person am Zug, erhält sie die Karte, sonst die erste Person, die auf eine richtige Stelle gesetzt hat. */
function aufloesen(){const j=lied[S.lied].jahr,r=ich().k,gut=S.wahl.filter(w=>passt(r,w[0],j)),w=gut.find(x=>x[1]===S.dran)||gut[0];
if(w){const k=S.p[w[1]].k;let i=w[0];if(w[1]!==S.dran){i=k.findIndex(n=>lied[n].jahr>j);if(i<0)i=k.length}k.splice(i,0,S.lied)}else if(solo())S.fehler++;
S.erg={wer:w?w[1]:null,rot:S.rot,chip:false};S.wahl=[];sicher();ergebnis()}
function fertig(){return S.p.some(p=>p.k.length>=ZIEL)||solo()&&S.fehler>=FEHLER||!S.stapel.length}
function ergebnis(){beende();const k=lied[S.lied],e=S.erg,n=ich().n,t=e.wer===null?`Falsch eingeordnet: Niemand erhält die Karte.`:e.wer===S.dran?`Richtig eingeordnet: ${n} erhält die Karte.`:`${S.p[e.wer].n} hat richtig gesetzt und erhält die Karte.`,ende=fertig();
seite(`${kopf('Auflösung')}<div class="jahr" style="margin-left:${k.jahr<2000?-0.103:-0.033}em">${k.jahr}</div><div class="buehne">${SCHEIBE}</div><div class="tafel"><h2>${esc(k.titel)}</h2><h3>${esc(k.interpret)}</h3>${e.rot?'<p class="klein">Text nicht jugendfrei</p>':''}<p role="status"><b>${esc(solo()&&e.wer===null?'Falsch eingeordnet: Die Karte fällt weg.':t)}</b></p><div id="punkte"></div><div class="unten">${ende?'':'<button id="genannt"></button>'}<button class="voll" id="weiter">${ende?'Ergebnis zeigen':solo()?'Nächster Song':esc(S.p[(S.dran+1)%S.p.length].n)+' ist dran'}</button></div></div>`,farbe(k.jahr));
const mal=()=>{$('#punkte').innerHTML=stand();const b=$('#genannt');if(b){b.textContent=e.chip?'1\u00a0Chip für Interpret und Titel erhalten':'Interpret und Titel genannt: 1\u00a0Chip';b.setAttribute('aria-pressed',e.chip);b.disabled=!e.chip&&ich().c>=CHIPS_MAX}};mal();
an('#genannt',()=>{e.chip=!e.chip;ich().c+=e.chip?1:-1;sicher();mal()});
an('#zurueck',()=>start());an('#weiter',()=>{if(ende)return schluss();S.erg=null;S.dran=(S.dran+1)%S.p.length;S.lied=S.stapel.pop();sicher();zug()})}

function schluss(){beende();const h=Math.max(...S.p.map(p=>p.k.length)),erste=S.p.filter(p=>p.k.length===h),t=solo()?h>=ZIEL?'Ziel erreicht':S.fehler>=FEHLER?'Fehlergrenze erreicht':'Alle Songs gespielt':erste.length>1?`Gleichstand: ${erste.map(p=>p.n).join(', ')}`:`${erste[0].n} gewinnt`;
seite(`${kopf('Spielende')}<h2>${esc(t)}</h2>${stand()}<div class="unten"><button class="voll" id="neu">Neues Spiel</button></div>`,'',true);S=null;sicher();an('#zurueck',()=>start());an('#neu',wahl)}
return{da:()=>!!S,start:()=>!S?wahl():S.erg?ergebnis():S.wahl.length?ordnen():zug(),laden,anderer:neuesLied,dran,knoepfe,verbinde,_s:()=>S}})();
