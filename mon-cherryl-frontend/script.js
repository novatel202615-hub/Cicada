/* ==========================================================================
   Mon Cherryl — lógica de la interfaz
   Conecta con TU backend (el FastAPI del zip: /ai/respond, /tts, /chat/*)
   o, en modo directo, con OpenRouter (IA) y ElevenLabs (voz) desde el navegador.
   ========================================================================== */

// ---------- Referencias del DOM ----------
const btnMic = document.getElementById('btnMic');
const btnStopSpeech = document.getElementById('btnStopSpeech');
const btnAddProtocol = document.getElementById('btnAddProtocol');
const btnPartnerChat = document.getElementById('btnPartnerChat');
const btnSettingsMenu = document.getElementById('btnSettingsMenu');
const btnHistory = document.getElementById('btnHistory');
const btnProtocolsMenu = document.getElementById('btnProtocolsMenu');

const micLabel = document.getElementById('micLabel');
const systemChip = document.querySelector('.system-chip');
const stateText = document.getElementById('stateText');
const listeningText = document.getElementById('listeningText');
const responseText = document.getElementById('responseText');
const activityLabel = document.getElementById('activityLabel');
const activityList = document.getElementById('activityList');
const historyCount = document.getElementById('historyCount');
const core = document.getElementById('core');
const wave = document.getElementById('wave');
const commandInput = document.getElementById('commandInput');
const btnCommand = document.getElementById('btnCommand');

const localTime = document.getElementById('localTime');
const currentLocation = document.getElementById('currentLocation');
const weatherStatus = document.getElementById('weatherStatus');
const temperature = document.getElementById('temperature');

const telProc = document.getElementById('telProc');
const telProcBar = document.getElementById('telProcBar');
const telMem = document.getElementById('telMem');
const telMemBar = document.getElementById('telMemBar');
const telConn = document.getElementById('telConn');
const telConnBar = document.getElementById('telConnBar');
const telLatency = document.getElementById('telLatency');
const syncFooter = document.getElementById('syncFooter');

const sidebar = document.getElementById('sidebar');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const btnSidebarToggle = document.getElementById('btnSidebarToggle');
const btnSidebarClose = document.getElementById('btnSidebarClose');
const mapSection = document.getElementById('mapSection');
const btnMapToggle = document.getElementById('btnMapToggle');

const settingsOverlay = document.getElementById('settingsOverlay');
const cfgMode = document.getElementById('cfgMode');
const cfgApiUrl = document.getElementById('cfgApiUrl');
const cfgApiKey = document.getElementById('cfgApiKey');
const cfgOpenRouterKey = document.getElementById('cfgOpenRouterKey');
const cfgOpenRouterModel = document.getElementById('cfgOpenRouterModel');
const cfgElevenKey = document.getElementById('cfgElevenKey');
const cfgVoiceId = document.getElementById('cfgVoiceId');
const cfgMyName = document.getElementById('cfgMyName');
const cfgPartnerName = document.getElementById('cfgPartnerName');
const directFields = document.getElementById('directFields');
const backendFields = document.getElementById('backendFields');

const ASSISTANT_PERSONA_DEFAULT = 'Eres Mon Cherryl, un asistente personal cercano, cálido y directo. ' +
  'Respondes en español, de forma clara y detallada cuando la pregunta lo amerita, y breve cuando no.';

let isListening = false;
let recognition = null;
let currentAudio = null;
let lastLat = null;
let lastLon = null;
let history = JSON.parse(localStorage.getItem('mc-history') || '[]');

// ---------------------------------------------------------------------------
// Configuración (guardada en este teléfono)
// ---------------------------------------------------------------------------

function getConfig() {
  return {
    mode: localStorage.getItem('mc-mode') || 'direct',
    apiUrl: (localStorage.getItem('mc-api-url') || '').replace(/\/$/, ''),
    apiKey: localStorage.getItem('mc-api-key') || '',
    openrouterKey: localStorage.getItem('mc-openrouter-key') || '',
    openrouterModel: localStorage.getItem('mc-openrouter-model') || 'meta-llama/llama-3.3-70b-instruct:free',
    elevenKey: localStorage.getItem('mc-eleven-key') || '',
    voiceId: localStorage.getItem('mc-voice-id') || '',
    myName: localStorage.getItem('mc-my-name') || 'Tú',
    partnerName: localStorage.getItem('mc-partner-name') || 'Tu pareja',
  };
}

