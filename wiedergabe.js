'use strict';
/* Baustein Wiedergabe. Ein anderer Anbieter muss nur dieselben Funktionen liefern:
   name, eingerichtet(), angemeldet(), anmelden(), rueckkehr(), abmelden(), antippen(), vorbereiten()
   geraete() -> [{id,name,lautstaerke,frei}], geraet(), waehle(g)
   song(kennung) -> {kennung,titel,interpret,bild,adresse,nichtJugendfrei}
   suche(karte) -> [song + {album,datum}]
   spiele(song), pause(), weiter(), neustart(), lautstaerke(0..1), stand() -> {laeuft,sek,dauer,fremd}
   finde(suchtext) -> [song + {namen,art,uri}], neuePlaylist(name) -> {id,adresse}, fuellePlaylist(id,uris)
   Fehler: Error mit art = internet | anmeldung | premium | konto | geraet | song | warten | dienst */
class Stoerung extends Error{constructor(art,text){super(text);this.art=art}}
const SpotifyWiedergabe=(()=>{
const API='https://api.spotify.com/v1',KONTO='https://accounts.spotify.com',RECHTE='streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state playlist-modify-private';
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const lies=k=>{try{return JSON.parse(localStorage.getItem('spotify-'+k))}catch(e){return null}},merke=(k,w)=>{try{w==null?localStorage.removeItem('spotify-'+k):localStorage.setItem('spotify-'+k,JSON.stringify(w))}catch(e){}};
const adresse=()=>location.origin+location.pathname;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
let spieler=null,hier=null,ziel=null,bereit=null,jetzt=null,fern=null,sperre=null;

/* Auf dem iPhone reißen ruhende Verbindungen ab, die erste Anfrage danach scheitert dann trotz Internet. Deshalb bis zu vier Versuche; nur das Anlegen einer Playlist wird nicht wiederholt, damit keine doppelt entsteht. */
const SCHRITT=[['/api/token','bei der Anmeldung'],['/search','bei der Songsuche'],['/tracks/','beim Laden des Songs'],['/playlists','beim Speichern der Playlist'],['/devices','bei der Gerätesuche'],['','bei der Wiedergabe']];
async function hole(u,o={}){const pausen=u.endsWith('/me/playlists')?[]:[300,1000,2500];
for(let i=0;;i++){const c=new AbortController(),uhr=setTimeout(()=>c.abort(),10000);
try{return await fetch(u,{...o,signal:c.signal})}catch(e){console.warn('Abruf',u.split('?')[0],String(e));if(navigator.onLine===false||i>=pausen.length)throw new Stoerung('internet',navigator.onLine===false?'Kein Internet: Das Gerät ist nicht verbunden.':`Spotify nicht erreichbar: Die Verbindung brach ${SCHRITT.find(x=>u.includes(x[0]))[1]} ab.`)}finally{clearTimeout(uhr)}
await new Promise(r=>setTimeout(r,pausen[i]))}}
async function tausch(werte){const r=await hole(KONTO+'/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:EINSTELLUNGEN.clientId,...werte})});
const d=await r.json().catch(()=>({}));if(!r.ok){if(r.status<500){merke('zugang',null);throw new Stoerung('anmeldung',d.error==='invalid_grant'?'Anmeldung abgelaufen: Spotify verlangt eine neue Anmeldung.':'Anmeldung fehlgeschlagen: Spotify hat sie abgelehnt.')}throw new Stoerung('dienst','Spotify nicht verfügbar: Der Dienst meldet eine Störung.')}
const alt=lies('zugang')||{};merke('zugang',{zugriff:d.access_token,erneuern:d.refresh_token||alt.erneuern,bis:Date.now()+d.expires_in*1000});return d.access_token}
let laeuftTausch=null;
async function schluessel(neu){const z=lies('zugang');if(!z)throw new Stoerung('anmeldung','Nicht angemeldet: Die Verbindung zu Spotify fehlt.');
if(!neu&&z.bis>Date.now()+60000)return z.zugriff;
return laeuftTausch||=tausch({grant_type:'refresh_token',refresh_token:z.erneuern}).finally(()=>laeuftTausch=null)}
async function api(weg,methode='GET',koerper,zweiter){const t=await schluessel(zweiter);
const r=await hole(API+weg,{method:methode,headers:{Authorization:'Bearer '+t,...(koerper?{'Content-Type':'application/json'}:{})},body:koerper?JSON.stringify(koerper):undefined});
if(r.status===204||r.status===202)return null;
const txt=await r.text();let d=null;try{d=JSON.parse(txt)}catch(e){}
if(r.ok)return d;const grund=d?.error?.reason,m=d?.error?.message||txt;
if(r.status===401){if(!zweiter)return api(weg,methode,koerper,true);merke('zugang',null);throw new Stoerung('anmeldung','Anmeldung abgelaufen: Spotify verlangt eine neue Anmeldung.')}
if(r.status===403){if(grund==='PREMIUM_REQUIRED'||/premium/i.test(m))throw new Stoerung('premium','Kein Spotify Premium: Dieses Konto kann keine Songs in der App abspielen.');
if(weg.startsWith('/me/player')){const t=d?.error?.message?.replace(/^Player command failed: /,''),e=new Stoerung('geraet',`Gerät nicht steuerbar: Spotify ${t?`meldet „${t}“`:'nennt keinen Grund'}.`);e.abgelehnt=true;throw e}
if(/playlists/.test(weg))throw new Stoerung('anmeldung','Playlist nicht möglich: Die Erlaubnis dafür fehlt in dieser Anmeldung.');
throw new Stoerung('konto','Konto nicht freigeschaltet: Es ist nicht in der Spotify-App eingetragen.')}
if(r.status===404){if(weg.startsWith('/me/player')){const e=new Stoerung('geraet','Gerät nicht verfügbar: Spotify findet es nicht mehr.');e.verloren=true;throw e}throw new Stoerung('song','Song nicht verfügbar: Spotify kennt ihn nicht mehr.')}
if(r.status===429){const sek=+r.headers.get('Retry-After')||60,e=new Stoerung('warten',`Spotify antwortet nicht: Zu viele Anfragen, wieder möglich in ${sek>5400?Math.ceil(sek/3600)+' h':sek>90?Math.ceil(sek/60)+' min':sek+' s'}.`);e.sek=grund==='QUOTA_EXCEEDED'?Infinity:sek;throw e}
if(r.status===400&&weg.startsWith('/tracks'))throw new Stoerung('song','Song nicht verfügbar: Die Zuordnung zu Spotify ist ungültig.');
throw new Stoerung('dienst','Spotify nicht verfügbar: Der Dienst meldet eine Störung.')}
const form=t=>({kennung:t.id,uri:t.uri,albumUri:t.album?.uri||'',titel:t.name,interpret:t.artists.map(a=>a.name).join(', '),namen:t.artists.map(a=>a.name),art:t.album?.album_type||'',bild:t.album?.images?.[0]?.url||'',adresse:t.external_urls?.spotify||'https://open.spotify.com/track/'+t.id,nichtJugendfrei:!!t.explicit,spielbar:t.is_playable!==false,dauer:t.duration_ms/1000,album:t.album?.name||'',datum:t.album?.release_date||''});
const gleich=(t,s)=>!!t&&(t.id===s.kennung||t.linked_from?.id===s.kennung||t.name===s.titel);

/* Wiedergabe im Browser */
const NAME='Hip Hopster',warte=ms=>new Promise(r=>setTimeout(r,ms));let offen=null,geprueft=0,zuletzt=0;
function fertig(f){const o=offen;offen=null;if(o){clearTimeout(o.uhr);f(o)}}
const fehl=(a,t)=>{bereit=null;fertig(o=>o.nein(new Stoerung(a,t)))};
function bau(){spieler=new Spotify.Player({name:NAME,volume:.8,enableMediaSession:false,getOAuthToken:f=>schluessel().then(f,()=>{})});
spieler.addListener('ready',({device_id})=>{hier=device_id;geprueft=Date.now();fertig(o=>o.ok(device_id))});spieler.addListener('not_ready',()=>{hier=null;if(!offen)bereit=null});
const weg=(a,t)=>()=>{sperre=new Stoerung(a,t);fehl(a,t)};
spieler.addListener('initialization_error',weg('geraet','Dieses Gerät ist nicht nutzbar: Der Browser unterstützt die Wiedergabe von Spotify nicht.'));
spieler.addListener('authentication_error',weg('anmeldung','Anmeldung abgelaufen: Spotify verlangt eine neue Anmeldung.'));
spieler.addListener('account_error',weg('premium','Kein Spotify Premium: Dieses Konto kann keine Songs in der App abspielen.'));
spieler.addListener('playback_error',()=>{sperre=new Stoerung('song','Song nicht verfügbar: Spotify konnte ihn nicht abspielen.')});
spieler.addListener('autoplay_failed',()=>{sperre=new Stoerung('tippen','Ton gesperrt: Der Browser verlangt ein erneutes Antippen.')});
if(tippte)spieler.activateElement?.();spieler.connect()}
function verbinde(){return bereit||=new Promise((ok,nein)=>{offen={ok,nein,uhr:setTimeout(()=>{abbauen();fehl('geraet','Dieses Gerät ist nicht bereit: Spotify hat nicht geantwortet.')},20000)};
if(spieler)return spieler.connect();if(window.Spotify?.Player)return bau();window.onSpotifyWebPlaybackSDKReady=bau;
const s=document.createElement('script');s.src='https://sdk.scdn.co/spotify-player.js';s.onerror=()=>{s.remove();fehl('internet',navigator.onLine===false?'Kein Internet: Das Gerät ist nicht verbunden.':'Spotify nicht erreichbar: Der Player konnte nicht geladen werden.')};document.head.append(s)})}
/* Spotify vergisst dieses Gerät nach längerer Pause oder im Hintergrund. Derselbe Player meldet sich dann neu an; so bleibt die Tonfreigabe durch das Antippen erhalten. */
function neuVerbinden(){try{spieler?.disconnect()}catch(e){}hier=null;bereit=null;return verbinde()}
function abbauen(){try{spieler?.disconnect()}catch(e){}spieler=null;hier=null;bereit=null}
/* Startbefehl f(album). Spotify lehnt manche Starts ab (403), Ursache ungeklärt. Nach jeder Ablehnung: Läuft der Song trotzdem? Sonst folgt der Start über das Album, danach beides noch einmal, zuerst nach ausdrücklicher Übertragung der Wiedergabe auf das Gerät, dann mit neu angemeldetem Gerät. */
async function spieltDoch(){await warte(500);try{if(!ziel){const z=await spieler?.getCurrentState();return!!z&&!z.paused&&gleich(z.track_window.current_track,jetzt)}
const d=await api('/me/player');return!!d?.is_playing&&gleich(d.item,jetzt)}catch(e){return false}}
async function uebertrage(id){try{await api('/me/player','PUT',{device_ids:[id],play:false})}catch(x){if(!x.abgelehnt&&!x.verloren)throw x}await warte(500)}
async function mitGeraet(f){const start=async()=>{let e;for(const album of jetzt.albumUri?[false,true]:[false]){try{await f(album);return null}catch(x){if(!x.verloren&&!x.abgelehnt)throw x;e=x;if(x.verloren)break;if(await spieltDoch())return null}}return e};
let e=await start();if(!e)return;
if(ziel){const l=(await api('/me/player/devices'))?.devices||[],g=l.find(x=>x.id===ziel.id)||l.find(x=>x.name===ziel.name);if(!g?.id)throw new Stoerung('geraet',`„${ziel.name}“ nicht verfügbar: Die Spotify-App ist dort nicht aktiv.`);
ziel={...ziel,id:g.id};merke('geraet',ziel);await uebertrage(g.id);if(e=await start())throw e;return}
if(e.abgelehnt){await uebertrage(hier);e=await start();if(!e)return}
const abgelehnt=e.abgelehnt;await neuVerbinden();await warte(500);if(abgelehnt)await uebertrage(hier);e=await start();if(!e)return;
await warte(1500);e=await start();if(!e)return;
if(e.verloren){abbauen();throw new Stoerung('geraet','Dieses Gerät ist nicht bereit: Spotify findet es nicht mehr.')}throw e}
const abspiel=sek=>album=>api(fernweg('play'),'PUT',{...(album?{context_uri:jetzt.albumUri,offset:{uri:jetzt.uri}}:{uris:[jetzt.uri]}),position_ms:Math.round(sek*1000)});
let tippte=false;
const fernweg=(weg,z={})=>`/me/player/${weg}?`+new URLSearchParams({...z,device_id:ziel?ziel.id:hier});
function pruefe(){if(sperre){const s=sperre;sperre=null;throw s}}
return{name:'Spotify',
eingerichtet:()=>!!EINSTELLUNGEN.clientId,angemeldet:()=>!!lies('zugang'),
async anmelden(){const v=b64(crypto.getRandomValues(new Uint8Array(64))),st=b64(crypto.getRandomValues(new Uint8Array(16)));merke('pruefwert',{v,st});
const c=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
location.assign(KONTO+'/authorize?'+new URLSearchParams({client_id:EINSTELLUNGEN.clientId,response_type:'code',redirect_uri:adresse(),scope:RECHTE,state:st,code_challenge_method:'S256',code_challenge:c}))},
async rueckkehr(){const q=new URLSearchParams(location.search);if(!q.has('state'))return;const p=lies('pruefwert');merke('pruefwert',null);history.replaceState(null,'',adresse());
if(q.has('error'))throw new Stoerung('anmeldung',q.get('error')==='access_denied'?'Nicht angemeldet: Die Freigabe bei Spotify wurde abgelehnt.':'Anmeldung fehlgeschlagen: Spotify hat sie abgelehnt.');
if(!p||p.st!==q.get('state'))throw new Stoerung('anmeldung','Anmeldung fehlgeschlagen: Die Antwort gehört nicht zu dieser Anmeldung.');
await tausch({grant_type:'authorization_code',code:q.get('code'),redirect_uri:adresse(),code_verifier:p.v})},
abmelden(){spieler?.disconnect();spieler=null;hier=null;bereit=null;ziel=null;jetzt=null;merke('zugang',null);merke('geraet',null)},
antippen(){tippte=true;try{spieler?.activateElement?.()}catch(e){}},
async vorbereiten(){if(ziel)return;await verbinde();if(Date.now()-geprueft<60000)return;let l;try{l=(await api('/me/player/devices'))?.devices}catch(e){return}geprueft=Date.now();if(l&&!l.some(g=>g.id===hier))await neuVerbinden()},
async geraete(){const d=await api('/me/player/devices');return(d?.devices||[]).filter(g=>g.id&&g.id!==hier&&g.name!==NAME).map(g=>({id:g.id,name:g.name,lautstaerke:g.supports_volume!==false,frei:!g.is_restricted}))},
geraet:()=>ziel,waehle(g){ziel=g;merke('geraet',g)},
lautstaerkeMoeglich:()=>ziel?ziel.lautstaerke:!IOS,
async song(k){const t=form(await api(`/tracks/${encodeURIComponent(k)}?market=DE`));if(!t.spielbar)throw new Stoerung('song','Song nicht verfügbar: Spotify spielt ihn in Deutschland nicht ab.');return t},
async suche(k){const d=await api('/search?'+new URLSearchParams({type:'track',market:'DE',limit:'10',q:`track:${k.titel.replace(/[’'!?]/g,' ')} artist:${k.interpret}`}));return(d?.tracks?.items||[]).map(form)},
async finde(q){const d=await api('/search?'+new URLSearchParams({type:'track',market:'DE',limit:'10',q}));return(d?.tracks?.items||[]).map(form)},
async neuePlaylist(name){const d=await api('/me/playlists','POST',{name,public:false,description:''});return{id:d.id,adresse:d.external_urls?.spotify||'https://open.spotify.com/playlist/'+d.id}},
/* Der erste Block ersetzt den Inhalt, damit nach einem Abbruch nichts doppelt steht. */
async fuellePlaylist(id,uris){for(let i=0;i<uris.length;i+=100)await api(`/playlists/${id}/items`,i?'POST':'PUT',{uris:uris.slice(i,i+100)})},
async spiele(s){sperre=null;if(!ziel)await verbinde();fern=null;jetzt=s;zuletzt=0;await mitGeraet(abspiel(0))},
async pause(){if(!ziel)return spieler?.pause();try{await api(fernweg('pause'),'PUT')}catch(e){if(e.art!=='geraet')throw e}finally{if(fern){fern.sek=ort(fern);fern.zeit=Date.now();fern.laeuft=false}}},
async weiter(){if(!ziel&&await spieler?.getCurrentState())return spieler.resume();if(!ziel)await verbinde();await mitGeraet(abspiel(zuletzt));fern=null},
async neustart(){zuletzt=0;if(!ziel)return spieler?.seek(0);await api(fernweg('seek',{position_ms:0}),'PUT');fern=null},
async lautstaerke(v){if(!ziel)return spieler?.setVolume(v);await api(fernweg('volume',{volume_percent:Math.round(v*100)}),'PUT')},
async stand(){pruefe();if(!ziel){const z=await spieler?.getCurrentState();if(!z)return{laeuft:false,sek:0,dauer:jetzt?.dauer||0,leer:true};const t=z.track_window.current_track;if(gleich(t,jetzt))zuletzt=z.position/1000;return{laeuft:!z.paused&&!z.loading,sek:z.position/1000,dauer:z.duration/1000,fremd:!gleich(t,jetzt)}}
if(!fern||Date.now()-fern.zeit>5000){const d=await api('/me/player');fern=d?.item?{laeuft:d.is_playing,sek:(d.progress_ms||0)/1000,dauer:d.item.duration_ms/1000,fremd:!gleich(d.item,jetzt),zeit:Date.now()}:{laeuft:false,sek:0,dauer:0,leer:true,zeit:Date.now()};if(!fern.laeuft)fern.zeit-=4000}
if(!fern.leer&&!fern.fremd)zuletzt=ort(fern);return{...fern,sek:ort(fern)}},
_wieder(){ziel=lies('geraet');if(ziel?.name===NAME){ziel=null;merke('geraet',null)}}};
function ort(f){return f.laeuft?Math.min(f.dauer,f.sek+(Date.now()-f.zeit)/1000):f.sek}
})();
