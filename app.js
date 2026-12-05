/*
  ME & MY LOVE — personalización rápida
  1) Cambiá los nombres y el teléfono en SETTINGS.
  2) Abrí index.html con un navegador para probarlo.
  3) Los datos se guardan en este navegador (localStorage). Para compartirlos
     entre dos personas y dispositivos hace falta conectar una base de datos + login.
*/
const SETTINGS = {
  ferName: 'FERNANDA',
  partnerName: 'CAMIL'
};
const $ = s => document.querySelector(s);
const store = {
  get(k, fallback=[]){try{return JSON.parse(localStorage.getItem('ml_'+k)) ?? fallback}catch{return fallback}},
  set(k,v){localStorage.setItem('ml_'+k,JSON.stringify(v))}
};
const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2300)}
function openModal(html){$('#modalContent').innerHTML=html;$('#modal').classList.add('open');$('#modal').setAttribute('aria-hidden','false')}
function closeModal(){$('#modal').classList.remove('open');$('#modal').setAttribute('aria-hidden','true')}
$('#modalClose').onclick=closeModal;$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))closeModal()});

// Fechas
function renderDates(){const dates=store.get('dates');$('#dateList').innerHTML=dates.length?dates.sort((a,b)=>a.date.localeCompare(b.date)).map((d,i)=>{const dt=new Date(d.date+'T12:00:00');return `<div class="date-row"><div class="date-chip"><b>${String(dt.getDate()).padStart(2,'0')}</b>${dt.toLocaleDateString('es-AR',{month:'short'}).toUpperCase()}</div><div class="date-detail"><b>${escapeHTML(d.title)}</b><small>${dt.getFullYear()} · ${escapeHTML(d.note||'Un día para recordar')}</small></div><button class="date-delete" data-del-date="${i}">×</button></div>`}).join(''):'<p class="empty-letter">Todavía no hay fechas… agreguen la primera ♡</p>';
$('#dateList').querySelectorAll('[data-del-date]').forEach(b=>b.onclick=()=>{const a=store.get('dates');a.splice(+b.dataset.delDate,1);store.set('dates',a);renderDates()})}
$('#addDate').onclick=()=>{openModal(`<h3>Una fecha para recordar ♡</h3><form id="dateForm"><label>¿Qué celebramos?<input name="title" required placeholder="Nuestro primer viaje…"></label><label>Fecha<input name="date" type="date" required></label><label>Un detalle (opcional)<input name="note" placeholder="La tarde más linda"></label><button class="btn" type="submit">Guardar fecha ↗</button></form>`);$('#dateForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const a=store.get('dates');a.push(Object.fromEntries(f));store.set('dates',a);renderDates();closeModal();toast('Fecha guardada ♡')}};

// Fotos — se guardan como data URL en este navegador
function renderPhotos(){const photos=store.get('photos');if(!photos.length)return;$('#photoGrid').innerHTML=photos.map((p,i)=>`<div class="photo-tile"><img src="${p.src}" alt="Recuerdo ${i+1}"><button data-del-photo="${i}" aria-label="Eliminar foto">×</button></div>`).join('');$('#photoGrid').querySelectorAll('[data-del-photo]').forEach(b=>b.onclick=()=>{const a=store.get('photos');const removed=a.splice(+b.dataset.delPhoto,1)[0];if(removed?.path&&window.deleteCouplePhoto)window.deleteCouplePhoto(removed.path);store.set('photos',a);$('#photoGrid').innerHTML='';renderPhotos();if(!a.length)location.reload()})}
$('#photoInput').onchange=async e=>{const files=[...e.target.files];const current=store.get('photos');for(const f of files){if(!f.type.startsWith('image/'))continue;if(f.size>1500000){toast('Elegí fotos de menos de 1,5 MB para esta demo');continue}let photo;if(window.uploadCouplePhoto){photo=await window.uploadCouplePhoto(f)}else{const src=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(f)});photo={src}}current.push({...photo,name:f.name})}store.set('photos',current);renderPhotos();e.target.value='';toast('Recuerdo agregado ♡')};renderPhotos();

