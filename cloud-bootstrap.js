/* ME & MY LOVE — cloud bootstrap
   Uses one shared Supabase Auth login for Fer and Camil. Both sign in with
   the same email/password. No service_role key is ever used in the browser.
*/
(async function () {
  const cfg = window.ME_AND_MY_LOVE_CONFIG || {};
  const configured = cfg.supabaseUrl && cfg.supabaseAnonKey &&
    !String(cfg.supabaseUrl).includes('PEGAR_') && !String(cfg.supabaseAnonKey).includes('PEGAR_');

  const overlay = document.createElement('div');
  overlay.id = 'cloudGate';
  overlay.innerHTML = `
    <div class="cloud-gate-card">
      <div class="cloud-gate-heart">F♡C</div>
      <p class="cloud-gate-kicker">OUR PRIVATE LITTLE UNIVERSE</p>
      <h1>Me <i>&</i> My Love</h1>
      <p class="cloud-gate-copy">Un espacio compartido para Fer & Camil. Entren con la clave que comparten.</p>
      <div id="cloudGateMessage" class="cloud-gate-message"></div>
      <form id="cloudLoginForm">
        <label>Correo compartido<input id="cloudEmail" type="email" autocomplete="username" required placeholder="el correo que usarán ambos"></label>
        <label>Contraseña compartida<input id="cloudPassword" type="password" autocomplete="current-password" required placeholder="Su clave privada"></label>
        <button type="submit" id="cloudLoginButton">Entrar a nuestro mundo ♡</button>
      </form>
      <small>Ambos usan el mismo acceso. No compartan esta clave con nadie.</small>
    </div>`;
  document.body.appendChild(overlay);

  const message = (s, error=false) => {
    const el = document.getElementById('cloudGateMessage');
    el.textContent = s; el.className = 'cloud-gate-message' + (error ? ' error' : '');
  };
  if (!configured) {
    message('Falta conectar Supabase. Completá cloud-config.js siguiendo CONFIGURAR-NUBE.txt.', true);
    document.getElementById('cloudLoginButton').disabled = true;
    return;
  }

  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
  }).catch(() => message('No se pudo cargar la conexión. Revisen internet e intenten otra vez.', true));
  if (!window.supabase) return;

  const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.meAndMyLoveSupabase = client;
  window.uploadCouplePhoto = async file => {
    const safeName = String(file.name || 'photo').replace(/[^a-zA-Z0-9._-]/g, '-');
    const path = `${crypto.randomUUID()}-${safeName}`;
    const { error } = await client.storage.from('couple-photos').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    const { data, error: signError } = await client.storage.from('couple-photos').createSignedUrl(path, 60 * 60 * 24 * 6);
    if (signError) throw signError;
    return { path, src: data.signedUrl };
  };
  window.deleteCouplePhoto = async path => {
    const { error } = await client.storage.from('couple-photos').remove([path]);
    if (error) message('No se pudo borrar el archivo de la nube: ' + error.message, true);
  };

  const payloadToLocal = async payload => {
    const copy = { ...(payload || {}) };
    if (Array.isArray(copy.photos)) {
      copy.photos = await Promise.all(copy.photos.map(async photo => {
        if (!photo?.path) return photo;
        const { data } = await client.storage.from('couple-photos').createSignedUrl(photo.path, 60 * 60 * 24 * 6);
        return { ...photo, src: data?.signedUrl || '' };
      }));
    }
    Object.entries(copy).forEach(([key, value]) => localStorage.setItem('ml_' + key, JSON.stringify(value)));
  }
  const localToPayload = () => {
    const out = {};
    for (let i=0; i<localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ml_')) {
        try {
          const value = JSON.parse(localStorage.getItem(key));
          out[key.slice(3)] = key === 'ml_photos' && Array.isArray(value)
            ? value.map(({src, ...photo}) => photo) : value;
        } catch {}
      }
    }
    return out;
  };
  let writing = false;
  let saveTimer;
  const saveCloud = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      if (writing) return;
      const { data: { user } } = await client.auth.getUser();
      if (!user) return;
      const { error } = await client.from('couple_space').upsert({
        id: 'main', payload: localToPayload(), updated_at: new Date().toISOString(), updated_by: user.id
      });
      if (error) message('No se pudo sincronizar: ' + error.message, true);
      else message('Sincronizado en la nube ♡');
    }, 650);
  };

  async function startApp() {
    message('Cargando sus recuerdos…');
    const { data, error } = await client.from('couple_space').select('payload,updated_at').eq('id','main').maybeSingle();
    if (error) { message('No se pudo leer la nube: ' + error.message, true); return; }
    if (data?.payload) { writing = true; await payloadToLocal(data.payload); writing = false; }
    overlay.remove();
    const script = document.createElement('script'); script.src = 'app.js'; document.body.appendChild(script);

    // Intercepta cambios del almacenamiento usado por la versión actual.
    const originalSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      originalSet.call(this, key, value);
      if (this === localStorage && String(key).startsWith('ml_')) saveCloud();
    };

    let lastUpdated = data?.updated_at || '';
    const channel = client.channel('couple-space-live').on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'couple_space', filter: 'id=eq.main'
    }, async change => {
      if (!change.new || change.new.updated_by === (await client.auth.getUser()).data.user?.id) return;
      if (change.new.updated_at !== lastUpdated) {
        lastUpdated = change.new.updated_at;
        writing = true; await payloadToLocal(change.new.payload); writing = false;
        sessionStorage.setItem('ml_auto_enter','1');
        location.reload();
      }
    }).subscribe();

    // La primera apertura no muestra de nuevo la portada después de recargar por sincronización.
    if (sessionStorage.getItem('ml_auto_enter') === '1') {
      sessionStorage.removeItem('ml_auto_enter');
      document.getElementById('enterButton')?.click();
    }
    window.addEventListener('beforeunload', () => client.removeChannel(channel));
  }

  document.getElementById('cloudLoginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const button = document.getElementById('cloudLoginButton'); button.disabled = true;
    message('Verificando el acceso…');
    const email = document.getElementById('cloudEmail').value.trim();
    const password = document.getElementById('cloudPassword').value;
    let { error } = await client.auth.signInWithPassword({ email, password });
    if (error && /invalid login credentials/i.test(error.message)) {
      // No se crea una cuenta automáticamente: evita registros abiertos.
      message('El acceso no coincide. Creen primero el usuario compartido en Supabase > Authentication > Users.', true);
      button.disabled = false; return;
    }
    if (error) { message(error.message, true); button.disabled = false; return; }
    await startApp();
  });

  const { data: { session } } = await client.auth.getSession();
  if (session) await startApp();
})();
