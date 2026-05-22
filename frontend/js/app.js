/**
 * PROYECTO MONITOREO Y CONTROL IOT - ESTÉTICA FUTURISTA
 * CORE DE LÓGICA DE INTERFAZ DADOS (VANILLA JS)
 */

// Configuración global de la API del Servidor
const API_URL = 'http://localhost:3000';

// Estados del Sistema
let token = localStorage.getItem('jwt_token') || null;
let usuarioLogueado = JSON.parse(localStorage.getItem('user_data')) || null;
let socket = null;
let estadoBombillo = 'OFF';
let historicoLecturas = [];
let chartInterval = null;
let mockMode = false; // Se activa si no se detecta el Backend NestJS

// Elementos del DOM
const splashScreen = document.getElementById('splash-screen');
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const typewriterElement = document.getElementById('typewriter');
const progressBar = document.getElementById('progress-bar');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authTitle = document.getElementById('auth-panel-title');
const authSubtitle = document.getElementById('auth-panel-sub');
const switchAuthBtn = document.getElementById('switch-auth');
const submitAuthBtn = document.getElementById('submit-auth');

// Elementos del Dashboard
const valSensor = document.getElementById('val-sensor');
const valConexStatus = document.getElementById('val-conex-status');
const valConectividad = document.getElementById('val-conectividad');
const valServerIp = document.getElementById('val-server-ip');
const ledIndicator = document.getElementById('led-indicator');
const powerBtn = document.getElementById('power-btn');
const powerStatusText = document.getElementById('power-status-text');
const tableBody = document.getElementById('table-body');
const logoutBtn = document.getElementById('logout-btn');
const toastNotification = document.getElementById('notification-toast');
const toastMsg = document.getElementById('toast-msg');

// ==========================================
// 1. INICIALIZADOR DE SPLASH Y EFECTOS
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  inicializarMenuOperaciones();
  iniciarTypewriter("SISTEMA IOT - INICIANDO PROTOCOLOS...", () => {
    iniciarBarraProgreso(100, () => {
      // Ocultar Splash con transición suave
      splashScreen.classList.add('hidden');
      
      // Evaluar sesión de usuario
      if (token && usuarioLogueado) {
        cargarDashboard();
      } else {
        mostrarAuthScreen(true); // Mostrar Login por defecto
      }
    });
  });
});

// Animación de Typewriter
function iniciarTypewriter(texto, callback) {
  let index = 0;
  typewriterElement.textContent = "";
  
  function escribir() {
    if (index < texto.length) {
      typewriterElement.textContent += texto.charAt(index);
      index++;
      setTimeout(escribir, 40); // 40ms por caracter
    } else {
      if (callback) setTimeout(callback, 500);
    }
  }
  escribir();
}

// Carga de barra de progreso
function iniciarBarraProgreso(limite, callback) {
  let actual = 0;
  const interval = setInterval(() => {
    actual += Math.floor(Math.random() * 4) + 1; // Incrementos aleatorios
    if (actual >= limite) {
      actual = limite;
      progressBar.style.width = actual + '%';
      clearInterval(interval);
      if (callback) setTimeout(callback, 200);
    } else {
      progressBar.style.width = actual + '%';
    }
  }, 30);
}

// Mostrar Toast Notificación Sci-Fi
function mostrarNotificacion(mensaje) {
  toastMsg.textContent = mensaje;
  toastNotification.classList.add('show');
  setTimeout(() => {
    toastNotification.classList.remove('show');
  }, 4000);
}

// ==========================================
// 2. LOGICA DE AUTENTICACION TERMINAL
// ==========================================
let esPantallaLogin = true;

