'use strict';
/* Spiel ohne gedruckte Karten, 1 bis 6 Personen an einem Gerät. Songs kommen aus PLAYLIST und werden beim Ziehen bei Spotify gesucht.
   Stand S: p [{n Name, k [Songnummern], c Chips, f Fehler}], dran, endlos, max (Fehlergrenze, 0 ohne), nur (Songauswahl), stapel, lied (Songnummer), wahl [[Stelle, Person]…] in der Reihenfolge des Setzens, erg (Ergebnis nach dem Auflösen), seite (zuletzt gezeigt: '' Zugbeginn, hoeren, ordnen) */
const SPIEL=(()=>{
const ZIEL=10,CHIPS=2,CHIPS_MAX=5,FEHLER=3,FEHLER_MAX=12,PERSONEN=6,ORT='spiel '+PLAYLIST.name;
const lied=LIED;
let S=lies(ORT,null);
/* Nach der Rückkehr in ein laufendes Spiel steht „Spiel beenden“ bis zum nächsten Zug auch beim Hören und Einordnen, weil der Zugbeginn dann nicht mehr erreichbar ist. */
let wieder=false;
/* Songauswahl: sprache '' (alle), 'de' oder 'andere'; zeiten je Zeitraum an oder aus */
const ALLE={sprache:'',zeiten:STAPEL.zeiten.map(()=>true)},DE=new Set(STAPEL.deutsch);
const auswahl=w=>PLAYLIST.songs.filter(s=>(!w.sprache||DE.has(s[0])===(w.sprache==='de'))&&w.zeiten[STAPEL.zeiten.findIndex(z=>s[3]<=z.bis)]).map(s=>s[0]);
/* Spielstände aus Fassungen ohne einstellbares Spielende */
if(S&&S.max===undefined){S.p.forEach(p=>p.f=0);S.p[0].f=S.fehler||0;S.max=S.p.length===1?FEHLER:0;S.endlos=false;S.nur=ALLE;delete S.fehler}
/* Später ergänzte Songs in ein laufendes Spiel mischen; ihre Nummern sind höher als alle bisherigen. */
const HOECHSTE=Math.max(...PLAYLIST.songs.map(s=>s[0]));
if(S&&(S.bis||148)<HOECHSTE){S.stapel=mischen([...S.stapel,...auswahl(S.nur).filter(n=>n>(S.bis||148))]);S.bis=HOECHSTE;merke(ORT,S)}
const sicher=()=>merke(ORT,S),solo=()=>S.p.length===1,ich=()=>S.p[S.dran],zahl=(n,e,m)=>`${n}\u00a0${n===1?e:m}`;
const karten=n=>zahl(n,'Karte','Karten'),raus=p=>!!S.max&&p.f>=S.max,fehlerText=p=>`Fehler: ${p.f}${S.max?' von '+S.max:''}`;
const CHIP='<svg class="chip" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#161214"/><circle cx="20" cy="20" r="17" fill="#f2563f"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="#fff7e8" stroke-width="5" stroke-dasharray="5.7 5.69"/><circle cx="20" cy="20" r="10" fill="#fff7e8" stroke="#161214" stroke-width="2"/><circle cx="20" cy="20" r="5" fill="#f2563f"/></svg>';
const chips=n=>`<span class="chips" role="img" aria-label="${zahl(n,'Chip','Chips')}">${CHIP.repeat(n)||'<i></i>'}</span>`;
const PFEIL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 20L1 12l3-3 5 5L20 3l3 3z"/></svg>';
const PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/></svg>';
function mischen(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const passt=(reihe,i,j)=>(!i||lied[reihe[i-1]].jahr<=j)&&(i===reihe.length||j<=lied[reihe[i]].jahr);
/* Karte in der Übersicht, rechts die Zeichnung */
const zeile=n=>{const k=lied[n];return`<li class="karte" style="--f:${farbe(k.jahr)}"><button data-karte="${n}"><i></i>${ZEICHNUNG(n)}<b>${k.jahr}</b><span>${esc(k.titel)}</span><span>${esc(k.interpret)}</span></button></li>`};
const stand=()=>`<ul class="stand">${S.p.map((p,i)=>`<li ${i===S.dran?'aria-current="true"':''}><b>${esc(p.n)}${!solo()&&S.max?`<small>${raus(p)?'Ausgeschieden':fehlerText(p)}</small>`:''}</b><span>${solo()&&!S.endlos?`${p.k.length} von ${karten(ZIEL)}`:karten(p.k.length)}</span>${solo()?'':chips(p.c)}</li>`).join('')}</ul>${solo()?`<p class="klein">${fehlerText(S.p[0])}</p>`:''}`;

/* Personen festlegen */
function wahl(){beende();let namen=lies('spiel-namen',[]),n=Math.min(PERSONEN,Math.max(1,namen.length||2));const enden={allein:{endlos:false,max:FEHLER},gruppe:{endlos:false,max:0},...lies('spiel-ende',{})},nur={...ALLE,...lies('spiel-songs',{})},ende=()=>enden[n>1?'gruppe':'allein'];
seite(`${kopf('Spielen')}<p id="regel"></p><div class="feld"><h3 id="wieviele">Personen</h3><div class="zahlen" role="group" aria-labelledby="wieviele">${Array.from({length:PERSONEN},(_,i)=>`<button data-n="${i+1}">${i+1}</button>`).join('')}</div></div><div class="feld" id="namen"></div>
<section><h2>Spielende</h2><div class="paar" role="group" aria-label="Ziel"><button data-endlos="false">${karten(ZIEL)}</button><button data-endlos="true">Endlos</button></div>
<label class="feld"><h3 id="grenze"></h3><select id="max">${Array.from({length:FEHLER_MAX},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}<option value="0">Keine Grenze</option></select></label></section>
<section><h2>Songs</h2><div class="feld"><h3 id="spr">Sprache</h3><div class="drei" role="group" aria-labelledby="spr">${[['','Alle'],['de','Deutsch'],['andere','Andere']].map(([w,t])=>`<button data-sprache="${w}">${t}</button>`).join('')}</div></div>
<div class="feld"><h3 id="zr">Zeiträume</h3><div class="paar" role="group" aria-labelledby="zr">${STAPEL.zeiten.map((z,i,l)=>`<button data-zeit="${i}" style="--f:${z.farbe}">${PFEIL}<span>${!i?'bis '+z.bis:i===l.length-1?'ab '+(l[i-1].bis+1):l[i-1].bis+1+'–'+z.bis}</span></button>`).join('')}</div></div><p id="menge" role="status"></p></section>
<div class="unten"><button class="voll" id="los">Spiel beginnen</button></div>`);
const drueck=(q,f)=>m.querySelectorAll(q).forEach(b=>{const a=f(b);b.classList.toggle('voll',a);b.setAttribute('aria-pressed',a)});
const songs=()=>{drueck('[data-sprache]',b=>b.dataset.sprache===nur.sprache);m.querySelectorAll('[data-zeit]').forEach(b=>b.setAttribute('aria-pressed',nur.zeiten[b.dataset.zeit]));
const l=auswahl(nur).length,zuWenig=l<=n;$('#menge').textContent=!nur.zeiten.includes(true)?'Spiel nicht möglich: Kein Zeitraum ist gewählt.':zuWenig?`Spiel nicht möglich: Die Auswahl enthält nur ${zahl(l,'Song','Songs')}.`:`Ausgewählt: ${l} von ${zahl(PLAYLIST.songs.length,'Song','Songs')}`;$('#menge').className=zuWenig?'meldung':'';$('#los').disabled=zuWenig};
const mal=()=>{m.querySelectorAll('[data-n]').forEach(b=>{const a=+b.dataset.n===n;b.className=a?'voll':'';b.setAttribute('aria-pressed',a)});const e=ende(),f=e.max,stopp='bis alle Songs gespielt sind oder „Spiel beenden“ angetippt wird';
$('#regel').textContent=n>1?`Jede Person beginnt mit 1 Karte und ${CHIPS} Chips. ${e.endlos?`Gespielt wird, ${stopp}; die meisten Karten gewinnen.`:`Wer zuerst ${ZIEL} Karten hat, gewinnt.`}${f?` Wer ${f} Fehler hat, scheidet aus.`:''}`:`Das Spiel beginnt mit 1 Karte. ${e.endlos?`Gespielt wird, ${stopp}.${f?` Nach ${f} ${f>1?'Fehlern':'Fehler'} endet das Spiel vorher.`:''}`:`Ziel sind ${ZIEL} Karten${f?`, nach ${f} ${f>1?'Fehlern':'Fehler'} endet das Spiel`:''}.`}`;
$('#grenze').textContent=n>1?'Fehlergrenze je Person':'Fehlergrenze';$('#max').value=f;drueck('[data-endlos]',b=>b.dataset.endlos===String(e.endlos));
$('#namen').innerHTML='<h3>'+(n>1?'Namen':'Name')+'</h3>'+Array.from({length:n},(_,i)=>`<input type="text" maxlength="14" autocomplete="off" aria-label="Name von Person ${i+1}" placeholder="Person ${i+1}" value="${esc(namen[i]||'')}">`).join('');
m.querySelectorAll('#namen input').forEach((e,i)=>e.oninput=()=>namen[i]=e.value);songs()};mal();
m.querySelectorAll('[data-endlos]').forEach(b=>b.onclick=()=>{ende().endlos=b.dataset.endlos==='true';mal()});$('#max').onchange=e=>{ende().max=+e.target.value;mal()};
m.querySelectorAll('[data-sprache]').forEach(b=>b.onclick=()=>{nur.sprache=b.dataset.sprache;songs()});m.querySelectorAll('[data-zeit]').forEach(b=>b.onclick=()=>{const i=+b.dataset.zeit;nur.zeiten=nur.zeiten.map((a,j)=>j===i?!a:a);songs()});
m.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{n=+b.dataset.n;mal()});an('#zurueck',()=>start());
an('#los',()=>{namen=Array.from({length:n},(_,i)=>(namen[i]||'').trim());merke('spiel-namen',namen);merke('spiel-ende',enden);merke('spiel-songs',nur);const st=mischen(auswahl(nur));
S={p:namen.map((x,i)=>({n:x||'Person '+(i+1),k:[st.pop()],c:CHIPS,f:0})),dran:0,...ende(),nur,stapel:st,bis:HOECHSTE,lied:null,wahl:[],erg:null};S.lied=S.stapel.pop();sicher();zug()})}

/* Beginn eines Zuges */
function zug(){beende();wieder=false;S.seite='';sicher();seite(`${kopf(dran())}${stand()}<ol class="reihe">${ich().k.map(zeile).join('')}</ol><div class="unten"><button class="voll" id="hoer">Song hören</button><button id="ende">Spiel beenden</button></div>`);
an('#zurueck',()=>start());an('#hoer',hoer);oeffenbar(zug);endeAn()}
function zurueckgeben(){S.wahl.forEach(w=>{if(w[1]!==S.dran)S.p[w[1]].c++});S.wahl=[]}
function endeAn(){an('#ende',()=>{const b=$('#ende');if(b.dataset.sicher){if(S.endlos){zurueckgeben();return schluss(true)}S=null;sicher();return start()}b.dataset.sicher=1;b.textContent=S.endlos?'Ergebnis zeigen':'Spielstand löschen'})}
const beenden=()=>wieder?'<button id="ende">Spiel beenden</button>':'';
/* Karte der Zeitreihe groß zeigen, umdrehen und ihren Song abspielen. Der Song des laufenden Zuges ist dann angehalten und startet danach nicht von selbst. */
const DREH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 0 1 7.4 5H22l-4 5-4-5h2.1A5 5 0 0 0 7.6 9.6L5.200 7.800A8 8 0 0 1 12 4zM6 10l4 5H7.900a5 5 0 0 0 8.500-.6l2.400 1.800A8 8 0 0 1 4.600 15H2z"/></svg>';
function oeffenbar(zurueck){m.querySelectorAll('[data-karte]').forEach(b=>b.onclick=()=>{const y=scrollY;karte(+b.dataset.karte,()=>{zurueck();scrollTo(0,y)})})}
function karte(n,zurueck){beende();seite(`${kopf('Karte','Zeitreihe')}${spielkarte(n)}<p id="lage" role="status" hidden></p><div class="unten"><a class="spotify" target="_blank" rel="noopener" hidden>${LOGO}Auf Spotify öffnen</a><button id="wenden" class="mitbild">${DREH}<span>Karte umdrehen</span></button><button id="ton" class="voll mitbild"></button></div>`);umdrehen(false);
const wende=()=>m.classList.toggle('gewendet');an('#wenden',wende);an('.wende',wende);an('#zurueck',zurueck);
const mal=h=>{const z=h?.z,f=h?.fehler&&(z==='fehler'||z==='bereit'),hilfe=z==='fehler'&&anmeldeHilfe(h.fehler.art),b=$('#ton'),l=$('#lage'),a=$('.spotify');
const [bild,t,tut]=hilfe?['',...hilfe]:z==='laeuft'?[PAUSE,'Anhalten',()=>anhalten(h)]:z==='pause'?[PLAY,'Weiter abspielen',()=>antippen(h)]:[PLAY,'Song abspielen',()=>nachhoeren(lied[n],mal)];
b.innerHTML=`${bild}<span>${t}</span>`;b.onclick=tut;b.disabled=z==='laden'||z==='startet';l.className=f?'meldung':'mitte';l.hidden=!h;l.textContent=!h?'':f?h.fehler.message:{laden:'Song wird geladen.',startet:'Der Song beginnt.',laeuft:'Der Song läuft.',pause:'Angehalten.',ende:'Der Song ist zu Ende.'}[z]||'';
a.hidden=!h?.song;if(h?.song)a.href=h.song.adresse};mal()}
const dran=()=>solo()?'Spielen':esc(ich().n)+' ist dran';
const hoer=()=>{S.seite='hoeren';sicher();hoeren({...lied[S.lied],spiel:true})};

/* Song suchen: Findet Spotify keine sichere Originalfassung, wird der nächste Song gezogen. */
async function laden(h){try{for(let i=0;;i++){const k=lied[S.lied],id=await suchen(k,()=>H===h);if(H!==h)return;
if(id){h.song=await songLaden(k,id);if(H!==h)return;h.k={...k,spiel:true};await W.vorbereiten();if(H===h&&h.z==='laden')setze(h,'bereit');return}
if(i>7||!S.stapel.length)throw new Stoerung('song',NICHT);S.lied=S.stapel.pop();sicher()}}catch(e){fehl(h,e)}}
function neuesLied(){zurueckgeben();if(!S.stapel.length)return schluss();S.lied=S.stapel.pop();sicher();hoer()}
const knoepfe=(ok,gehoert)=>`<button class="${gehoert?'voll':''}" id="ordnen" ${ok?'':'disabled'}>Einordnen</button>${solo()?'':`<button id="skip" class="mitchip" aria-label="Song überspringen, kostet 1 Chip" ${ok&&ich().c?'':'disabled'}><span>Song überspringen für</span>${CHIP}</button>`}${beenden()}`;
function verbinde(h){endeAn();an('#ordnen',()=>ordnen(h.song));an('#skip',()=>{ich().c--;neuesLied()})}

/* Einordnen: Zuerst wählt die Person am Zug eine Stelle, danach können andere je 1 Chip auf eine andere Stelle setzen. */
function ordnen(song){beende();S.seite='ordnen';if(song)S.rot=song.nichtJugendfrei;sicher();let wer=S.dran;
seite(`${kopf(dran())}<div class="klebt"><p id="lage" role="status"></p>${solo()?'':`<div class="wer" role="group" aria-label="Person">${S.p.map((p,i)=>`<button data-p="${i}"></button>`).join('')}</div>`}</div><ol class="reihe">${ich().k.map((n,i)=>`<li class="stelle"><button class="platz" data-i="${i}"></button></li>${zeile(n)}`).join('')}<li class="stelle"><button class="platz" data-i="${ich().k.length}"></button></li></ol><div class="unten"><button class="voll" id="auf">Auflösen</button><button id="nochmal">Song noch einmal hören</button>${beenden()}</div>`);endeAn();
const von=i=>S.wahl.find(w=>w[1]===i),an_=i=>S.wahl.find(w=>w[0]===i);
const mal=()=>{const fest=!!von(S.dran);if(!fest)wer=S.dran;$('#auf').disabled=!fest;
$('#lage').textContent=wer===S.dran?solo()?'Stelle für den Song wählen.':`${ich().n} wählt die Stelle für den Song.`:von(wer)?`${S.p[wer].n} hat 1\u00a0Chip gesetzt.`:`${S.p[wer].n} setzt 1\u00a0Chip auf eine andere Stelle.`;
m.querySelectorAll('[data-p]').forEach(b=>{const i=+b.dataset.p,p=S.p[i];b.innerHTML=`<span>${esc(p.n)}</span>${i===S.dran?'':chips(p.c)}`;b.className=i===wer?'voll':'';b.setAttribute('aria-pressed',i===wer);b.disabled=i!==S.dran&&(raus(p)||!fest||!p.c&&!von(i))});
m.querySelectorAll('.platz').forEach(b=>{const i=+b.dataset.i,w=an_(i),l=ich().k.length;b.innerHTML=(w?w[1]===S.dran?PFEIL:CHIP:PLUS)+`<span>${w?esc(S.p[w[1]].n):!i?'Früher einordnen':i===l?'Später einordnen':'Hier einordnen'}</span>`;b.classList.toggle('voll',!!w);b.disabled=!!w&&w[1]!==wer})};
m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{wer=+b.dataset.p;mal()});
m.querySelectorAll('.platz').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,w=von(wer),neu=!w||w[0]!==i;if(wer!==S.dran){if(!w)S.p[wer].c--;else if(!neu)S.p[wer].c++}
if(w&&neu)w[0]=i;else if(w)S.wahl.splice(S.wahl.indexOf(w),1);else S.wahl.push([i,wer]);
if(!von(S.dran)){S.wahl.forEach(x=>S.p[x[1]].c++);S.wahl=[]}sicher();mal()});
an('#zurueck',()=>start());an('#nochmal',hoer);an('#auf',aufloesen);oeffenbar(()=>ordnen());mal()}