function isDirectMode(cfg) {
  return (cfg || getConfig()).mode !== 'backend';
}

function updateSettingsModeVisibility() {
  const direct = cfgMode.value !== 'backend';
  directFields.style.display = direct ? '' : 'none';
  backendFields.style.display = direct ? 'none' : '';
}

function openSettings() {
  const cfg = getConfig();
  cfgMode.value = cfg.mode;
  cfgApiUrl.value = cfg.apiUrl;
  cfgApiKey.value = cfg.apiKey;
  cfgOpenRouterKey.value = cfg.openrouterKey;
  cfgOpenRouterModel.value = cfg.openrouterModel;
  cfgElevenKey.value = cfg.elevenKey;
  cfgVoiceId.value = cfg.voiceId;
  cfgMyName.value = cfg.myName;
  cfgPartnerName.value = cfg.partnerName;
  updateSettingsModeVisibility();
  settingsOverlay.classList.add('open');
}

function closeSettings() {
  settingsOverlay.classList.remove('open');
}

function saveSettings() {
  localStorage.setItem('mc-mode', cfgMode.value);
  localStorage.setItem('mc-api-url', cfgApiUrl.value.trim());
  localStorage.setItem('mc-api-key', cfgApiKey.value.trim());
  localStorage.setItem('mc-openrouter-key', cfgOpenRouterKey.value.trim());
  localStorage.setItem('mc-openrouter-model', cfgOpenRouterModel.value.trim() || 'meta-llama/llama-3.3-70b-instruct:free');
  localStorage.setItem('mc-eleven-key', cfgElevenKey.value.trim());
  localStorage.setItem('mc-voice-id', cfgVoiceId.value.trim());
  localStorage.setItem('mc-my-name', cfgMyName.value.trim() || 'Tú');
  localStorage.setItem('mc-partner-name', cfgPartnerName.value.trim() || 'Tu pareja');
  closeSettings();
  checkBackendConnection();
  showResponse('Configuración guardada. Ya puedes hablar conmigo.', 'CONFIGURADO');
}

// ---------------------------------------------------------------------------
// Sidebar deslizable (móvil): oculta por defecto, se abre con el botón ☰
// ---------------------------------------------------------------------------

function openSidebar() {
  sidebar.classList.add('open');
  sidebarBackdrop.classList.add('open');
}

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarBackdrop.classList.remove('open');
}

if (btnSidebarToggle) btnSidebarToggle.addEventListener('click', openSidebar);
if (btnSidebarClose) btnSidebarClose.addEventListener('click', closeSidebar);
if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebar);
// Cerrar el drawer al elegir cualquier opción del menú, para no tapar el contenido.
document.querySelectorAll('.menu-item').forEach((item) => {
  item.addEventListener('click', () => {
    if (window.innerWidth <= 760) closeSidebar();
  });
});

// ---------------------------------------------------------------------------
// Mapa colapsado por defecto (móvil): se muestra solo al tocar "Mostrar mapa"
// ---------------------------------------------------------------------------

if (btnMapToggle) {
  btnMapToggle.addEventListener('click', () => {
    const expanded = mapSection.classList.toggle('expanded');
    btnMapToggle.textContent = expanded ? 'Ocultar mapa' : 'Mostrar mapa';
    btnMapToggle.setAttribute('aria-expanded', String(expanded));
  });
}

btnSettingsMenu.addEventListener('click', openSettings);
document.getElementById('btnCloseSettings').addEventListener('click', closeSettings);
document.getElementById('btnSaveSettings').addEventListener('click', saveSettings);
cfgMode.addEventListener('change', updateSettingsModeVisibility);
settingsOverlay.addEventListener('click', (e) => { if (e.target === settingsOverlay) closeSettings(); });

// ---------------------------------------------------------------------------
// Llamadas al backend
// ---------------------------------------------------------------------------

async function apiFetch(path, options = {}) {
  const cfg = getConfig();
  if (!cfg.apiUrl) {
    throw new Error('NO_CONFIG');
  }
  const headers = Object.assign(
    { 'Content-Type': 'application/json', 'X-API-Key': cfg.apiKey },
    options.headers || {}
  );
  const res = await fetch(cfg.apiUrl + path, Object.assign({}, options, { headers }));
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res;
}