// Cambiar entre Login y Registro
switchAuthBtn.addEventListener('click', (e) => {
  e.preventDefault();
  esPantallaLogin = !esPantallaLogin;
  
  if (esPantallaLogin) {
    authTitle.textContent = "ACCESO AL SISTEMA";
    authSubtitle.textContent = "INGRESE SUS CREDENCIALES DE ENLACE";
    submitAuthBtn.textContent = "INICIAR SESIÓN";
    switchAuthBtn.textContent = "REGISTRAR ENLACE DISPOSITIVO";
    document.getElementById('form-group-name').style.display = 'none';
    document.getElementById('reg-nombre').removeAttribute('required');
  } else {
    authTitle.textContent = "REGISTRO DE ENLACE";
    authSubtitle.textContent = "CREAR NUEVAS CREDENCIALES HUD";
    submitAuthBtn.textContent = "REGISTRAR";
    switchAuthBtn.textContent = "VOLVER A ACCESO";
    document.getElementById('form-group-name').style.display = 'block';
    document.getElementById('reg-nombre').setAttribute('required', 'true');
  }
});

// Enviar formulario (Login o Registro)
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  
  if (esPantallaLogin) {
    // Procesar Inicio de Sesión
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      
      if (response.ok && data.exito) {
        token = data.accessToken;
        usuarioLogueado = data.usuario;
        
        localStorage.setItem('jwt_token', token);
        localStorage.setItem('user_data', JSON.stringify(usuarioLogueado));
        
        mostrarNotificacion(`ACCESO CONCEDIDO: ${usuarioLogueado.nombre.toUpperCase()}`);
        cargarDashboard();
      } else {
        mostrarNotificacion(`❌ ACCESO DENEGADO: ${data.message || 'Credenciales Inválidas'}`);
      }
    } catch (err) {
      console.warn("Servidor backend no disponible. Iniciando Modo Simulador para pruebas locales...");
      iniciarModoSimulador(email);
    }
  } else {
    // Procesar Registro de Usuario
    const nombre = document.getElementById('reg-nombre').value;
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password })
      });
      
      const data = await response.json();
      
      if (response.ok && data.exito) {
        mostrarNotificacion("REGISTRO EXITOSO. INICIANDO SESIÓN...");
        // Auto-login posterior al registro
        esPantallaLogin = true;
        document.getElementById('login-password').value = password;
        loginForm.dispatchEvent(new Event('submit'));
      } else {
        mostrarNotificacion(`❌ ERROR REGISTRO: ${data.message}`);
      }
    } catch (err) {
      mostrarNotificacion("❌ ERROR: Servidor inalcanzable para registro.");
    }
  }
});

function mostrarAuthScreen(mostrar) {
  if (mostrar) {
    authScreen.classList.remove('hidden');
    dashboardScreen.classList.add('hidden');
  } else {
    authScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
  }
}