/* Auflösen: Stimmt die Stelle der Person am Zug, erhält sie die Karte, sonst die erste Person, die auf eine richtige Stelle gesetzt hat. */
function aufloesen(){const j=lied[S.lied].jahr,r=ich().k,gut=S.wahl.filter(w=>passt(r,w[0],j)),w=gut.find(x=>x[1]===S.dran)||gut[0];
if(w){const k=S.p[w[1]].k;let i=w[0];if(w[1]!==S.dran){i=k.findIndex(n=>lied[n].jahr>j);if(i<0)i=k.length}k.splice(i,0,S.lied)}if(w?.[1]!==S.dran)ich().f++;
S.erg={wer:w?w[1]:null,rot:S.rot,chip:false};S.wahl=[];sicher();ergebnis(true)}
function fertig(){return!S.endlos&&S.p.some(p=>p.k.length>=ZIEL)||S.p.every(raus)||!S.stapel.length}
/* Nächste Person, die nicht ausgeschieden ist */
function naechste(){let i=S.dran;do i=(i+1)%S.p.length;while(raus(S.p[i]));return i}
/* Spielkarte im Aufbau der gedruckten Karten, Maße in mm. bild: Strahlenkranz, Scheibe und Zeichnung */
const KRANZ='<svg class="kranz" viewBox="-67 -67 134 134" aria-hidden="true">'+Array.from({length:48},(_,i)=>{const h=[19,8,14,8][i%4];return`<rect x="-1.3" y="${-40-h}" width="2.6" height="${2+h}" rx="1.3" fill="#fff7e8" transform="rotate(${i*7.5})"/>`}).join('')+'</svg>';
const bild=n=>`<div class="bild">${KRANZ}<i></i>${ZEICHNUNG(n)}</div>`;
const rand=j=>`style="margin-left:${j<2000?-.103:-.033}em"`;
const VON=1979,BIS=2027,skala=j=>{const x=a=>(Math.min(Math.max(a,VON),BIS)-VON)/(BIS-VON)*53;let a=VON;return`<svg class="skala" viewBox="0 0 53 2.6" aria-hidden="true">${STAPEL.zeiten.map(z=>{const b=z.bis+1,r=`<rect x="${x(a)}" width="${x(b)-x(a)+.02}" height="2.6" fill="${z.farbe}"/>`;a=b;return r}).join('')}<rect x="${Math.max(0,x(j+.5)-.6)}" y="-1.2" width="1.2" height="3.8" fill="#fff7e8"/></svg>`};
const spielkarte=n=>{const k=lied[n];return`<div class="spielkarte"><div class="wende"><div class="seite vorn" aria-hidden="true">${SCHEIBE}<b>Hip Hopster</b></div><div class="seite hinten" style="--f:${farbe(k.jahr)}"><b class="kjahr" ${rand(k.jahr)}>${k.jahr}</b>${bild(n)}<div class="band"><h2>${esc(k.titel)}</h2><h3>${esc(k.interpret)}</h3></div>${skala(k.jahr)}</div></div></div>`};
const gewonnen=p=>`<ol class="gewonnen">${p.k.map((n,i)=>`<li style="--f:${farbe(lied[n].jahr)};--i:${Math.min(i,14)}"><b ${rand(lied[n].jahr)}>${lied[n].jahr}</b>${bild(n)}</li>`).join('')}</ol>`;
/* Nach dem Aufbau: lange Titel kleiner setzen. neu: Die Karte liegt zuerst verdeckt und dreht sich dann um. Beim Fortsetzen eines Spiels liegt sie gleich offen. */
function umdrehen(neu=true){const h2=$('.band h2');if(h2.offsetHeight>2.5*parseFloat(getComputedStyle(h2).lineHeight))h2.classList.add('lang');if(neu===true)m.classList.add('verdeckt'),setTimeout(()=>m.classList.remove('verdeckt'),600)}
function ergebnis(neu=false){beende();wieder=false;const k=lied[S.lied],e=S.erg,n=ich().n,t=e.wer===null?`Falsch eingeordnet: Niemand erhält die Karte.`:e.wer===S.dran?`Richtig eingeordnet: ${n} erhält die Karte.`:`${S.p[e.wer].n} hat richtig gesetzt und erhält die Karte.`,ende=fertig();
seite(`${kopf('Auflösung')}${spielkarte(S.lied)}<div class="danach"><p><b>${esc(solo()&&e.wer===null?'Falsch eingeordnet: Die Karte fällt weg.':t)}</b></p>${!solo()&&raus(ich())?`<p>${esc(n)} scheidet aus: Die Fehlergrenze ist erreicht.</p>`:''}${e.rot?'<p class="klein">Text nicht jugendfrei</p>':''}<div id="punkte"></div></div><div class="unten danach">${ende||solo()||raus(ich())?'':'<button id="genannt" class="mitchip"></button>'}<button class="voll" id="weiter">${ende?'Ergebnis zeigen':solo()?'Nächster Song':esc(S.p[naechste()].n)+' ist dran'}</button></div>`);
umdrehen(neu);
const mal=()=>{$('#punkte').innerHTML=stand();const b=$('#genannt');if(b){b.innerHTML=`<span>Interpret und Titel genannt</span><span>+</span>${CHIP}`;b.setAttribute('aria-label','Interpret und Titel genannt, bringt 1 Chip');b.setAttribute('aria-pressed',e.chip);b.disabled=!e.chip&&ich().c>=CHIPS_MAX}};mal();
an('#genannt',()=>{e.chip=!e.chip;ich().c+=e.chip?1:-1;sicher();mal()});
an('#zurueck',()=>start());an('#weiter',()=>{if(ende)return schluss();S.erg=null;S.dran=naechste();S.lied=S.stapel.pop();sicher();zug()})}