async function checkBackendConnection() {
  const cfg = getConfig();

  if (isDirectMode(cfg)) {
    if (!cfg.openrouterKey) {
      telConn.textContent = 'SIN CONFIGURAR';
      telConn.classList.remove('ok');
      telConnBar.style.width = '0%';
      syncFooter.textContent = 'Modo directo — falta tu OpenRouter API key';
    } else {
      telConn.textContent = 'MODO DIRECTO';
      telConn.classList.add('ok');
      telConnBar.style.width = '100%';
      telLatency.textContent = 'Sin backend';
      syncFooter.textContent = `Modo directo · IA lista · voz ${cfg.elevenKey && cfg.voiceId ? 'clonada lista' : 'usa la del navegador'}`;
    }
    return;
  }

  if (!cfg.apiUrl) {
    telConn.textContent = 'SIN CONFIGURAR';
    telConn.classList.remove('ok');
    telConnBar.style.width = '0%';
    syncFooter.textContent = 'Sin configurar — ve a Preferencias';
    return;
  }
  const start = performance.now();
  try {
    const res = await fetch(cfg.apiUrl + '/health');
    const ms = Math.round(performance.now() - start);
    if (res.ok) {
      const data = await res.json();
      telConn.textContent = 'ACTIVA';
      telConn.classList.add('ok');
      telConnBar.style.width = '100%';
      telLatency.textContent = `Latencia ${ms}ms`;
      syncFooter.textContent = `Última sincronización: ahora · voz ${data.voice_configured ? 'lista' : 'sin configurar'} · IA ${data.ai_configured ? 'lista' : 'sin configurar'}`;
    } else {
      throw new Error('bad status');
    }
  } catch (e) {
    telConn.textContent = 'SIN CONEXIÓN';
    telConn.classList.remove('ok');
    telConnBar.style.width = '15%';
    syncFooter.textContent = 'No se pudo conectar con tu backend';
  }
}

// ---------------------------------------------------------------------------
// Modo directo: llamadas a OpenRouter y ElevenLabs desde el propio teléfono,
// sin pasar por ningún backend. Tus claves se guardan solo en este teléfono
// (localStorage) y viajan directo a OpenRouter/ElevenLabs en cada mensaje.
// ---------------------------------------------------------------------------

async function callOpenRouterDirect(message, context) {
  const cfg = getConfig();
  if (!cfg.openrouterKey) throw new Error('NO_OPENROUTER_KEY');

  let system = ASSISTANT_PERSONA_DEFAULT;
  if (context) system += `\n\nDatos reales disponibles ahora mismo: ${JSON.stringify(context)}`;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'Authorization': `Bearer ${cfg.openrouterKey}`,
      'HTTP-Referer': location.origin || 'https://mon-cherryl.local',
      'X-Title': 'Mon Cherryl',
    },
    body: JSON.stringify({
      model: cfg.openrouterModel || 'meta-llama/llama-3.3-70b-instruct:free',
      max_tokens: 700,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: message },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${text}`);
  }

  const data = await res.json();
  const choices = data.choices || [];
  return choices.length ? (choices[0].message?.content || '') : '';
}

async function ttsDirect(text) {
  const cfg = getConfig();
  if (!cfg.elevenKey || !cfg.voiceId) throw new Error('NO_ELEVEN_CONFIG');

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${cfg.voiceId}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {
      'xi-api-key': cfg.elevenKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      language_code: 'es',
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }

  return res.blob();
}

// ---------------------------------------------------------------------------
// Reloj, ubicación y clima reales
// ---------------------------------------------------------------------------

function updateTime() {
  if (!localTime) return;
  localTime.textContent = new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date());
}

async function fetchWeather(lat, lon) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;
    const res = await fetch(url);
    const data = await res.json();
    const temp = data.current?.temperature_2m;
    const code = data.current?.weather_code;
    temperature.textContent = temp !== undefined ? `${Math.round(temp)}°C` : '--°C';
    weatherStatus.textContent = weatherCodeToText(code);
    return { temp, description: weatherCodeToText(code) };
  } catch (e) {
    weatherStatus.textContent = 'No disponible';
    return null;
  }
}

function weatherCodeToText(code) {
  const map = {
    0: 'Despejado', 1: 'Mayormente despejado', 2: 'Parcialmente nublado', 3: 'Nublado',
    45: 'Niebla', 48: 'Niebla helada', 51: 'Llovizna ligera', 53: 'Llovizna', 55: 'Llovizna intensa',
    61: 'Lluvia ligera', 63: 'Lluvia', 65: 'Lluvia intensa', 71: 'Nieve ligera', 73: 'Nieve',
    75: 'Nieve intensa', 80: 'Chubascos', 81: 'Chubascos moderados', 82: 'Chubascos fuertes',
    95: 'Tormenta', 96: 'Tormenta con granizo', 99: 'Tormenta fuerte'
  };
  return map[code] || 'Condición desconocida';
}

async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
    const data = await res.json();
    const a = data.address || {};
    return a.city || a.town || a.village || a.county || data.display_name || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
  } catch (e) {
    return `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
  }
}

