// Frontend sencillo para ReservasAPI: sin frameworks, solo fetch.
// El token se guarda en localStorage y se envia en la cabecera Authorization.
const API = window.API_URL;
const POR_PAGINA = 5;

// Mensajes que entiende cualquier persona, segun el codigo de error de la API
// (la lista completa esta en docs/codigos-de-error.md).
const MENSAJES = {
  VALIDATION_ERROR: 'Revise los datos del formulario.',
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  EMAIL_TAKEN: 'Ese correo ya está registrado.',
  TOKEN_MISSING: 'Debe iniciar sesión.',
  TOKEN_INVALID: 'Su sesión venció. Inicie sesión otra vez.',
  FORBIDDEN_ROLE: 'Su usuario no tiene permiso para esto.',
  SPACE_NOT_FOUND: 'El espacio ya no existe.',
  RESERVATION_OVERLAP: 'Ese horario ya está reservado. Elija otro.',
  RESERVATION_NOT_FOUND: 'La reserva no existe.',
  NOT_RESERVATION_OWNER: 'Solo puede cancelar sus propias reservas.',
  RESERVATION_ALREADY_CANCELLED: 'Esa reserva ya estaba cancelada.',
  TOO_MANY_REQUESTS: 'Demasiados intentos. Espere 15 minutos.',
  DATABASE_UNAVAILABLE: 'El servicio no está disponible. Intente más tarde.'
};

const $ = (id) => document.getElementById(id);
let pagina = 1;
let busqueda = '';
let modoRegistro = false;

// ---------- Llamadas a la API ----------

async function api(ruta, opciones = {}) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(API + ruta, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: opciones.body ? JSON.stringify(opciones.body) : undefined
    });
  } catch {
    throw new Error(`No se pudo conectar con la API (${API}).`);
  }

  const datos = res.status === 204 ? null : await res.json();
  if (!res.ok) {
    const { code, message, details } = datos.error;
    if (code === 'TOKEN_INVALID') cerrarSesion();
    let texto = MENSAJES[code] ?? message;
    if (Array.isArray(details)) texto += ' ' + details.map((d) => d.mensaje).join('. ');
    throw new Error(texto);
  }
  return { datos, total: Number(res.headers.get('X-Total-Count') ?? 0) };
}

// ---------- Mensajes en pantalla ----------

function avisar(texto, tipo = 'error') {
  const p = $('mensaje');
  p.textContent = texto;
  p.className = tipo;
  p.hidden = false;
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => (p.hidden = true), 6000);
}

const fecha = (iso) =>
  new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

// Crea un <li> con texto (textContent evita inyectar HTML que venga de la base).
function item(texto, boton) {
  const li = document.createElement('li');
  const span = document.createElement('span');
  span.textContent = texto;
  li.append(span);
  if (boton) li.append(boton);
  return li;
}

// ---------- Sesion ----------

function mostrarSesion() {
  const user = JSON.parse(localStorage.getItem('user') ?? 'null');
  $('acceso').hidden = !!user;
  $('app').hidden = !user;
  $('sesion').hidden = !user;
  if (user) {
    $('quien').textContent = `${user.name} (${user.role})`;
    cargarEspacios();
    cargarMias();
  }
}

function cerrarSesion() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  mostrarSesion();
}

$('cambiar-modo').addEventListener('click', (e) => {
  e.preventDefault();
  modoRegistro = !modoRegistro;
  $('acceso-titulo').textContent = modoRegistro ? 'Crear cuenta' : 'Iniciar sesión';
  $('acceso-boton').textContent = modoRegistro ? 'Registrarme' : 'Entrar';
  $('campo-nombre').hidden = !modoRegistro;
  $('cambiar-modo').textContent = modoRegistro ? '¿Ya tiene cuenta? Inicie sesión' : '¿No tiene cuenta? Regístrese';
});