// ==========================================
// 3. CARGA Y SINCRONIZACIÓN DEL DASHBOARD
// ==========================================
async function cargarDashboard() {
  mostrarAuthScreen(false);
  document.getElementById('hud-user-name').textContent = usuarioLogueado.nombre.toUpperCase();
  
  // Sincronizar campos del drawer con el usuario en sesión
  const drawerOperatorName = document.getElementById('drawer-operator-name');
  const drawerOperatorEmail = document.getElementById('drawer-operator-email');
  if (drawerOperatorName && usuarioLogueado) {
    drawerOperatorName.value = usuarioLogueado.nombre;
    drawerOperatorEmail.value = usuarioLogueado.email || '';
  }
  
  // Consultar configuración actual REST de dispositivos
  try {
    const res = await fetch(`${API_URL}/dispositivos`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const dispositivos = await res.json();
    
    // Obtener estado del actuador bombillo (ID 1)
    const bombillo = dispositivos.find(d => d.id === 1);
    if (bombillo) {
      actualizarUIBombillo(bombillo.estadoActual);
    }
    
    mockMode = false;
    valServerIp.textContent = "127.0.0.1:3000";
    valConectividad.textContent = "ONLINE (TCP/REST)";
  } catch (err) {
    console.warn("No se pudo conectar con la API REST del backend. Manteniendo simulador.");
    valServerIp.textContent = "LOCAL_HOST (HUD)";
    valConectividad.textContent = "INTEGRIDAD LOCAL (SIMULACIÓN)";
  }

  // Cargar lecturas históricas
  await cargarHistorial();

  // Inicializar Gráfico Canvas
  inicializarCanvasGrafico();

  // Conectar WebSocket / Socket.io
  conectarWebsocket();
}

// Cargar lecturas históricas vía REST
async function cargarHistorial() {
  try {
    const res = await fetch(`${API_URL}/lecturas`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const lecturas = await res.json();
    historicoLecturas = lecturas;
    actualizarTablaHUD();
  } catch (err) {
    // Si falla, crear lecturas mock históricas
    historicoLecturas = [];
    for (let i = 0; i < 8; i++) {
      historicoLecturas.push({
        id: `MOCK-${i}`,
        dispositivoId: 2,
        valor: (50 + Math.sin(i) * 20 + Math.random() * 5).toFixed(1),
        timestamp: new Date(Date.now() - i * 60000).toISOString()
      });
    }
    actualizarTablaHUD();
  }
}

// Rellenar tabla HUD con brackets y estilos
function actualizarTablaHUD() {
  tableBody.innerHTML = "";
  historicoLecturas.forEach(lec => {
    const tr = document.createElement('tr');
    
    const tdId = document.createElement('td');
    tdId.textContent = `[${lec.id.substring(0, 8).toUpperCase()}]`;
    tdId.style.color = 'var(--primary)';
    
    const tdDev = document.createElement('td');
    tdDev.textContent = lec.dispositivoId === 2 ? "SENSOR_SEÑAL_ESP32" : `ACTUADOR_${lec.dispositivoId}`;
    
    const tdVal = document.createElement('td');
    tdVal.innerHTML = `<span style="font-weight:bold; color:var(--text-main);">${Number(lec.valor).toFixed(1)}</span> <span style="color:var(--primary); font-size:0.8rem;">%</span>`;
    
    const tdTime = document.createElement('td');
    const d = new Date(lec.timestamp);
    tdTime.textContent = d.toLocaleTimeString() + " - " + d.toLocaleDateString();
    
    tr.appendChild(tdId);
    tr.appendChild(tdDev);
    tr.appendChild(tdVal);
    tr.appendChild(tdTime);
    tableBody.appendChild(tr);
  });
}

// ==========================================
// 4. CONEXIÓN WEBSOCKET (SOCKET.IO)
// ==========================================
function conectarWebsocket() {
  if (mockMode) return;
  
  try {
    // Cargar Socket.io de forma asíncrona desde el CDN declarado en el HTML
    socket = io(API_URL);
    
    socket.on('connect', () => {
      console.log("WebSocket HUD Enlazado con éxito al backend.");
      ledIndicator.classList.add('online');
      valConexStatus.textContent = "ENLAZADO";
      mostrarNotificacion("SISTEMA TELEMÉTRICO: ENLACE COMPLETO");
    });
    
    socket.on('disconnect', () => {
      console.warn("WebSocket HUD Desconectado.");
      ledIndicator.classList.remove('online');
      valConexStatus.textContent = "DESCONECTADO";
      mostrarNotificacion("⚠️ ALERTA: ENLACE TELEMÉTRICO INTERRUMPIDO");
    });

    // Escuchar nuevas lecturas de sensores enviadas vía MQTT
    socket.on('lectura_recibida', (nuevaLectura) => {
      valSensor.innerHTML = `${Number(nuevaLectura.valor).toFixed(1)} <span class="telemetry-unit">%</span>`;
      
      // Agregar al histórico y refrescar tabla
      historicoLecturas.unshift(nuevaLectura);
      if (historicoLecturas.length > 50) historicoLecturas.pop();
      actualizarTablaHUD();

      // Agregar punto al gráfico
      agregarPuntoGrafico(nuevaLectura.valor);
    });

    // Escuchar cambios de estado del bombillo
    socket.on('estado_bombillo', (data) => {
      actualizarUIBombillo(data.estado);
      mostrarNotificacion(`CAMBIO ESTADO BOMBILLO: ${data.estado}`);
    });
    
  } catch (err) {
    console.error("No se pudo instanciar la conexión WebSocket:", err);
  }
}

// ==========================================
// 5. CONTROL ON/OFF BOMBILLO (ACTUADOR)
// ==========================================
powerBtn.addEventListener('click', async () => {
  const nuevaAccion = estadoBombillo === 'ON' ? 'OFF' : 'ON';
  
  if (mockMode) {
    // Comportamiento simulador
    actualizarUIBombillo(nuevaAccion);
    mostrarNotificacion(`INTERRUPTOR MANUAL: BOMBILLO ${nuevaAccion}`);
    
    // Agregar un registro mock al historial
    const mockLec = {
      id: `MOCK-CTRL-${Math.floor(Math.random()*1000)}`,
      dispositivoId: 1,
      valor: nuevaAccion === 'ON' ? 100 : 0,
      timestamp: new Date().toISOString()
    };
    historicoLecturas.unshift(mockLec);
    actualizarTablaHUD();
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/dispositivos/1/control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ accion: nuevaAccion })
    });
    
    const data = await res.json();
    if (res.ok && data.exito) {
      actualizarUIBombillo(nuevaAccion);
      mostrarNotificacion(`COMANDO DESPACHADO: BOMBILLO ${nuevaAccion}`);
    } else {
      mostrarNotificacion(`❌ FALLO DE CONTROL: ${data.message}`);
    }
  } catch (err) {
    mostrarNotificacion("❌ ERROR: Servidor de control inaccesible.");
  }
});