function updateLocationAndWeather() {
  if (!navigator.geolocation) {
    currentLocation.textContent = 'Geolocalización no disponible';
    return;
  }
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      lastLat = coords.latitude;
      lastLon = coords.longitude;
      currentLocation.textContent = 'Detectando...';
      const [place] = await Promise.all([
        reverseGeocode(coords.latitude, coords.longitude),
        fetchWeather(coords.latitude, coords.longitude)
      ]);
      currentLocation.textContent = place;
    },
    () => {
      currentLocation.textContent = 'Permiso denegado';
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
  );
}

function initializeWeatherInfo() {
  updateTime();
  setInterval(updateTime, 1000);
}

// ---------------------------------------------------------------------------
// Mapa
// ---------------------------------------------------------------------------

const map = document.getElementById('locationMap');
const mapLocation = document.getElementById('mapLocation');
const btnMapLocation = document.getElementById('btnMapLocation');

function updateMap(latitude, longitude, label) {
  const padding = 0.035;
  const bbox = [longitude - padding, latitude - padding, longitude + padding, latitude + padding]
    .map((v) => v.toFixed(5)).join('%2C');
  map.src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude.toFixed(5)}%2C${longitude.toFixed(5)}`;
  mapLocation.textContent = label;
}

function detectMapLocation() {
  if (!navigator.geolocation) {
    mapLocation.textContent = 'La geolocalización no está disponible';
    return;
  }
  btnMapLocation.textContent = 'Detectando...';
  btnMapLocation.disabled = true;

  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      lastLat = coords.latitude;
      lastLon = coords.longitude;
      updateMap(coords.latitude, coords.longitude, `Ubicación actual: ${coords.latitude.toFixed(4)}°, ${coords.longitude.toFixed(4)}°`);
      btnMapLocation.textContent = 'Ubicación actualizada';
      btnMapLocation.disabled = false;
      fetchWeather(coords.latitude, coords.longitude);
      reverseGeocode(coords.latitude, coords.longitude).then((p) => (currentLocation.textContent = p));
    },
    () => {
      mapLocation.textContent = 'No se pudo obtener la ubicación';
      btnMapLocation.textContent = 'Intentar de nuevo';
      btnMapLocation.disabled = false;
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
  );
}

btnMapLocation.addEventListener('click', detectMapLocation);

// ---------------------------------------------------------------------------
// Estado visual del asistente
// ---------------------------------------------------------------------------

function updateStatus(label) {
  if (!systemChip) return;
  systemChip.innerHTML = `<i></i> ${label.toUpperCase()}`;
}

function setAssistantState({ statusLabel, state, hint, response, activity }) {
  updateStatus(statusLabel);
  stateText.textContent = state;
  listeningText.textContent = hint;
  responseText.textContent = response;
  activityLabel.textContent = activity;
}

function pushActivity(text) {
  const item = document.createElement('div');
  item.className = 'activity-item';
  item.innerHTML = `<i></i><span>${text}</span><small>Ahora</small>`;
  activityList.prepend(item);
  while (activityList.children.length > 6) activityList.removeChild(activityList.lastChild);
}

function pushHistory(command, reply) {
  history.unshift({ command, reply, at: Date.now() });
  history = history.slice(0, 50);
  localStorage.setItem('mc-history', JSON.stringify(history));
  historyCount.textContent = history.length;
}

function showResponse(message, activity = 'COMPLETADO') {
  setAssistantState({
    statusLabel: 'Sistema activo',
    state: 'Listo para ayudarte',
    hint: 'Tu IA está preparada para la siguiente instrucción',
    response: message,
    activity
  });
}

function bumpTelemetry() {
  const proc = Math.round(15 + Math.random() * 30);
  const mem = Math.min(96, Math.round((JSON.parse(localStorage.getItem('mc-history') || '[]').length / 50) * 100) + 20);
  telProc.textContent = proc + '%';
  telProcBar.style.width = proc + '%';
  telMem.textContent = mem + '%';
  telMemBar.style.width = mem + '%';
}

// ---------------------------------------------------------------------------
// Núcleo: ejecutar un comando -> pedir respuesta a la IA -> hablarla
// ---------------------------------------------------------------------------

async function executeCommand(command) {
  command = (command || commandInput.value.trim());
  if (!command) {
    commandInput.focus();
    showResponse('Escribe una instrucción para que Mon Cherryl pueda ayudarte.', 'ESPERANDO TEXTO');
    return;
  }

  commandInput.value = '';
  bumpTelemetry();

  setAssistantState({
    statusLabel: 'Procesando comando',
    state: 'Analizando tu instrucción',
    hint: 'Mon Cherryl está pensando la respuesta',
    response: `Comando recibido: "${command}"`,
    activity: 'PROCESANDO'
  });
  core.classList.add('listening');

  const cfg = getConfig();
  const direct = isDirectMode(cfg);

  if (direct && !cfg.openrouterKey) {
    core.classList.remove('listening');
    showResponse('Todavía no pusiste tu OpenRouter API key. Ve a Preferencias (⚙) y pégala ahí.', 'FALTA CONFIGURAR');
    return;
  }
  if (!direct && !cfg.apiUrl) {
    core.classList.remove('listening');
    showResponse('Todavía no configuraste tu backend. Ve a Preferencias (⚙) y pon la URL y la API key de tu servidor.', 'FALTA CONFIGURAR');
    return;
  }

  try {
    const context = {
      hora_local: localTime.textContent,
      ubicacion: currentLocation.textContent,
      clima: weatherStatus.textContent,
      temperatura: temperature.textContent
    };

    let reply;
    if (direct) {
      reply = (await callOpenRouterDirect(command, context)) || 'No obtuve una respuesta de la IA.';
    } else {
      const res = await apiFetch('/ai/respond', {
        method: 'POST',
        body: JSON.stringify({ message: command, context })
      });
      const data = await res.json();
      reply = data.reply || 'No obtuve una respuesta de la IA.';
    }

    core.classList.remove('listening');
    showResponse(reply, 'COMPLETADO');
    pushActivity(command.length > 40 ? command.slice(0, 40) + '…' : command);
    pushHistory(command, reply);
    speak(reply);
  } catch (e) {
    core.classList.remove('listening');
    const msg = direct
      ? `No pude contactar a OpenRouter. Revisa tu API key en Preferencias. (${e.message})`
      : (e.message.includes('400')
        ? 'Tu backend respondió pero falta la OPENROUTER_API_KEY en su .env.'
        : `No pude contactar tu backend (${cfg.apiUrl}). Revisa que esté encendido y la URL sea correcta.`);
    showResponse(msg, 'ERROR DE CONEXIÓN');
  }
}

// ---------------------------------------------------------------------------
// Voz: reconocimiento (STT) y síntesis con tu voz clonada (TTS del backend)
// ---------------------------------------------------------------------------

function getSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = 'es-ES';
  r.continuous = false;
  r.interimResults = false;
  return r;
}

function toggleVoice() {
  if (isListening) {
    stopListening();
    return;
  }
  startListening();
}

function startListening() {
  recognition = getSpeechRecognition();
  if (!recognition) {
    showResponse('Tu navegador no soporta reconocimiento de voz. Prueba con Chrome en Android.', 'NO DISPONIBLE');
    return;
  }

  isListening = true;
  btnMic.classList.add('listening');
  core.classList.add('listening');
  wave.classList.add('active');
  micLabel.textContent = 'Detener escucha';

  setAssistantState({
    statusLabel: 'Escuchando ahora',
    state: 'Te estoy escuchando',
    hint: 'Habla con claridad, tu IA está lista',
    response: 'Escuchando...',
    activity: 'ESCUCHANDO'
  });

  recognition.onresult = (event) => {
    const said = event.results[0][0].transcript;
    stopListening();
    commandInput.value = said;
    executeCommand(said);
  };

  recognition.onerror = () => {
    stopListening();
    showResponse('No entendí nada, ¿puedes intentarlo de nuevo?', 'SIN ENTRADA');
  };

  recognition.onend = () => {
    if (isListening) stopListening();
  };

  recognition.start();
}

function stopListening() {
  isListening = false;
  btnMic.classList.remove('listening');
  core.classList.remove('listening');
  wave.classList.remove('active');
  micLabel.textContent = 'Activar voz';
  if (recognition) {
    try { recognition.stop(); } catch (e) {}
  }
}

async function speak(text) {
  const cfg = getConfig();
  const direct = isDirectMode(cfg);

  try {
    let blob = null;
    if (direct && cfg.elevenKey && cfg.voiceId) {
      blob = await ttsDirect(text);
    } else if (!direct && cfg.apiUrl) {
      const res = await apiFetch('/tts', {
        method: 'POST',
        body: JSON.stringify({ text, language_code: 'es' })
      });
      blob = await res.blob();
    }
    if (blob) {
      const url = URL.createObjectURL(blob);
      if (currentAudio) currentAudio.pause();
      currentAudio = new Audio(url);
      currentAudio.play();
      return;
    }
  } catch (e) {
    // si falla (por ejemplo claves incorrectas), caemos al TTS del navegador
  }

  // Alternativa: voz del propio navegador (no requiere ninguna API key).
  if ('speechSynthesis' in window) {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'es-ES';
    window.speechSynthesis.speak(utter);
  }
}

function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  stopListening();

  setAssistantState({
    statusLabel: 'Sistema activo',
    state: 'Listo para continuar',
    hint: 'Tu IA está esperando tu siguiente indicación',
    response: 'Respuesta detenida. Puedes agregar nuevas ideas.',
    activity: 'DETENIDA'
  });

  btnStopSpeech.classList.add('listening');
  setTimeout(() => {
    btnStopSpeech.classList.remove('listening');
    activityLabel.textContent = 'EN ESPERA';
  }, 650);
}

// ---------------------------------------------------------------------------
// Protocolos (accesos guardados localmente)
// ---------------------------------------------------------------------------

function addProtocol() {
  const text = prompt('Escribe la instrucción que quieres guardar como protocolo:');
  if (!text) return;

  const protocols = JSON.parse(localStorage.getItem('mc-protocols') || '[]');
  protocols.unshift(text);
  localStorage.setItem('mc-protocols', JSON.stringify(protocols));

  setAssistantState({
    statusLabel: 'Protocolo guardado',
    state: 'Protocolo creado',
    hint: 'Puedes ejecutarlo escribiéndolo de nuevo o desde Protocolos',
    response: `Protocolo guardado: "${text}"`,
    activity: 'NUEVO PROTOCOLO'
  });

  const arrow = btnAddProtocol.querySelector('span');
  btnAddProtocol.classList.add('protocol-added');
  if (arrow) arrow.textContent = '✓';
  setTimeout(() => {
    btnAddProtocol.classList.remove('protocol-added');
    if (arrow) arrow.textContent = '→';
  }, 1800);
}

function openProtocols() {
  const protocols = JSON.parse(localStorage.getItem('mc-protocols') || '[]');
  if (!protocols.length) {
    showResponse('Todavía no tienes protocolos guardados. Usa "Crear protocolo" en el panel lateral.', 'SIN PROTOCOLOS');
    return;
  }
  showResponse('Tus protocolos guardados:\n\n' + protocols.map((p, i) => `${i + 1}. ${p}`).join('\n'), 'PROTOCOLOS');
}

function openHistory() {
  if (!history.length) {
    showResponse('Todavía no hay historial. Habla o escribe un comando para empezar.', 'SIN HISTORIAL');
    return;
  }
  const lines = history.slice(0, 8).map((h) => `• ${h.command}`).join('\n');
  showResponse('Últimos comandos:\n\n' + lines, 'HISTORIAL');
}

// ---------------------------------------------------------------------------
// Chat de pareja (mensajes reales guardados en tu backend)
// ---------------------------------------------------------------------------

let partnerPollTimer = null;
let partnerLastSince = 0;

function createPartnerChatStyles() {
  if (document.getElementById('partnerChatStyles')) return;
  const style = document.createElement('style');
  style.id = 'partnerChatStyles';
  style.textContent = `
    .partner-chat-overlay { position: fixed; inset: 0; z-index: 1000; display: grid; padding: 20px; place-items: center; background: rgba(1,7,16,.78); backdrop-filter: blur(12px); }
    .partner-chat { display:flex; width:min(520px,100%); height:min(650px,90vh); flex-direction:column; overflow:hidden; border:1px solid rgba(55,232,255,.38); border-radius:22px; background: linear-gradient(145deg, rgba(8,35,58,.98), rgba(3,14,28,.98)); box-shadow: 0 0 45px rgba(55,232,255,.18), 0 25px 80px rgba(0,0,0,.55); }
    .partner-chat-header { display:flex; align-items:center; gap:12px; padding:18px 20px; border-bottom:1px solid rgba(55,232,255,.16); }
    .partner-avatar { display:grid; width:42px; height:42px; place-items:center; border:1px solid var(--cyan); border-radius:50%; color:#00131d; background: linear-gradient(135deg,#cfffff,var(--cyan),var(--blue)); font-size:20px; }
    .partner-chat-header strong { display:block; font:600 16px 'Space Grotesk',sans-serif; }
    .partner-chat-header small { display:flex; align-items:center; gap:6px; margin-top:4px; color:var(--green); font-size:10px; }
    .partner-online { width:6px; height:6px; border-radius:50%; background:var(--green); box-shadow:0 0 8px var(--green); }
    .partner-close { width:32px; height:32px; margin-left:auto; border:1px solid rgba(55,232,255,.2); border-radius:8px; color:var(--muted); background:rgba(55,232,255,.06); cursor:pointer; font-size:20px; }
    .partner-close:hover { color:white; border-color:var(--cyan); }
    .partner-messages { display:flex; flex:1; flex-direction:column; gap:12px; padding:20px; overflow-y:auto; }
    .partner-message { max-width:82%; padding:11px 14px; border:1px solid rgba(55,232,255,.14); border-radius:14px 14px 14px 4px; color:#c9e8ef; background:rgba(1,15,28,.75); font-size:12px; line-height:1.5; }
    .partner-message.user { align-self:flex-end; border-color:rgba(55,232,255,.3); border-radius:14px 14px 4px 14px; color:#00131d; background: linear-gradient(135deg,#b7fbff,var(--cyan)); }
    .partner-message small { display:block; margin-top:5px; opacity:.6; font-size:9px; }
    .partner-chat-form { display:flex; gap:8px; padding:14px 18px 18px; border-top:1px solid rgba(55,232,255,.16); }
    .partner-chat-form input { min-width:0; flex:1; padding:12px; border:1px solid rgba(55,232,255,.22); border-radius:10px; outline:none; color:var(--text); background:rgba(1,10,20,.7); font-size:12px; }
    .partner-send { padding:0 15px; border:0; border-radius:10px; color:#00131d; background: linear-gradient(135deg,#b7fbff,var(--cyan),var(--blue)); cursor:pointer; font-weight:700; }
    @media (max-width:680px){ .partner-chat-overlay{padding:10px} .partner-chat{height:92vh;border-radius:16px} .partner-chat-header{padding:14px} .partner-messages{padding:14px} .partner-chat-form{padding:10px} }
  `;
  document.head.appendChild(style);
}

function addPartnerMessageEl(text, type, senderLabel) {
  const messages = document.getElementById('partnerMessages');
  if (!messages) return;
  const el = document.createElement('div');
  el.className = `partner-message ${type}`;
  el.innerHTML = `${text}<small>${senderLabel} · ${new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</small>`;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

async function pollPartnerMessages() {
  const cfg = getConfig();
  if (!cfg.apiUrl) return;
  try {
    const res = await apiFetch(`/chat/messages?thread=pareja&since=${partnerLastSince}`);
    const data = await res.json();
    for (const m of data.messages) {
      const mine = m.sender === cfg.myName;
      addPartnerMessageEl(m.text, mine ? 'user' : 'partner', mine ? 'Tú' : m.sender);
      partnerLastSince = Math.max(partnerLastSince, m.created_at);
    }
  } catch (e) {
    // silencioso: seguimos intentando en el próximo ciclo
  }
}

async function sendPartnerMessage() {
  const input = document.getElementById('partnerMessageInput');
  const text = input.value.trim();
  if (!text) return;
  const cfg = getConfig();

  if (!cfg.apiUrl) {
    addPartnerMessageEl('El chat de pareja necesita un backend propio (modo "Con backend propio" en Preferencias ⚙) para poder sincronizar mensajes entre los dos teléfonos.', 'partner', 'Sistema');
    return;
  }

  input.value = '';
  addPartnerMessageEl(text, 'user', 'Tú');

  try {
    await apiFetch('/chat/send', {
      method: 'POST',
      body: JSON.stringify({ thread: 'pareja', sender: cfg.myName, text })
    });
  } catch (e) {
    addPartnerMessageEl('No se pudo enviar. Revisa la conexión con tu backend.', 'partner', 'Sistema');
  }
}

function openPartnerChat() {
  if (document.getElementById('partnerChatOverlay')) return;
  createPartnerChatStyles();

  const cfg = getConfig();
  const overlay = document.createElement('div');
  overlay.id = 'partnerChatOverlay';
  overlay.className = 'partner-chat-overlay';
  overlay.innerHTML = `
    <section class="partner-chat" role="dialog" aria-modal="true">
      <header class="partner-chat-header">
        <div class="partner-avatar">♡</div>
        <div>
          <strong>${cfg.partnerName}</strong>
          <small><i class="partner-online"></i> ${cfg.apiUrl ? 'Conectado a tu backend' : 'Sin configurar'}</small>
        </div>
        <button class="partner-close" type="button" aria-label="Cerrar chat">×</button>
      </header>
      <div id="partnerMessages" class="partner-messages" aria-live="polite"></div>
      <form class="partner-chat-form">
        <input id="partnerMessageInput" type="text" placeholder="Escribe un mensaje..." autocomplete="off">
        <button class="partner-send" type="submit">Enviar</button>
      </form>
    </section>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('.partner-close').addEventListener('click', closePartnerChat);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closePartnerChat(); });
  overlay.querySelector('.partner-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sendPartnerMessage();
  });

  partnerLastSince = 0;
  pollPartnerMessages();
  partnerPollTimer = setInterval(pollPartnerMessages, 4000);
  document.getElementById('partnerMessageInput').focus();
}

function closePartnerChat() {
  const overlay = document.getElementById('partnerChatOverlay');
  if (overlay) overlay.remove();
  if (partnerPollTimer) clearInterval(partnerPollTimer);
}

// ---------------------------------------------------------------------------
// Enlazar eventos
// ---------------------------------------------------------------------------

btnMic.addEventListener('click', toggleVoice);
btnStopSpeech.addEventListener('click', stopSpeaking);
btnAddProtocol.addEventListener('click', addProtocol);
btnCommand.addEventListener('click', () => executeCommand());
btnPartnerChat.addEventListener('click', openPartnerChat);
btnHistory.addEventListener('click', openHistory);
btnProtocolsMenu.addEventListener('click', openProtocols);

commandInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') executeCommand();
});

document.querySelectorAll('.action-card').forEach((button) => {
  button.addEventListener('click', () => executeCommand(button.dataset.command || ''));
});

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    toggleVoice();
  }
  if (event.key === 'Escape' && !document.getElementById('partnerChatOverlay')) {
    stopSpeaking();
  }
});

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

historyCount.textContent = history.length;
initializeWeatherInfo();
updateLocationAndWeather();
checkBackendConnection();
bumpTelemetry();
setInterval(checkBackendConnection, 30000);

{
  const startupCfg = getConfig();
  const needsConfig = isDirectMode(startupCfg) ? !startupCfg.openrouterKey : !startupCfg.apiUrl;
  if (needsConfig) {
    setTimeout(() => {
      showResponse('Bienvenido. Antes de empezar, pega tu OpenRouter API key en Preferencias (⚙) en el menú lateral.', 'CONFIGURACIÓN REQUERIDA');
    }, 600);
  }
}

// Registro del service worker (para que la app funcione como PWA instalable)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}