$('form-acceso').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    if (modoRegistro) {
      await api('/api/auth/register', { method: 'POST', body: f });
    }
    const { datos } = await api('/api/auth/login', {
      method: 'POST',
      body: { email: f.email, password: f.password }
    });
    localStorage.setItem('token', datos.token);
    localStorage.setItem('user', JSON.stringify(datos.user));
    e.target.reset();
    mostrarSesion();
  } catch (err) {
    avisar(err.message);
  }
});

$('salir').addEventListener('click', cerrarSesion);

// ---------- Espacios ----------

async function cargarEspacios() {
  try {
    const q = new URLSearchParams({ page: pagina, limit: POR_PAGINA });
    if (busqueda) q.set('search', busqueda);
    const { datos, total } = await api(`/api/spaces?${q}`);

    const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
    $('total').textContent = `${total} espacio(s) encontrado(s)`;
    $('pagina').textContent = `Página ${pagina} de ${paginas}`;
    $('anterior').disabled = pagina <= 1;
    $('siguiente').disabled = pagina >= paginas;

    $('espacios').replaceChildren(
      ...datos.map((s) => item(`${s.name} · ${s.type} · ${s.location} · ${s.capacity} personas`))
    );
    const select = $('select-espacio');
    select.replaceChildren(
      ...datos.map((s) => {
        const o = document.createElement('option');
        o.value = s.id;
        o.textContent = s.name;
        return o;
      })
    );
    cargarOcupados();
  } catch (err) {
    avisar(err.message);
  }
}

$('form-buscar').addEventListener('submit', (e) => {
  e.preventDefault();
  busqueda = new FormData(e.target).get('search').trim();
  pagina = 1;
  cargarEspacios();
});
$('anterior').addEventListener('click', () => { pagina--; cargarEspacios(); });
$('siguiente').addEventListener('click', () => { pagina++; cargarEspacios(); });

// ---------- Reservas ----------

async function cargarOcupados() {
  const id = $('select-espacio').value;
  if (!id) return $('ocupados').replaceChildren();
  try {
    const { datos } = await api(`/api/spaces/${id}/reservas`);
    $('ocupados').replaceChildren(
      ...(datos.length
        ? datos.map((r) => item(`${fecha(r.startsAt)} → ${fecha(r.endsAt)}`))
        : [item('Sin reservas próximas: todo libre.')])
    );
  } catch (err) {
    avisar(err.message);
  }
}
$('select-espacio').addEventListener('change', cargarOcupados);

$('form-reservar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await api('/api/reservations', {
      method: 'POST',
      body: {
        spaceId: Number(f.spaceId),
        // datetime-local viene sin zona horaria: se convierte a ISO con la zona del navegador.
        startsAt: new Date(f.startsAt).toISOString(),
        endsAt: new Date(f.endsAt).toISOString()
      }
    });
    avisar('Reserva confirmada.', 'ok');
    cargarOcupados();
    cargarMias();
  } catch (err) {
    avisar(err.message);
  }
});

async function cargarMias() {
  try {
    const { datos } = await api('/api/reservations/mias');
    $('mias').replaceChildren(
      ...(datos.length
        ? datos.map((r) => {
            let boton;
            if (r.status === 'CONFIRMED') {
              boton = document.createElement('button');
              boton.className = 'secundario';
              boton.textContent = 'Cancelar';
              boton.addEventListener('click', () => cancelar(r.id));
            }
            const estado = r.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada';
            return item(`${r.space.name} · ${fecha(r.startsAt)} → ${fecha(r.endsAt)} · ${estado}`, boton);
          })
        : [item('Todavía no tiene reservas.')])
    );
  } catch (err) {
    avisar(err.message);
  }
}

async function cancelar(id) {
  try {
    await api(`/api/reservations/${id}/cancelar`, { method: 'PATCH' });
    avisar('Reserva cancelada.', 'ok');
    cargarMias();
    cargarOcupados();
  } catch (err) {
    avisar(err.message);
  }
}

mostrarSesion();