function actualizarUIBombillo(estado) {
  estadoBombillo = estado;
  if (estado === 'ON') {
    powerBtn.classList.add('active');
    powerStatusText.innerHTML = '<span class="status-on">ACTIVO (ON)</span>';
  } else {
    powerBtn.classList.remove('active');
    powerStatusText.innerHTML = '<span class="status-off">INACTIVO (OFF)</span>';
  }
}

// ==========================================
// 6. DISEÑO DE GRÁFICA FUTURISTA (CANVAS)
// ==========================================
let canvas = null;
let ctx = null;
let puntosGrafica = [];
const maxPuntos = 30;

function inicializarCanvasGrafico() {
  canvas = document.getElementById('signal-chart');
  ctx = canvas.getContext('2d');
  
  // Ajustar resolución de píxeles
  ajustarResolucionCanvas();
  window.addEventListener('resize', ajustarResolucionCanvas);
  
  // Inicializar puntos con valores base
  puntosGrafica = Array(maxPuntos).fill(50);
  
  // Iniciar ciclo de dibujado a 60 FPS
  function animar() {
    dibujarGraficaSciFi();
    requestAnimationFrame(animar);
  }
  animar();

  // Si estamos en modo simulación, generamos telemetría periódica
  if (mockMode || !socket) {
    if (chartInterval) clearInterval(chartInterval);
    chartInterval = setInterval(() => {
      const waves = Math.sin(Date.now() / 3000) * 15 + 50 + (Math.random() * 6 - 3);
      valSensor.innerHTML = `${waves.toFixed(1)} <span class="telemetry-unit">%</span>`;
      
      agregarPuntoGrafico(waves);
      
      // Alimentar tabla periódicamente
      if (Math.random() > 0.6) {
        const mockNew = {
          id: `SIM-${Math.floor(Math.random()*100000)}`,
          dispositivoId: 2,
          valor: waves.toFixed(1),
          timestamp: new Date().toISOString()
        };
        historicoLecturas.unshift(mockNew);
        if (historicoLecturas.length > 50) historicoLecturas.pop();
        actualizarTablaHUD();
      }
    }, 2000);
  }
}