/* beendet: Das Spiel ohne festes Ziel wurde über „Spiel beenden“ beendet. */
function schluss(beendet){beende();const h=Math.max(...S.p.map(p=>p.k.length)),erste=S.p.filter(p=>p.k.length===h),t=solo()?!S.endlos&&h>=ZIEL?'Ziel erreicht':raus(S.p[0])?'Fehlergrenze erreicht':beendet===true?'Spiel beendet':'Alle Songs gespielt':erste.length>1?`Gleichstand: ${erste.map(p=>p.n).join(', ')}`:`${erste[0].n} gewinnt`;
seite(`${kopf('Spielende')}<h2>${esc(t)}</h2>${erste.map(p=>(erste.length>1?`<h3>${esc(p.n)}</h3>`:'')+gewonnen(p)).join('')}${stand()}<div class="unten"><button class="voll" id="neu">Neues Spiel</button></div>`,'',true);S=null;sicher();an('#zurueck',()=>start());an('#neu',wahl)}
return{KRANZ,CHIP,allein:solo,da:()=>!!S,start(){if(!S)return wahl();if(S.erg)return ergebnis();if(S.seite==='hoeren'||S.seite==='ordnen'||S.wahl.length)wieder=true;S.seite==='hoeren'?hoer():wieder?ordnen():zug()},laden,spielkarte,umdrehen,anderer:neuesLied,dran,knoepfe,verbinde,beenden,_s:()=>S}})();
