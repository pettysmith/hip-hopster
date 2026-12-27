'use strict';
const W=SpotifyWiedergabe;W._wieder?.();
const m=document.getElementById('m');
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg>';
const LOGO='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#161214" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>';
const SCHEIBE=`<svg class="scheibe" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="100" fill="#161214"/>${[92,84,76,68,60,52].map(r=>`<circle r="${r}" fill="none" stroke="#fff7e8" stroke-opacity=".28" stroke-width="1"/>`).join('')}<path d="M0 0L-34-94A100 100 0 0 1 34-94zM0 0L34 94A100 100 0 0 1-34 94z" fill="#fff7e8" fill-opacity=".14"/><circle r="38" fill="#ffc62e"/></svg>`;
/* LIED: alle Songs nach Songnummer. satz ist der Eintrag in PLAYLIST und dient der Suche, titel ist die Schreibweise auf der Karte. */
const CODE=Object.fromEntries(Object.entries(STAPEL.codes).map(([c,n])=>[n,c])),typo=s=>s.replace(/(^|[\s(])'(?=\w+')/g,'$1‘').replace(/'/g,'’');
const LIED=Object.fromEntries(PLAYLIST.songs.map(s=>[s[0],{nr:s[0],id:CODE[s[0]],interpret:typo(s[1]),titel:typo(s[2]),jahr:s[3],satz:s}]));
const farbe=j=>STAPEL.zeiten.find(z=>j<=z.bis).farbe;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const zeit=s=>{s=Math.max(0,Math.round(s));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}\u00a0min`};
const lies=(k,a)=>{try{return JSON.parse(localStorage.getItem(k))??a}catch(e){return a}},merke=(k,w)=>{try{localStorage.setItem(k,JSON.stringify(w))}catch(e){}};
let zuordnung=lies('zuordnung',{});const kennung=k=>zuordnung[k.id]?.kennung;
/* Song bei Spotify suchen: Eine gewählte Fassung geht vor, sonst die erste sichere Originalfassung. Ergebnis: Kennung oder undefined */
const SUCHE='songs-1';let fund=lies(SUCHE,{});const ort=k=>k.satz[1]+' | '+k.satz[2];
async function suchen(k,gilt){const da=kennung(k)||fund[ort(k)];if(da)return da;
for(const q of AUSWAHL.suchtext(k.satz)){const l=await W.finde(q);if(!gilt())return;const t=AUSWAHL.waehle(k.satz,l);if(t){merke(SUCHE,(fund[ort(k)]=t.kennung,fund));return t.kennung}}}
async function songLaden(k,id){try{return await W.song(id)}catch(e){if(e.art==='song'&&fund[ort(k)]===id){delete fund[ort(k)];merke(SUCHE,fund)}throw e}}
const NICHT='Song nicht verfügbar: Spotify hat die Originalfassung nicht gefunden.';
let strom=null,lauf=0,leser=false,laut=lies('lautstaerke',.8);
const $=s=>m.querySelector(s),an=(s,f)=>{const e=$(s);if(e)e.onclick=f};
function seite(html,grund,strahl){lauf++;if(strom){strom.getTracks().forEach(t=>t.stop());strom=null}
document.body.className=strahl?'strahl':'';document.documentElement.style.background=grund||'';document.querySelector('meta[name=theme-color]').content=grund||'#ffc62e';m.className='';m.innerHTML=html;scrollTo(0,0);return lauf}
const HAUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L1 12h3v9h6v-6h4v6h6v-9h3z"/></svg>';
const LINKS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3L2 12l9 9 2.5-2.5L9 14h13v-4H9l4.5-4.5z"/></svg>';
const kopf=(t,z)=>`<div class="kopf"><h3>${t}</h3><button id="zurueck">${z?LINKS:HAUS}<span>${z||'Startseite'}</span></button></div>`;
const stoerung=e=>e instanceof Stoerung?e:(console.error(e),new Stoerung('dienst','Wiedergabe nicht möglich: In der App ist ein Fehler aufgetreten.'));

/* Einführung: erscheint beim ersten Öffnen von selbst, danach über das Hauptmenü */
const kaertchen=(j,f)=>`<li style="--f:${f}"><b>${j}</b><div class="bild">${SPIEL.KRANZ}<i></i>${SCHEIBE}</div></li>`,TELEFON=i=>`<svg viewBox="0 0 240 160" aria-hidden="true">${i}</svg>`;
const SCHRITTE=[
['Songs nach Jahr ordnen','Ein Song läuft und kommt nach seinem Erscheinungsjahr an die richtige Stelle der eigenen Zeitreihe. Wer zuerst 10 Karten hat, gewinnt.',()=>`<ol class="gewonnen">${kaertchen(1988,'#ff8a1f')}<li class="luecke"><b>?</b></li>${kaertchen(2012,'#52c76a')}</ol>`],
['Mit oder ohne gedruckte Karten','„Spielen“ braucht keine gedruckten Karten: Die App wählt die Songs, für 1 bis 6 Personen. „Mit Karten spielen“ scannt den QR-Code gedruckter Karten. Die Druckdateien stehen unter „Karten drucken“.',()=>TELEFON('<g stroke="#161214" stroke-width="5" stroke-linejoin="round"><rect x="24" y="24" width="80" height="112" rx="8" fill="#ffc62e"/><path d="M24 104h80v24q0 8-8 8H32q-8 0-8-8z" fill="#161214"/><rect x="146" y="12" width="70" height="136" rx="12" fill="#161214"/></g><rect x="37" y="37" width="54" height="54" rx="4" fill="#fff"/><path d="M42 42h16v16H42zM70 42h16v16H70zM42 70h16v16H42zM64 64h8v8h-8zM76 68h10v6H76zM66 78h8v8h-8zM78 80h8v6h-8z" fill="#161214"/><path d="M47 47h6v6h-6zM75 47h6v6h-6zM47 75h6v6h-6z" fill="#fff"/><rect x="152" y="24" width="58" height="108" rx="4" fill="#fff7e8"/><g fill="none" stroke="#161214" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M160 62V52h10M192 52h10v10M202 92v10h-10M170 102h-10V92M168 77h26"/></g>')],
['Spiel einstellen',`Nach „Spielen“ sind Personen, Spielende, Fehlergrenze, Sprache und Zeiträume wählbar. Voreingestellt sind 10 Karten als Ziel und alle ${PLAYLIST.songs.length} Songs. „Endlos“ läuft ohne festes Ziel.`,()=>TELEFON(STAPEL.zeiten.map((z,i)=>`<g transform="translate(${i%2*108+16} ${(i>>1)*48+10})"><rect x="2.500" y="2.500" width="95" height="35" rx="8" fill="${z.farbe}" stroke="#161214" stroke-width="5"/><path d="M16 20l7 7 13-14" fill="none" stroke="#161214" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 20h34" stroke="#161214" stroke-width="5" stroke-linecap="round"/></g>`).join(''))],
['Song hören','Wiedergabe antippen und das Telefon mit dem Bildschirm nach unten ablegen, beim Anheben hält der Song an. Mit „Ohne Umdrehen“ läuft er auch bei sichtbarem Bildschirm. Das ist voreingestellt, wenn 1 Person ohne gedruckte Karten spielt.',()=>TELEFON('<g stroke="#161214" stroke-width="5" stroke-linejoin="round"><rect x="22" y="20" width="66" height="120" rx="12" fill="#161214"/><rect x="152" y="20" width="66" height="120" rx="12" fill="#fff7e8"/></g><rect x="28" y="32" width="54" height="94" rx="4" fill="#fff7e8"/><circle cx="55" cy="79" r="20" fill="#161214"/><path d="M49 68v22l18-11z" fill="#ffc62e"/><circle cx="168" cy="37" r="6" fill="#161214"/><path d="M100 66q20-18 38 0M140 52v16h-16" fill="none" stroke="#161214" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M174 104V82l22-5v22" fill="none" stroke="#161214" stroke-width="5" stroke-linejoin="round"/><circle cx="169" cy="104" r="6" fill="#161214"/><circle cx="191" cy="99" r="6" fill="#161214"/>')],
['Einordnen und auflösen','Zuerst die vermutete Stelle in der Zeitreihe wählen, danach „Auflösen“ antippen. Die Karte dreht sich um und zeigt Jahr, Titel und Interpret.',()=>`<ol class="gewonnen">${kaertchen(1988,'#ff8a1f')}${kaertchen(1996,'#f2563f')}${kaertchen(2012,'#52c76a')}</ol>`],
['Chips einsetzen','Ab 2 Personen erhält jede Person 2 Chips. 1 Chip überspringt den eigenen Song oder setzt im Zug einer anderen Person auf eine andere Stelle. Interpret und Titel nennen bringt 1 Chip.',()=>`<div class="gross">${SPIEL.CHIP.repeat(2)}</div>`],
['Spotify verbinden','Die Songs kommen von Spotify. Zum Abspielen ist eine Anmeldung mit Spotify Premium nötig.',()=>`<div class="gross">${LOGO}</div>`]];
function einfuehrung(i=0){beende();const l=W.angemeldet()?SCHRITTE.slice(0,-1):SCHRITTE,[t,x,b]=l[i],ende=i===l.length-1;merke('einfuehrung',1);
seite(`${kopf('Einführung')}<div class="schau">${b()}</div><div class="schritt"><p class="klein">Schritt ${i+1} von ${l.length}</p><h2>${t}</h2><p>${x}</p></div><div class="unten paar"><button id="davor" ${i?'':'disabled'}>Zurück</button><button class="voll" id="danach">${ende?'Fertig':'Weiter'}</button></div>`);
an('#zurueck',()=>start());an('#davor',()=>einfuehrung(i-1));an('#danach',()=>ende?start():einfuehrung(i+1))}