// Playlist acumulativa: cada link de YouTube se guarda sin borrar los anteriores.
const audio=$('#audioPlayer');
function youtubeId(url){try{const u=new URL(url);if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtu.be','youtube-nocookie.com','www.youtube-nocookie.com'].includes(u.hostname))return '';if(u.hostname.includes('youtu.be'))return u.pathname.split('/').filter(Boolean)[0]||'';if(u.pathname==='/watch')return u.searchParams.get('v')||'';const parts=u.pathname.split('/').filter(Boolean);if(['embed','shorts','live'].includes(parts[0]))return parts[1]||'';return ''}catch{return ''}}
function getPlaylist(){let list=store.get('musicPlaylist',null);if(!Array.isArray(list)){list=[];const old=store.get('musicUrl',null);if(old&&youtubeId(old))list.push({url:old,title:'Nuestra canción'});store.set('musicPlaylist',list)}return list}
function renderPlaylist(){const list=getPlaylist();$('#musicCount').textContent=`${list.length} CANCIÓN${list.length===1?'':'ES'}`;$('#musicPlaylist').innerHTML=list.length?list.map((song,i)=>`<div class="playlist-item"><button class="playlist-play" data-play-song="${i}" aria-label="Reproducir ${escapeHTML(song.title)}">▶</button><div class="playlist-song-info"><b>${escapeHTML(song.title||`Canción ${i+1}`)}</b><small>YOUTUBE · TOCÁ PARA REPRODUCIR</small></div><button class="playlist-delete" data-delete-song="${i}" aria-label="Eliminar canción">×</button></div>`).join(''):'<p class="music-empty">Todavía no hay canciones. ¡Agreguen la primera! ♡</p>';$('#musicPlaylist').querySelectorAll('[data-play-song]').forEach(b=>b.onclick=()=>playSong(+b.dataset.playSong));$('#musicPlaylist').querySelectorAll('[data-delete-song]').forEach(b=>b.onclick=()=>{const a=getPlaylist();a.splice(+b.dataset.deleteSong,1);store.set('musicPlaylist',a);if(!a.length){$('#musicEmbed').innerHTML='';$('#trackName').textContent='Nuestra canción';$('#trackHint').textContent='Agregá links de YouTube a su playlist'}renderPlaylist();toast('Canción eliminada ♡')})}
function playSong(index){
  const list=getPlaylist(),song=list[index];if(!song)return;
  const id=youtubeId(song.url);if(!id){toast('Este link de YouTube no es válido');return}
  audio.pause();audio.removeAttribute('src');
  const embed=$('#musicEmbed');embed.innerHTML='';
  const frame=document.createElement('iframe');
  // YouTube Error 153 suele aparecer al abrir la web como archivo file://,
  // porque el reproductor no recibe un origen/Referer HTTP válido.
  frame.src=`https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  frame.title=song.title||'Nuestra canción';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  frame.loading='eager';frame.allowFullscreen=true;embed.append(frame);
  const fallback=document.createElement('a');
  fallback.className='music-open-youtube';fallback.href=`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  fallback.target='_blank';fallback.rel='noopener noreferrer';fallback.textContent='↗ Si el reproductor no carga, abrir canción en YouTube';embed.append(fallback);
  if(location.protocol==='file:'){
    const tip=document.createElement('p');tip.className='music-local-tip';
    tip.textContent='Estás abriendo la página como archivo. Para evitar el Error 153, cerrá esta pestaña y abrí INICIAR-LOCAL.bat dentro de la carpeta del proyecto.';
    embed.append(tip);
  }
  $('#trackName').textContent=song.title||`Canción ${index+1}`;
  $('#trackHint').textContent=`YouTube · ${index+1} de ${list.length} en nuestra playlist ♡`;
  $('#playlistPlayActive')?.removeAttribute('id');
  const active=$(`[data-play-song="${index}"]`);if(active)active.id='playlistPlayActive';
}
$('#saveMusicUrl').onclick=()=>{const url=$('#musicUrl').value.trim(),title=$('#musicTitle').value.trim();if(!url){toast('Pegá primero un link de YouTube ♫');return}if(!youtubeId(url)){toast('Ese link no parece ser de YouTube. Probá con youtube.com o youtu.be');return}const list=getPlaylist();if(list.some(s=>s.url===url)){toast('¡Esa canción ya está en la playlist! ♡');return}list.push({url,title:title||`Canción ${list.length+1}`});store.set('musicPlaylist',list);$('#musicUrl').value='';$('#musicTitle').value='';renderPlaylist();toast('¡Canción agregada a la playlist! ♡')};
$('#musicUrl').addEventListener('keydown',e=>{if(e.key==='Enter')$('#saveMusicUrl').click()});renderPlaylist();
$('#playBtn').onclick=()=>{const list=getPlaylist();if(list.length)playSong(0);else toast('Agreguen una canción a la playlist ♫')};
$('#soundToggle').onclick=()=>{const frame=$('#musicEmbed iframe');if(frame){toast('Controlá la reproducción desde el reproductor de YouTube ♡');return}toast('Elegí una canción de nuestra playlist ♫')};
// Cartas
function renderLetters(){const a=store.get('letters');$('#letterCount').textContent=`${a.length} CARTA${a.length===1?'':'S'}`;$('#letterList').innerHTML=a.length?a.slice().reverse().map((l,i)=>`<div class="letter-item"><div><b>${escapeHTML(l.title)}</b><small>DE ${escapeHTML(l.from)} · ${escapeHTML(l.date)}</small></div><button data-read-letter="${a.length-1-i}">ABRIR ↗</button></div>`).join(''):'<div class="empty-letter">“Quiero guardar acá todo lo que siento…”</div>';$('#letterList').querySelectorAll('[data-read-letter]').forEach(b=>b.onclick=()=>{const l=store.get('letters')[+b.dataset.readLetter];openModal(`<h3>${escapeHTML(l.title)} ♡</h3><p style="font:9px var(--mono);color:#946e91">DE ${escapeHTML(l.from)} · ${escapeHTML(l.date)}</p><p style="font-size:13px;line-height:1.9;white-space:pre-wrap">${escapeHTML(l.body)}</p><button class="btn" id="closeLetter">Cerrar con amor</button>`);$('#closeLetter').onclick=closeModal})}
$('#newLetter').onclick=()=>{openModal(`<h3>Una carta para vos ♡</h3><form id="letterForm"><label>Título<input name="title" required placeholder="Para cuando leas esto…"></label><label>¿Quién escribe?<select name="from"><option>Fernanda</option><option>Rodrigo / Camil</option></select></label><label>Tu carta<textarea name="body" rows="6" required placeholder="Escribí todo eso que querés guardar…"></textarea></label><button class="btn" type="submit">Guardar carta ↗</button></form>`);$('#letterForm').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));f.date=new Date().toLocaleDateString('es-AR');const a=store.get('letters');a.push(f);store.set('letters',a);renderLetters();closeModal();toast('Carta guardada en nuestro buzón ♡')}};renderLetters();