function ajustarResolucionCanvas() {
  if (!canvas) return;
  const rect = canvas.parentNode.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

function agregarPuntoGrafico(valor) {
  puntosGrafica.push(Number(valor));
  if (puntosGrafica.length > maxPuntos) {
    puntosGrafica.shift();
  }
}

function dibujarGraficaSciFi() {
  if (!ctx || !canvas) return;
  
  const w = canvas.width;
  const h = canvas.height;
  
  // 1. Limpiar fondo negro profundo
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, w, h);
  
  // 2. Dibujar cuadrícula tenue de radar
  ctx.strokeStyle = 'rgba(255, 69, 0, 0.05)';
  ctx.lineWidth = 1;
  
  // Líneas verticales
  const divisionesX = 10;
  for (let i = 0; i <= divisionesX; i++) {
    const x = (w / divisionesX) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  
  // Líneas horizontales
  const divisionesY = 6;
  for (let i = 0; i <= divisionesY; i++) {
    const y = (h / divisionesY) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  
  // Ejes y texto auxiliar
  ctx.fillStyle = 'rgba(255, 69, 0, 0.4)';
  ctx.font = '10px "Share Tech Mono"';
  ctx.fillText("MAX: 100%", 10, 20);
  ctx.fillText("MED:  50%", 10, h / 2 + 4);
  ctx.fillText("MIN:   0%", 10, h - 10);
  ctx.fillText("BUS TELEMETRÍA ESP32 [ONLINE]", w - 180, 20);

  // 3. Trazar curva de la señal con Glow
  if (puntosGrafica.length > 1) {
    ctx.beginPath();
    
    // Mapear primer punto
    let x0 = 0;
    let y0 = h - (puntosGrafica[0] / 100) * (h - 40) - 20;
    ctx.moveTo(x0, y0);
    
    const pasoX = w / (maxPuntos - 1);
    for (let i = 1; i < puntosGrafica.length; i++) {
      const x = pasoX * i;
      const y = h - (puntosGrafica[i] / 100) * (h - 40) - 20;
      
      // Suavizado de curva bezier
      const xc = (x0 + x) / 2;
      const yc = (y0 + y) / 2;
      ctx.quadraticCurveTo(x0, y0, xc, yc);
      
      x0 = x;
      y0 = y;
    }
    ctx.lineTo(x0, y0);
    
    // Configurar Neon Glow
    ctx.strokeStyle = '#FF4500';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#FF4500';
    ctx.stroke();
    
    // Apagar sombras para el relleno
    ctx.shadowBlur = 0;
    
    // Relleno gradiente bajo la curva (naranja a transparente)
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    
    const gradiente = ctx.createLinearGradient(0, 0, 0, h);
    gradiente.addColorStop(0, 'rgba(255, 69, 0, 0.25)');
    gradiente.addColorStop(1, 'rgba(255, 69, 0, 0)');
    ctx.fillStyle = gradiente;
    ctx.fill();
  }

  // 4. Efecto de escaneo barrido vertical (Radar Sweep Line)
  const sweepX = (Date.now() / 15) % (w + 200) - 100;
  const sweepGrad = ctx.createLinearGradient(sweepX - 50, 0, sweepX + 50, 0);
  sweepGrad.addColorStop(0, 'rgba(255, 69, 0, 0)');
  sweepGrad.addColorStop(0.5, 'rgba(255, 69, 0, 0.15)');
  sweepGrad.addColorStop(1, 'rgba(255, 69, 0, 0)');
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(sweepX - 50, 0, 100, h);

  // 5. Efecto Scanline horizontal de cockpit HUD
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
}

// ==========================================
// 7. MODO SIMULACIÓN STAND-ALONE
// ==========================================
function iniciarModoSimulador(email) {
  mockMode = true;
  usuarioLogueado = { id: 'MOCK-USR-2026', nombre: email.split('@')[0], email: email };
  token = 'MOCK-JWT-TOKEN';
  
  localStorage.setItem('jwt_token', token);
  localStorage.setItem('user_data', JSON.stringify(usuarioLogueado));
  
  mostrarNotificacion("📡 ALERTA: BACKEND OFF. INICIANDO MODO SIMULACIÓN LOCAL");
  
  ledIndicator.classList.add('online'); // En simulación lo ponemos en online
  ledIndicator.style.boxShadow = '0 0 10px #00FF66';
  valConexStatus.textContent = "SIMULADOR";
  
  cargarDashboard();
}

// ==========================================
// 8. LOGOUT / CERRAR ENLACE
// ==========================================
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('jwt_token');
  localStorage.removeItem('user_data');
  token = null;
  usuarioLogueado = null;
  mockMode = false;
  
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  
  if (chartInterval) {
    clearInterval(chartInterval);
    chartInterval = null;
  }
  
  mostrarNotificacion("ENLACE DE COMUNICACIÓN CERRADO CON ÉXITO");
  mostrarAuthScreen(true);
});