/* Startseite */
const ZEICHEN={karten:'<path d="M2 2h8v8H2zm3 3v2h2V5zM14 2h8v8h-8zm3 3v2h2V5zM2 14h8v8H2zm3 3v2h2v-2zM14 14h3v3h-3zM19 14h3v3h-3zM14 19h3v3h-3zM19 19h3v3h-3z"/>',
einf:'<path d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm-1.700 17.500h3.400v-8h-3.400zM12 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill-rule="evenodd"/>',
regeln:'<path d="M2 4h3v3H2zM8 4h14v3H8zM2 10.500h3v3H2zM8 10.500h14v3H8zM2 17h3v3H2zM8 17h14v3H8z"/>',
druck:'<path d="M6 1h12v6H6zM2 8h20v10h-4v-4H6v4H2zM8 16h8v7H8z"/>',
einst:'<path d="M2 5h9V2h4v3h7v3h-7v3h-4V8H2zM2 16h3v-3h4v3h13v3H9v3H5v-3H2z"/>',
geraet:'<path d="M5 1h14v22H5zm7 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z" fill-rule="evenodd"/>',
song:'<path d="M8 3l13-2v15.500a3.500 3.500 0 1 1-3-3.400V7.500L11 8.600V19a3.500 3.500 0 1 1-3-3.400z"/>',
liste:'<path d="M2 4h13v3H2zM2 10h13v3H2zM2 16h8v3H2zM17 13h3v3h3v3h-3v3h-3v-3h-3v-3h3z"/>',
geld:'<path d="M3 1h18v22H3zM6 4v4h12V4zM6 11v3h3v-3zM10.500 11v3h3v-3zM15 11v3h3v-3zM6 16v3h3v-3zM10.500 16v3h3v-3zM15 16v3h3v-3z" fill-rule="evenodd"/>',
ab:'<path d="M2 2h11v5h-3V5H5v14h5v-2h3v5H2zM16 6l6 6-6 6v-4H8v-4h8z"/>'};
const zch=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ZEICHEN[n]}</svg>`,VOR='<svg class="vor" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2l10 10L7 22l-3-3 7-7-7-7z"/></svg>';
const punkte=l=>`<ul class="menue">${l.map(([id,z,t,k])=>`<li><button id="${id}">${zch(z)}<span>${t}${k?`<small>${k}</small>`:''}</span>${id==='ab'?'':VOR}</button></li>`).join('')}</ul>`;
function start(fehler){beende();const an1=W.angemeldet(),da=W.eingerichtet();
seite(`<h1>Hip Hopster</h1>${fehler||!da?`<p class="meldung" role="status">${esc(fehler?fehler.message:'Spotify nicht verfügbar: Die Client-ID ist nicht eingetragen.')}</p>`:''}
<div class="unten">${an1?`<button class="voll mitbild" id="solo">${PLAY}<span>${SPIEL.da()?'Spiel fortsetzen':'Spielen'}</span></button><button class="mitbild" id="scan">${zch('karten')}<span>Mit Karten spielen</span></button>`:`<button class="voll mitbild" id="anmelden" ${da?'':'disabled'}>${LOGO.replace('#161214','currentColor')}<span>Mit Spotify anmelden</span></button>`}</div>
${punkte([['einf','einf','Einführung'],['regeln','regeln','Spielregeln'],['drucken','druck','Karten drucken'],...(an1?[['einst','einst','Einstellungen']]:[])])}`,'',true);
an('#scan',()=>scannen());an('#einf',()=>einfuehrung());an('#regeln',()=>{seite(`${kopf('Spielregeln')}<div class="regeln">${REGELN}</div>`);an('#zurueck',()=>start())});an('#solo',()=>SPIEL.start());an('#einst',einstellungen);an('#drucken',drucken);an('#anmelden',()=>W.anmelden())}
function einstellungen(){beende();const g=W.geraet();seite(`${kopf('Einstellungen')}${punkte([['geraet','geraet','Abspielgerät',esc(g?g.name:'Dieses Gerät')],['pruefen','song','Falsche Songs korrigieren','Verrät Lösungen'],['liste','liste','Playlist in Spotify anlegen','Verrät Lösungen'],['ab','ab','Von Spotify abmelden']])}`);
an('#zurueck',()=>start());an('#geraet',()=>geraete(true));an('#pruefen',()=>zuordnen());an('#liste',()=>playlist());an('#ab',()=>{W.abmelden();start()})}

/* Karte scannen */
/* weiter: Nach „Nächste Karte scannen“ liegt die letzte Karte oft noch im Bild. Sie öffnet sich erst wieder, wenn sie kurz daraus verschwunden war. */
let gescannt='';function scannen(weiter){beende();if(weiter!==true)gescannt='';seite(`${kopf('Mit Karten spielen')}<div class="sucher"><video playsinline muted hidden></video><p id="lage">Kamera startet.</p></div>
<p id="hinweis" class="meldung" role="status" hidden></p><div class="unten"><div class="code"><input type="text" id="code" aria-label="Kartencode" placeholder="Kartencode, 4 Zeichen" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false"><button disabled>Öffnen</button></div></div>`);
an('#zurueck',()=>start());const inp=$('#code'),b=$('.code button');
inp.oninput=()=>{b.disabled=inp.value.trim().length!==4;$('#hinweis').hidden=true};b.onclick=()=>oeffnen(inp.value);inp.onkeydown=e=>{if(e.key==='Enter'&&!b.disabled)oeffnen(inp.value)};kamera()}
function oeffnen(t){const c=String(t).trim().toUpperCase();if(Object.hasOwn(STAPEL.codes,c)){hoeren(LIED[STAPEL.codes[c]]);return true}const h=$('#hinweis');h.textContent='Karte unbekannt: Der Code gehört nicht zu diesem Stapel.';h.hidden=false;return false}
async function kamera(){const ich=lauf,lage=$('#lage'),v=$('video');const aus=g=>{if(ich===lauf){lage.hidden=false;lage.textContent='Kamera nicht verfügbar: '+g}};
if(!navigator.mediaDevices?.getUserMedia)return aus('Der Browser gibt sie nur über eine sichere Verbindung (https) frei.');
let s;try{s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}})}catch(e){return aus(e.name==='NotAllowedError'?'Der Zugriff ist nicht erlaubt.':e.name==='NotFoundError'?'Das Gerät hat keine Kamera.':'Eine andere App verwendet sie.')}
if(ich!==lauf){s.getTracks().forEach(t=>t.stop());return}
strom=s;v.srcObject=s;try{await v.play()}catch(e){}v.hidden=false;lage.hidden=true;
const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});let letzter=gescannt,ohne=0,seit=0;const nochDa='Karte bereits gescannt: Sie liegt noch vor der Kamera.';
if(!leser){ZXingWASM.prepareZXingModule({overrides:{locateFile:(p,a)=>p.endsWith('.wasm')?new URL('leser.wasm',document.baseURI).href:a+p}});leser=true}
const takt=async()=>{if(ich!==lauf)return;if(v.videoWidth){const q=Math.min(v.videoWidth,v.videoHeight),z=Math.min(720,q);c.width=c.height=z;x.drawImage(v,(v.videoWidth-q)/2,(v.videoHeight-q)/2,q,q,0,0,z,z);
let r;try{[r]=await ZXingWASM.readBarcodes(x.getImageData(0,0,z,z),{formats:['QRCode'],tryHarder:true,maxNumberOfSymbols:1})}catch(e){s.getTracks().forEach(t=>t.stop());v.hidden=true;return aus('Der Kartenleser konnte nicht geladen werden.')}
if(ich!==lauf)return;const t=r?.text||'',h=$('#hinweis');
if(!t){if(++ohne>4){letzter='';seit=0;if(h.textContent===nochDa)h.hidden=true}}else{ohne=0;if(t!==letzter){letzter=t;gescannt=t;if(oeffnen(t))return}else if(t===gescannt&&++seit>8&&h.hidden&&Object.hasOwn(STAPEL.codes,t.trim().toUpperCase())){h.textContent=nochDa;h.hidden=false}}}setTimeout(takt,120)};takt()}