// Wishlist
const defaultWishes=['Ver un atardecer juntos','Hacer nuestro primer viaje','Cocinar algo nuevo en equipo','Tener una noche de películas','Sacar una foto en cada estación'];function renderWishes(){const a=store.get('wishes',defaultWishes.map(text=>({text,done:false})));$('#wishList').innerHTML=a.map((w,i)=>`<div class="wish-row ${w.done?'done':''}"><input type="checkbox" data-wish="${i}" ${w.done?'checked':''}><span>${escapeHTML(w.text)}</span><button data-del-wish="${i}">×</button></div>`).join('');$('#wishList').querySelectorAll('[data-wish]').forEach(c=>c.onchange=()=>{const x=store.get('wishes',defaultWishes.map(text=>({text,done:false})));x[+c.dataset.wish].done=c.checked;store.set('wishes',x);renderWishes()});$('#wishList').querySelectorAll('[data-del-wish]').forEach(b=>b.onclick=()=>{const x=store.get('wishes',defaultWishes.map(text=>({text,done:false})));x.splice(+b.dataset.delWish,1);store.set('wishes',x);renderWishes()})}
$('#addWish').onclick=()=>{const v=$('#wishInput').value.trim();if(!v)return;const a=store.get('wishes',defaultWishes.map(text=>({text,done:false})));a.push({text:v,done:false});store.set('wishes',a);$('#wishInput').value='';renderWishes()};$('#wishInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('#addWish').click()});renderWishes();

// Retos
const defaultChallenges=['Elegir una canción que nos represente','Hacer una cita sorpresa low cost','Escribir 3 cosas que admiramos del otro','Probar una comida que nunca comimos','Recrear nuestra primera foto','Mirar las estrellas y pedir un deseo'];function renderChallenges(){const a=store.get('challenges',defaultChallenges.map(text=>({text,done:false})));$('#challengeGrid').innerHTML=a.map((c,i)=>`<article class="challenge-card ${c.done?'done':''}"><span class="quest-no">QUEST Nº ${String(i+1).padStart(2,'0')}</span><p>${escapeHTML(c.text)}</p><button data-challenge="${i}">${c.done?'✓ COMPLETADO':'MARCAR COMO HECHO ↗'}</button><button data-del-challenge="${i}" style="position:absolute;right:12px;top:13px">×</button></article>`).join('');$('#challengeGrid').querySelectorAll('[data-challenge]').forEach(b=>b.onclick=()=>{const x=store.get('challenges',defaultChallenges.map(text=>({text,done:false})));x[+b.dataset.challenge].done=!x[+b.dataset.challenge].done;store.set('challenges',x);renderChallenges()});$('#challengeGrid').querySelectorAll('[data-del-challenge]').forEach(b=>b.onclick=()=>{const x=store.get('challenges',defaultChallenges.map(text=>({text,done:false})));x.splice(+b.dataset.delChallenge,1);store.set('challenges',x);renderChallenges()})}
$('#addChallenge').onclick=()=>{const v=$('#challengeInput').value.trim();if(!v)return;const a=store.get('challenges',defaultChallenges.map(text=>({text,done:false})));a.push({text:v,done:false});store.set('challenges',a);$('#challengeInput').value='';renderChallenges()};renderChallenges();

// Diario mensual
function renderMonths(){const a=store.get('months');$('#monthEntries').innerHTML=a.slice().reverse().map(m=>`<article class="month-entry"><h4>♡ ${escapeHTML(m.month)}</h4><b>FERNANDA</b><p>${escapeHTML(m.fer)}</p><b>CAMIL</b><p>${escapeHTML(m.partner)}</p></article>`).join('')}
$('#monthDate').value=new Date().toISOString().slice(0,7);$('#saveMonth').onclick=()=>{const month=$('#monthDate').value,fer=$('#ferNote').value.trim(),partner=$('#camilNote').value.trim();if(!month||(!fer&&!partner)){toast('Completá el mes y al menos una reflexión ♡');return}const a=store.get('months');a.push({month,fer:fer||'—',partner:partner||'—'});store.set('months',a);$('#ferNote').value='';$('#camilNote').value='';renderMonths();toast('Nuestro mes quedó guardado ♡')};renderMonths();

// Navegación por PANTALLAS independientes: cada botón abre una vista y oculta las demás.
function showView(name){
  const panels=[...document.querySelectorAll('.view-panel')];
  const target=panels.find(p=>p.dataset.view===name)||document.querySelector('[data-view="home"]');
  panels.forEach(p=>p.classList.toggle('active',p===target));
  document.querySelectorAll('.topbar nav a[data-go]').forEach(a=>a.classList.toggle('active',a.dataset.go===target.dataset.view));
  document.querySelector('.topbar nav').classList.remove('show');
  window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('[data-go]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();showView(a.dataset.go)}));
$('#menuBtn').onclick=()=>document.querySelector('.topbar nav').classList.toggle('show');

// Portada de entrada: el sitio aparece recién cuando presionan el botón.
$('#enterButton').onclick=()=>{const gate=$('#entryScreen');gate.classList.add('leaving');setTimeout(()=>{$('#siteShell').hidden=false;gate.remove();document.body.classList.add('site-entered');showView('home')},650)};
showView('home');