// ==========================================
// 9. LÓGICA DEL MENÚ DE OPERACIONES HUD
// ==========================================
function inicializarMenuOperaciones() {
  const menuToggleBtn = document.getElementById('menu-toggle-btn');
  const headerAvatarTrigger = document.getElementById('header-avatar-trigger');
  const hudSideDrawer = document.getElementById('hud-side-drawer');
  const menuCloseBtn = document.getElementById('menu-close-btn');
  
  const drawerOperatorName = document.getElementById('drawer-operator-name');
  const drawerOperatorEmail = document.getElementById('drawer-operator-email');
  const saveProfileBtn = document.getElementById('save-profile-btn');
  
  const avatarFileInput = document.getElementById('avatar-file-input');
  const avatarOverlayBtn = document.getElementById('avatar-overlay-btn');
  const drawerAvatarPreview = document.getElementById('drawer-avatar-preview');
  const headerAvatarImg = document.getElementById('header-avatar-img');
  
  const protoHttp = document.getElementById('proto-http');
  const protoMqtt = document.getElementById('proto-mqtt');

  // Toggle Drawer (Abrir / Cerrar)
  if (menuToggleBtn) {
    menuToggleBtn.addEventListener('click', () => {
      hudSideDrawer.classList.toggle('open');
    });
  }
  
  if (headerAvatarTrigger) {
    headerAvatarTrigger.addEventListener('click', () => {
      hudSideDrawer.classList.add('open');
    });
  }
  
  if (menuCloseBtn) {
    menuCloseBtn.addEventListener('click', () => {
      hudSideDrawer.classList.remove('open');
    });
  }

  // Cerrar al presionar la tecla Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hudSideDrawer.classList.remove('open');
    }
  });

  // Cerrar haciendo click fuera del drawer
  document.addEventListener('click', (e) => {
    if (hudSideDrawer && hudSideDrawer.classList.contains('open')) {
      if (!hudSideDrawer.contains(e.target) && 
          (menuToggleBtn && !menuToggleBtn.contains(e.target)) && 
          (headerAvatarTrigger && !headerAvatarTrigger.contains(e.target))) {
        hudSideDrawer.classList.remove('open');
      }
    }
  });

  // Cargar imagen de avatar guardada en local
  const savedAvatar = localStorage.getItem('operator_avatar');
  if (savedAvatar) {
    if (headerAvatarImg) headerAvatarImg.src = savedAvatar;
    if (drawerAvatarPreview) drawerAvatarPreview.src = savedAvatar;
  }

  // Cargar datos actuales del operador
  if (usuarioLogueado) {
    if (drawerOperatorName) drawerOperatorName.value = usuarioLogueado.nombre;
    if (drawerOperatorEmail) drawerOperatorEmail.value = usuarioLogueado.email || '';
  }

  // Abrir cuadro de diálogo de selección de archivo al hacer click en "SUBIR"
  if (avatarOverlayBtn) {
    avatarOverlayBtn.addEventListener('click', () => {
      avatarFileInput.click();
    });
  }

  // Convertir imagen a Base64 para persistirla en localStorage de forma segura
  if (avatarFileInput) {
    avatarFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        // Verificar que sea una imagen
        if (!file.type.startsWith('image/')) {
          mostrarNotificacion("❌ ERROR: DEBE SER UNA IMAGEN VÁLIDA");
          return;
        }
        
        // Limitar tamaño a 2MB para evitar saturar el almacenamiento local
        if (file.size > 2 * 1024 * 1024) {
          mostrarNotificacion("❌ ERROR: IMAGEN DEMASIADO GRANDE (MÁX 2MB)");
          return;
        }

        const reader = new FileReader();
        reader.onload = function(event) {
          const base64String = event.target.result;
          localStorage.setItem('operator_avatar', base64String);
          if (headerAvatarImg) headerAvatarImg.src = base64String;
          if (drawerAvatarPreview) drawerAvatarPreview.src = base64String;
          mostrarNotificacion("SISTEMA: IMAGEN DE AVATAR PERSISTIDA");
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Guardar cambios del perfil de usuario localmente
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', () => {
      const newName = drawerOperatorName.value.trim();
      const newEmail = drawerOperatorEmail.value.trim();
      
      if (!newName) {
        mostrarNotificacion("❌ ERROR: IDENTIFICADOR NO PUEDE ESTAR VACÍO");
        return;
      }
      
      if (!usuarioLogueado) {
        usuarioLogueado = { id: 'MOCK-USR-2026', nombre: 'OPERADOR', email: 'operador@sena.edu.co' };
      }
      
      usuarioLogueado.nombre = newName;
      usuarioLogueado.email = newEmail;
      
      localStorage.setItem('user_data', JSON.stringify(usuarioLogueado));
      
      const hudUserName = document.getElementById('hud-user-name');
      if (hudUserName) hudUserName.textContent = newName.toUpperCase();
      
      mostrarNotificacion("PERFIL ACTUALIZADO: ENLACE RECONFIGURADO");
    });
  }

  // Conmutación de Protocolos REST HTTP o MQTT TCP
  function conmutarProtocolo(protocol) {
    localStorage.setItem('current_protocol', protocol);
    
    const valProtocolo = document.getElementById('val-protocolo');
    
    if (protocol === 'HTTP') {
      if (protoHttp) protoHttp.classList.add('active');
      if (protoMqtt) protoMqtt.classList.remove('active');
      
      if (valProtocolo) valProtocolo.textContent = "HTTP / REST";
      if (valConectividad) {
        valConectividad.textContent = mockMode ? "SIMULACIÓN (HTTP)" : "ONLINE (TCP/REST)";
      }
    } else {
      if (protoHttp) protoHttp.classList.remove('active');
      if (protoMqtt) protoMqtt.classList.add('active');
      
      if (valProtocolo) valProtocolo.textContent = "MQTT / TCP";
      if (valConectividad) {
        valConectividad.textContent = mockMode ? "ONLINE (TCP/REST)" : "ONLINE (TCP/REST)";
      }
    }
  }

  if (protoHttp && protoMqtt) {
    protoHttp.addEventListener('click', () => {
      conmutarProtocolo('HTTP');
      mostrarNotificacion("SISTEMA: ENLACE CONFIGURADO EN HTTP (REST)");
    });
    
    protoMqtt.addEventListener('click', () => {
      conmutarProtocolo('MQTT');
      mostrarNotificacion("SISTEMA: ENLACE CONFIGURADO EN MQTT (TCP)");
    });

    // Cargar protocolo persistido al iniciar
    const savedProtocol = localStorage.getItem('current_protocol') || 'MQTT';
    conmutarProtocolo(savedProtocol);
  }
}