/* Lage des Telefons: -1 Bildschirm unten, +1 Bildschirm oben */
const Lage={wert:null,da:false,_h(e){if(e.beta==null)return;Lage.da=true;const r=Math.PI/180;Lage.wert=Math.cos(e.beta*r)*Math.cos(e.gamma*r);Lage.f?.(Lage.wert)},f:null,
async an(){try{if(typeof DeviceOrientationEvent==='undefined')return false;if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return false}catch(e){return false}
addEventListener('deviceorientation',Lage._h);for(let i=0;i<10&&!Lage.da;i++)await new Promise(r=>setTimeout(r,60));return Lage.da},
aus(){removeEventListener('deviceorientation',Lage._h);Lage.f=null;Lage.da=false;Lage.wert=null}};
let wach=null;async function wachHalten(){try{wach=await navigator.wakeLock?.request('screen')}catch(e){}}

/* Hören mit oder ohne Umdrehen: getrennt gemerkt für Karten, Gruppe und allein. Nur allein ist „Ohne Umdrehen“ voreingestellt. */
const UM=k=>'umdrehen-'+(!k.spiel?'karten':SPIEL.allein()?'allein':'gruppe'),mitUm=k=>lies(UM(k),UM(k)!=='umdrehen-allein');
const PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>';
/* Song hören. Zustände: laden, bereit, wartet, zaehlt, startet, laeuft, pause, ende, fehler */
let H=null;
function beende(){if(!H)return;const h=H;H=null;clearInterval(h.uhr);clearTimeout(h.zaehl);Lage.aus();try{wach?.release()}catch(e){}wach=null;if(h.begonnen)tu(()=>W.pause()).catch(()=>{})}
let kette=Promise.resolve();const tu=f=>{const p=kette.then(f);kette=p.catch(()=>{});return p};
function hoeren(k){beende();const h=H={k,z:'laden',song:null,begonnen:false,um:mitUm(k)};zeigen();
if(k.spiel)return SPIEL.laden(h);
(async()=>{try{const id=await suchen(k,()=>H===h);if(H!==h)return;if(!id)throw new Stoerung('song',NICHT);h.song=await songLaden(k,id);if(H!==h)return;await W.vorbereiten();if(H===h&&h.z==='laden')setze(h,'bereit')}catch(e){fehl(h,e)}})()}
function fehl(h,e){if(H!==h)return;h.fehler=stoerung(e);if(h.begonnen){h.begonnen=false;tu(()=>W.pause()).catch(()=>{})}clearInterval(h.uhr);clearTimeout(h.zaehl);
if(h.fehler.art==='tippen'){h.sensor=undefined;Lage.aus();return setze(h,'bereit')}setze(h,'fehler')}
function setze(h,z){if(H!==h||h.z===z)return;h.z=z;zeigen()}
/* Song einer offenen Karte abspielen: malen(h) zeigt jeden neuen Zustand an. */
function nachhoeren(k,malen){beende();W.antippen();const h=H={k,z:'laden',song:null,begonnen:false,um:false,malen};wachHalten();zeigen();
(async()=>{try{const id=await suchen(k,()=>H===h);if(H!==h)return;if(!id)throw new Stoerung('song',NICHT);h.song=await songLaden(k,id);if(H!==h)return;await W.vorbereiten();if(H===h)abspielen(h)}catch(e){fehl(h,e)}})()}
const anmeldeHilfe=a=>a==='anmeldung'?['Mit Spotify anmelden',()=>W.anmelden()]:a==='premium'||a==='konto'?['Mit anderem Konto anmelden',()=>{W.abmelden();W.anmelden()}]:null;
function zeigen(){if(H.malen)return H.malen(H);const h=H,z=h.z,k=h.k,name=k.spiel?SPIEL.dran():'Song',folge=k.spiel?SPIEL.knoepfe(z!=='laden',h.gehoert):`<button class="${z==='fehler'?'':'voll'}" id="loesung">Auflösen</button><button id="weiter">Nächste Karte scannen</button>`;
if(z==='laeuft'&&(h.um||h.daten)){const s=h.song;seite(`<div class="lauf">${s.bild?`<img alt="" src="${esc(s.bild)}">`:''}<div><h3>${esc(s.titel)}</h3><p>${esc(s.interpret)}</p></div><a class="spotify" href="${esc(s.adresse)}" target="_blank" rel="noopener">${LOGO}Auf Spotify öffnen</a></div><div class="unten"><button class="voll" id="pause">Anhalten</button></div>`);
an('#pause',()=>anhalten(h));return}
if(z==='fehler'){const a=h.fehler.art,b=anmeldeHilfe(a)||(a==='song'&&k.spiel?['Anderen Song ziehen',()=>SPIEL.anderer()]:['Erneut versuchen',()=>hoeren(k)]);
seite(`${kopf(name)}<p class="meldung" role="status">${esc(h.fehler.message)}</p><div class="unten">${b?`<button class="voll" id="tun">${b[0]}</button>`:''}${a==='geraet'?'<button id="anderes">Abspielgerät wählen</button>':''}${k.spiel?SPIEL.beenden():folge}</div>`);
if(b)an('#tun',b[1]);an('#anderes',geraete)}
else{const T={laden:'Song wird geladen.',bereit:h.fehler?h.fehler.message:h.um?'Wiedergabe antippen, danach das Telefon mit dem Bildschirm nach unten ablegen.':'Wiedergabe antippen.',laeuft:'Der Song läuft.',wartet:'Der Song beginnt, sobald das Telefon mit dem Bildschirm nach unten liegt.',zaehlt:'Das Telefon jetzt mit dem Bildschirm nach unten ablegen.',startet:'Der Song beginnt.',pause:h.sensor?'Angehalten. Der Song läuft weiter, sobald das Telefon umgedreht und abgelegt ist.':'Angehalten.',ende:'Der Song ist zu Ende.'}[z];
const steht=z==='pause'||z==='ende',halt=z==='laeuft',wahl=z==='bereit'||z==='ende',knopf=halt||z==='bereit'||(z==='pause'&&!h.sensor)||z==='ende';
seite(`${kopf(name)}<div class="platte ${z==='startet'||halt?'dreht':''}">${SCHEIBE}<button id="spiel" aria-label="${halt?'Anhalten':'Wiedergabe'}" ${knopf?'':'disabled'}>${z==='zaehlt'?`<b>${h.rest}</b>`:halt?PAUSE:PLAY}</button></div><p class="mitte" role="status">${esc(T)}</p>
${steht?`<div class="zeit"><span>Gespielt</span><span>${zeit(h.sek||0)} von ${zeit(h.dauer||h.song.dauer)}</span></div>`:''}
${wahl?`<div class="paar" role="group" aria-label="Telefon beim Hören">${[[true,'Mit Umdrehen'],[false,'Ohne Umdrehen']].map(([w,t])=>`<button data-um="${w}" class="${h.um===w?'voll':''}" aria-pressed="${h.um===w}">${t}</button>`).join('')}</div>`:''}
<div class="unten">${halt?'<button id="daten">Songdaten zeigen (verrät Lösung)</button>':''}${z==='pause'?'<button id="neu">Neu starten</button>':''}${(steht||z==='bereit')&&W.lautstaerkeMoeglich()?`<label class="regler">Lautstärke<input type="range" id="laut" min="0" max="100" value="${Math.round(laut*100)}"></label>`:''}${folge}</div>`);
an('#spiel',()=>halt?anhalten(h):antippen(h));an('#daten',()=>{h.daten=true;zeigen()});m.querySelectorAll('[data-um]').forEach(b=>b.onclick=()=>{h.um=b.dataset.um==='true';merke(UM(k),h.um);zeigen()});an('#neu',()=>{h.vonVorn=true;h.sek=0;if(h.sensor)zeigen();else antippen(h)});
const r=$('#laut');if(r)r.onchange=()=>{laut=r.value/100;merke('lautstaerke',laut);if(h.begonnen)tu(()=>W.lautstaerke(laut)).catch(e=>fehl(h,e))}}
an('#zurueck',()=>start());an('#loesung',()=>loesung(k,h.song));an('#weiter',()=>scannen(true));if(k.spiel)SPIEL.verbinde(h)}
/* Ein Antippen erlaubt Ton und Lagesensor; beides muss vor dem ersten await geschehen. */
function antippen(h){W.antippen();h.daten=false;if(!h.um){h.fehler=null;h.sensor=undefined;if(h.z==='ende')h.vonVorn=true;wachHalten();return abspielen(h)}const s=h.sensor===undefined?Lage.an():Promise.resolve(h.sensor);h.fehler=null;if(h.z==='ende')h.vonVorn=true;wachHalten();
s.then(ok=>{if(H!==h)return;h.sensor=ok;if(ok){Lage.f=w=>lage(h,w);setze(h,'wartet');lage(h,Lage.wert)}else{h.rest=5;h.z='zaehlt';zeigen();const t=()=>{if(H!==h)return;if(--h.rest<1)return abspielen(h);zeigen();h.zaehl=setTimeout(t,1000)};h.zaehl=setTimeout(t,1000)}})}
function lage(h,w){if(H!==h)return;if(w<-.85&&(h.z==='wartet'||h.z==='pause'))abspielen(h);else if(w>-.5&&(h.z==='laeuft'||h.z==='startet'))anhalten(h)}
function abspielen(h){setze(h,'startet');const neu=!h.begonnen,vorn=h.vonVorn;h.vonVorn=false;
tu(async()=>{if(H!==h||h.z!=='startet')return;if(neu||h.zuEnde){h.begonnen=true;h.zuEnde=false;await W.spiele(h.song);if(W.lautstaerkeMoeglich())await W.lautstaerke(laut).catch(e=>{if(e.art!=='geraet')throw e})}else{if(vorn)await W.neustart();await W.weiter()}
if(H!==h)return;const bis=Date.now()+12000;clearInterval(h.uhr);let zu=false;h.uhr=setInterval(async()=>{if(zu)return;zu=true;try{const s=await W.stand();if(H!==h)return;
if(h.z==='startet'){if(s.laeuft&&!s.fremd){h.gehoert=true;h.gut=Date.now();h.anders=0;h.sek=s.sek;h.dauer=s.dauer;setze(h,'laeuft')}else if(Date.now()>bis)throw new Stoerung('dienst','Wiedergabe nicht möglich: Spotify hat den Song nicht gestartet.')}
/* Spotify meldet kurz nach dem Start mitunter einmalig „angehalten“, „lädt“ oder den vorigen Song. Fern vom Songende zählt das erst, wenn es 2 s anhält. */
else if(h.z==='laeuft'){if(s.fremd||!s.laeuft){const amEnde=(h.sek||0)+(Date.now()-h.gut)/1000>=(h.dauer||h.song.dauer)-2.5;h.anders||=Date.now();if(!amEnde&&Date.now()-h.anders<2000)return;
clearInterval(h.uhr);if(s.fremd)tu(()=>W.pause()).catch(()=>{});
if(s.fremd||amEnde){h.zuEnde=true;h.sek=h.dauer||h.song.dauer;if(h.sensor)Lage.f=null;h.sensor=undefined;Lage.aus();setze(h,'ende')}else{if(!s.leer)h.sek=s.sek;setze(h,'pause')}}
else{h.anders=0;h.gut=Date.now();h.sek=s.sek;h.dauer=s.dauer}}}catch(e){fehl(h,e)}finally{zu=false}},400)}).catch(e=>fehl(h,e))}
function anhalten(h){clearInterval(h.uhr);setze(h,'pause');tu(()=>W.pause()).catch(e=>fehl(h,e))}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&H&&(H.z==='laeuft'||H.z==='startet'))anhalten(H)});

/* Auflösung einer gescannten Karte */
function loesung(k,song){beende();const rot=song?.nichtJugendfrei??zuordnung[k.id]?.nichtJugendfrei;
seite(`${kopf('Auflösung')}${SPIEL.spielkarte(k.nr)}<div class="danach">${rot?'<p class="klein">Text nicht jugendfrei</p>':''}</div><div class="unten danach"><button class="voll" id="weiter">Nächste Karte scannen</button></div>`);
SPIEL.umdrehen();an('#zurueck',()=>start());an('#weiter',()=>scannen(true))}

/* Abspielgerät */
/* aus: Aufruf aus den Einstellungen, sonst aus einer Fehlermeldung beim Hören */
async function geraete(aus){beende();const ein=aus===true,raus=()=>ein?einstellungen():start(),titel=kopf('Abspielgerät',ein?'Einstellungen':''),ich=seite(`${titel}<p id="lage">Geräte werden gesucht.</p>`);an('#zurueck',raus);
let l,f;try{l=await W.geraete()}catch(e){f=stoerung(e)}if(ich!==lauf)return;const w=W.geraet();
seite(`${titel}${f?`<p class="meldung" role="status">${esc(f.message)}</p>`:''}<ul><li><button data-i="-1" aria-pressed="${!w}" class="${w?'':'voll'}">Dieses Gerät</button></li>${(l||[]).map((g,i)=>`<li><button data-i="${i}" aria-pressed="${w?.id===g.id}" class="${w?.id===g.id?'voll':''}" ${g.frei?'':'disabled'}>${esc(g.name)}</button></li>`).join('')}</ul>${f?'':`<p class="klein">${l.length?'Andere Geräte zeigen den Song in der Spotify-App an.':'Kein weiteres Gerät verfügbar: Die Spotify-App ist auf keinem anderen Gerät geöffnet.'}</p>`}<div class="unten"><button id="neu">${f?.art==='anmeldung'?'Mit Spotify anmelden':'Erneut suchen'}</button></div>`);
an('#zurueck',raus);an('#neu',f?.art==='anmeldung'?()=>W.anmelden():()=>geraete(ein));m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{W.waehle(+b.dataset.i<0?null:l[b.dataset.i]);raus()})}

/* Falsche Songs korrigieren: Liste aller Songs, gesucht wird erst beim Antippen eines Songs */
const LISTE=Object.values(LIED).sort((a,b)=>a.jahr-b.jahr||a.nr-b.nr);
function zuordnen(zu){beende();seite(`${kopf('Falsche Songs korrigieren','Einstellungen')}<ul>${LISTE.map(k=>`<li><button class="wahl" data-k="${k.id}"><span class="scheibchen">${ZEICHNUNG(k.nr)}</span><span class="klein"><b>${esc(k.titel)}</b>${esc(k.interpret)}, ${k.jahr}${kennung(k)?'<br>Fassung gewählt':''}</span></button></li>`).join('')}</ul><div class="unten"><button id="kopie">Zuordnung kopieren</button><textarea hidden readonly aria-label="Zuordnung"></textarea></div>`);
an('#zurueck',einstellungen);an('#kopie',async()=>{const t=LISTE.map(k=>`${k.id} ${kennung(k)||fund[ort(k)]||'offen'} ${zuordnung[k.id]?.nichtJugendfrei?'nicht jugendfrei':''}`.trim()).join('\n');try{await navigator.clipboard.writeText(t);$('#kopie').textContent='Zuordnung kopiert'}catch(e){const a=$('textarea');a.hidden=false;a.value=t;a.focus();a.select()}});
m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>fassungen(LIED[STAPEL.codes[b.dataset.k]]));if(typeof zu==='string')$(`[data-k="${zu}"]`).scrollIntoView({block:'center'})}
async function fassungen(k){const rahmen=t=>seite(`${kopf('Fassung wählen','Alle Songs')}<div><h3>${esc(k.titel)}</h3><p>${esc(k.interpret)}, ${k.jahr}</p></div>${t}`),zurueck=()=>an('#zurueck',()=>zuordnen(k.id));
const ich=rahmen('<p role="status">Suche läuft.</p>');zurueck();let l,f;try{l=await W.suche(k)}catch(e){f=stoerung(e)}if(ich!==lauf)return;
const mal=()=>{rahmen(f?`<p class="meldung" role="status">${esc(f.message)}</p><div class="unten"><button class="voll" id="neu">${f.art==='anmeldung'?'Mit Spotify anmelden':'Erneut versuchen'}</button></div>`:!l.length?'<p role="status">Kein Treffer: Spotify findet diesen Song nicht.</p>':`<ul>${l.map((x,i)=>`<li><button class="wahl" data-i="${i}" aria-pressed="${kennung(k)===x.kennung}" ${x.spielbar?'':'disabled'}>${x.bild?`<img alt="" src="${esc(x.bild)}">`:'<span></span>'}<span class="klein"><b>${esc(x.titel)}</b>${esc(x.interpret)}<br>${esc(x.album)}, ${esc(x.datum.slice(0,4))}, ${zeit(x.dauer)}${x.nichtJugendfrei?', nicht jugendfrei':''}${x.spielbar?'':', in Deutschland nicht abspielbar'}</span></button></li>`).join('')}</ul><p class="spotify">${LOGO}Songdaten von Spotify</p>`);
zurueck();an('#neu',f?.art==='anmeldung'?()=>W.anmelden():()=>fassungen(k));m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const x=l[b.dataset.i];zuordnung[k.id]={kennung:x.kennung,nichtJugendfrei:x.nichtJugendfrei};merke('zuordnung',zuordnung);const y=scrollY;mal();scrollTo(0,y)})};mal()}

/* Playlist: Songs suchen, private Playlist anlegen. Der Stand bleibt gespeichert, ein Abbruch lässt sich fortsetzen. */
let P=lies('playlist-3',{gefunden:{}});const PL=PLAYLIST.songs;
function playlist(fehler){beende();try{wach?.release()}catch(e){}wach=null;const n=Object.keys(P.gefunden).length,fehlt=PL.filter(s=>P.gefunden[s[0]]===0),f=fehler instanceof Stoerung?fehler:null,neu=f?.art==='anmeldung';
if(P.fertig&&PL.some(s=>P.gefunden[s[0]]===undefined))P.fertig=false;
if(P.fertig){const z=n-fehlt.length;seite(`${kopf('Playlist in Spotify anlegen','Einstellungen')}<p role="status">Die private Playlist „${esc(PLAYLIST.name)}“ mit ${z} von ${PL.length} Songs ist angelegt.</p><a class="spotify" href="${esc(P.liste.adresse)}" target="_blank" rel="noopener">${LOGO}Auf Spotify öffnen</a>${fehlt.length?`<section><h3>Nicht gefunden</h3><ul>${fehlt.map(s=>`<li>${esc(s[1])}: ${esc(s[2])}, ${s[3]}</li>`).join('')}</ul></section>`:''}<div class="unten"><button id="kopie">Suchergebnis kopieren</button><textarea hidden readonly aria-label="Suchergebnis"></textarea><button id="los">Neue Playlist anlegen</button></div>`);
an('#kopie',async()=>{const t=PL.map(s=>{const x=P.gefunden[s[0]];return x?[s[0],x.k,x.t,x.i,x.a,x.d,Math.round(x.s)+' s',x.e?'nicht jugendfrei':''].join(' | '):[s[0]+' | nicht gefunden: '+s[1]+', '+s[2],...(P.nah?.[s[0]]||[]).map(x=>'   '+x)].join('\n')}).join('\n');try{await navigator.clipboard.writeText(t);$('#kopie').textContent='Suchergebnis kopiert'}catch(e){const a=$('textarea');a.hidden=false;a.value=t;a.focus();a.select()}})}
else seite(`${kopf('Playlist in Spotify anlegen','Einstellungen')}${f?`<p class="meldung" role="status">${esc(f.message)}</p>`:''}<p>${n?`${n} von ${PL.length} Songs sind gesucht.`:`${PL.length} Songs werden gesucht und als private Playlist „${esc(PLAYLIST.name)}“ gespeichert.`}</p><div class="unten"><button class="voll" id="los">${neu?'Mit Spotify anmelden':n?'Fortsetzen':'Playlist anlegen'}</button></div>`);
an('#zurueck',einstellungen);an('#los',neu?()=>W.anmelden():()=>{if(P.fertig)P={gefunden:{}};anlegen()})}
async function anlegen(){const ich=seite(`${kopf('Playlist in Spotify anlegen','Einstellungen')}<p id="lage" role="status"></p><progress max="${PL.length}" value="0" aria-label="Gesuchte Songs"></progress>`);an('#zurueck',einstellungen);wachHalten();
const warte=ms=>new Promise(r=>setTimeout(r,ms)),sicher=()=>merke('playlist-3',P);
const geduldig=async f=>{for(let i=0;;i++){try{return await f()}catch(e){if(e.art!=='warten'||e.sek>30||i>2)throw e;await warte(e.sek*1000+500);if(ich!==lauf)return}}};
try{for(const [i,s] of PL.entries()){if(ich!==lauf)return;$('#lage').textContent=`Song ${i+1} von ${PL.length} wird gesucht.`;$('progress').value=i;if(P.gefunden[s[0]]!==undefined)continue;
let t,nah=[];for(const q of AUSWAHL.suchtext(s)){const l=await geduldig(()=>W.finde(q));if(ich!==lauf)return;t=AUSWAHL.waehle(s,l);nah.push(...l.slice(0,4));await warte(200);if(t)break}
P.gefunden[s[0]]=t?{k:t.kennung,u:t.uri,t:t.titel,i:t.interpret,a:t.album,d:t.datum,s:t.dauer,e:t.nichtJugendfrei}:0;if(!t)(P.nah||={})[s[0]]=[...new Map(nah.map(x=>[x.kennung,[x.kennung,x.titel,x.interpret,x.album,x.datum,Math.round(x.dauer)+' s',x.spielbar?'':'nicht abspielbar'].join(' / ')])).values()].slice(0,6);sicher()}
if(ich!==lauf)return;$('#lage').textContent='Playlist wird gespeichert.';$('progress').value=PL.length;const u=PL.map(s=>P.gefunden[s[0]]?.u).filter(Boolean);
if(!u.length)throw new Stoerung('song','Playlist nicht möglich: Spotify hat keinen der Songs gefunden.');
if(!P.liste){P.liste=await geduldig(()=>W.neuePlaylist(PLAYLIST.name));sicher()}
if(ich!==lauf)return;await geduldig(()=>W.fuellePlaylist(P.liste.id,u));if(ich!==lauf)return;P.fertig=true;sicher();playlist()}
catch(e){if(ich!==lauf)return;if(e.art==='song')P={gefunden:{}};playlist(stoerung(e))}}

addEventListener('DOMContentLoaded',()=>W.rueckkehr().then(()=>{if(location.hash==='#drucken'){history.replaceState(null,'',location.pathname);return drucken()}lies('einfuehrung',0)?start():einfuehrung()},e=>start(stoerung(e))));
