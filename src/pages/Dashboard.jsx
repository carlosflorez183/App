import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, notificacionesDeRol } from '../data/mockData';
import { certificadoDescargable } from '../data/registro';
import { usePersistentData } from '../hooks/usePersistentData';
import Select from '../components/Select';
import Icon, { Ico } from '../components/Icon';
import {
  descargarCertificado,
  entregarActividad,
  listarPorCalificar,
  marcarNotificacionLeida,
  solicitarCertificado,
} from '../api/client';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import PanelInicio, { tienePanelPropio } from '../components/PanelInicio';
import DocumentosIngreso from './DocumentosIngreso';
import RegistroNotas from '../components/RegistroNotas';
import TarjetasRegistro from '../components/TarjetasRegistro';
import TablaDatos from '../components/TablaDatos';
import Avatar from '../components/Avatar';
import { menuForRole } from '../config/navMenu';
import '../assets/css/registros.css';

export default function Dashboard() {
  const { user: sesion, roleLabels, logout, updateProfile, refrescarSesion, guardarPerfil, cambiarFoto, quitarFoto } = useAuth();
  const user = sesion || {
    name: '', role: '', code: '', username: '', email: '', phone: '', address: '',
    avatar: '', avatarClass: 'av-blue', program: '', department: '', semester: null,
  };
  const navigate = useNavigate();
  const [urlParams] = useSearchParams();

  // Las pestañas disponibles salen del menú por rol, para que el Dashboard no
  // ofrezca vistas que el usuario no tiene (p. ej. Pagos a un docente). Para el
  // estudiante la ficha define qué ve mientras está en proceso de ingreso.
  const tabsDe = (vista) =>
    menuForRole(user.role, user.estudiante)
      .flatMap((s) => s.items)
      .filter((i) => i.kind === 'view' && i.view === vista);

  const tabsAcademico = tabsDe('academico');
  const tabsLms = tabsDe('lms');
  const enIngreso = user?.estudiante?.estado === 'en_inscripcion';
  const vistaPorDefecto = enIngreso ? 'home' : tabsAcademico.length ? 'academico' : 'home';

  // Otros módulos (/admin, /admisiones) saltan a una vista concreta pasando
  // ?view= y ?tab=. Se toma en el arranque porque la vista vive en el estado.
  const [currentView, setCurrentView] = useState(
    () => urlParams.get('view') || vistaPorDefecto
  );
  const [currentTab, setCurrentTab] = useState(() => urlParams.get('tab') || '');
  // Curso elegido en la pestaña Registro de notas del docente.
  const [cursoRegistro, setCursoRegistro] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData, { recargar }] = usePersistentData();

  // Si la URL pide una pestaña que este rol no tiene, se usa la primera suya.
  const tabDe = (lista, porDefecto) =>
    lista.some((i) => i.tab === currentTab) ? currentTab : lista[0]?.tab || porDefecto;
  const tabAcademico = tabDe(tabsAcademico, 'certificados');
  const tabLms = tabDe(tabsLms, 'cursos');

  // Modales
  const [modalCert, setModalCert] = useState(null);
  const [certDestino, setCertDestino] = useState('Uso personal');
  const [modalVolante, setModalVolante] = useState(null);
  const [modalEntrega, setModalEntrega] = useState(null);
  /* Datos de la entrega que se está armando en el modal de tareas. */
  const [entregaArchivo, setEntregaArchivo] = useState(null);
  const [entregaComentario, setEntregaComentario] = useState('');
  const [entregaError, setEntregaError] = useState(null);
  const [entregando, setEntregando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);

  // Descarga de certificados: cuál está bajando y qué pasó al terminar
  const [descargando, setDescargando] = useState(null);
  const [avisoDescargas, setAvisoDescargas] = useState(null);

  // Filtros de las tarjetas KPI ('todos' = sin filtro)
  const [tareasFiltro, setTareasFiltro] = useState('todas');
  const [pagosFiltro, setPagosFiltro] = useState('todos');

  // Perfil (solo lectura + modo edición)
  const toDraft = (u) => ({
    name: u?.name || '',
    email: u?.email || '',
    phone: u?.phone || '',
    address: u?.address || '',
  });
  const [editando, setEditando] = useState(false);
  const [perfilDraft, setPerfilDraft] = useState(() => toDraft(user));
  const [perfilMsg, setPerfilMsg] = useState(null);
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const [avisoFoto, setAvisoFoto] = useState(null);

  const esDocente = user?.role === 'profesor';
  const [porCalificar, setPorCalificar] = useState([]);
  const [errorBandeja, setErrorBandeja] = useState('');
  const cargarBandeja = useCallback(async () => {
    if (!esDocente) return;
    try {
      setPorCalificar(await listarPorCalificar());
      setErrorBandeja('');
    } catch (err) {
      setErrorBandeja(err.message);
    }
  }, [esDocente]);
  useEffect(() => { cargarBandeja(); }, [cargarBandeja]);

  /* Un estudiante en proceso de ingreso puede tener sus documentos validados
     por Admisiones mientras la sesión sigue abierta. Se relee la ficha al
     entrar al panel para que el menú y la matrícula se habiliten de inmediato,
     sin obligarlo a cerrar sesión. */
  useEffect(() => {
    if (user?.role === 'estudiante') refrescarSesion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filtro de periodo de la tabla de materias (hook: va antes del return temprano).
  const [periodoMaterias, setPeriodoMaterias] = useState('todos');

  if (!user) {
    navigate('/login');
    return null;
  }

  const perfilDirty =
    perfilDraft.name !== (user.name || '') ||
    perfilDraft.email !== (user.email || '') ||
    perfilDraft.phone !== (user.phone || '') ||
    perfilDraft.address !== (user.address || '');

  const handleEditProfile = () => {
    setPerfilDraft(toDraft(user));
    setPerfilMsg(null);
    setEditando(true);
  };

  const handleSaveProfile = async () => {
    const name = perfilDraft.name.trim();
    const email = perfilDraft.email.trim();
    const phone = perfilDraft.phone.trim();
    const address = perfilDraft.address.trim();

    if (!name) {
      setPerfilMsg({ ok: false, text: 'El nombre no puede quedar vacío.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setPerfilMsg({ ok: false, text: 'El correo electrónico no tiene un formato válido.' });
      return;
    }
    if (!perfilDirty) {
      setPerfilMsg({ ok: false, text: 'No hay cambios pendientes por guardar.' });
      return;
    }
    // El perfil se guarda en el servidor: así se ve igual en todas las pantallas.
    try {
      await guardarPerfil({ nombre: name, email, telefono: phone, direccion: address });
    } catch (err) {
      setPerfilMsg({ ok: false, text: err.message || 'No se pudo guardar el perfil.' });
      return;
    }
    setPerfilDraft({ name, email, phone, address });
    setPerfilMsg({ ok: true, text: 'Perfil actualizado correctamente.' });
    setEditando(false);
  };

  /* Foto de perfil: se redimensiona en el navegador (cuadrado de 256 px, JPEG)
     para que pese poco; el servidor vuelve a validar tipo y tamaño. */
  const reducirFoto = (archivo) => new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onerror = () => rechazar(new Error('No se pudo leer la imagen'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => rechazar(new Error('El archivo no es una imagen válida'));
      img.onload = () => {
        const lado = 256;
        const corte = Math.min(img.width, img.height);
        const x = (img.width - corte) / 2;
        const y = (img.height - corte) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = lado;
        canvas.height = lado;
        canvas.getContext('2d').drawImage(img, x, y, corte, corte, 0, 0, lado, lado);
        resolver(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });

  const subirFotoPerfil = async (archivo) => {
    if (!archivo) return;
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) {
      setAvisoFoto({ ok: false, texto: 'La foto debe ser JPEG, PNG o WebP.' });
      return;
    }
    setGuardandoFoto(true);
    setAvisoFoto(null);
    try {
      const imagen = await reducirFoto(archivo);
      await cambiarFoto(imagen);
      setAvisoFoto({ ok: true, texto: 'Foto actualizada.' });
    } catch (err) {
      setAvisoFoto({ ok: false, texto: err.message || 'No se pudo subir la foto.' });
    } finally {
      setGuardandoFoto(false);
    }
  };

  const quitarFotoPerfil = async () => {
    setGuardandoFoto(true);
    setAvisoFoto(null);
    try {
      await quitarFoto();
      setAvisoFoto({ ok: true, texto: 'Foto eliminada.' });
    } catch (err) {
      setAvisoFoto({ ok: false, texto: err.message || 'No se pudo quitar la foto.' });
    } finally {
      setGuardandoFoto(false);
    }
  };

  const handleResetProfile = () => {
    setPerfilDraft(toDraft(user));
    setPerfilMsg(null);
    setEditando(false);
  };

  const handleNavigate = (view, tab = null) => {
    setCurrentView(view);
    if (view === 'perfil') {
      setEditando(false);
      setPerfilMsg(null);
    }
    if (tab) {
      setCurrentTab(tab);
    } else if (view === 'academico') {
      setCurrentTab(tabsAcademico[0]?.tab || 'certificados');
    } else if (view === 'lms') {
      setCurrentTab(tabsLms[0]?.tab || 'cursos');
    }
  };

  const handleMarkNotifRead = (id) => {
    setData((prev) => ({
      ...prev,
      notificaciones: prev.notificaciones.map((n) => (n.id === id ? { ...n, leida: true } : n)),
    }));
    marcarNotificacionLeida(id).catch(() => { }).finally(recargar);
  };

  const handleOpenNotif = (n) => {
    const d = n.destino;
    if (!d) return;
    if (d.filtroTareas) setTareasFiltro(d.filtroTareas);
    if (d.filtroPagos) setPagosFiltro(d.filtroPagos);
    if (d.cursoId) {
      navigate(`/curso/${d.cursoId}`);
      return;
    }
    // Notificaciones de un módulo administrativo apuntan a su propia ruta.
    if (d.ruta) {
      navigate(`${d.ruta}${d.tab ? `?tab=${d.tab}` : ''}`);
      return;
    }
    if (d.vista) handleNavigate(d.vista, d.tab || null);
  };

  const toggleFiltro = (actual, nuevo, setter) => setter(actual === nuevo ? 'todas' : nuevo);

  const handleEntregarTarea = async (actId) => {
    const act = data.actividades.find((a) => a.id === actId);
    if (!act) return;

    /* Se envía el archivo (si lo hay) y el comentario a la API. Antes este
       botón solo marcaba la tarea como entregada en pantalla: no guardaba nada
       y por eso "desaparecía" al recargar. */
    const entrega = {
      contenido: entregaComentario.trim() || null,
      archivo: entregaArchivo?.name || null,
      archivoB64: entregaArchivo?.b64 || null,
      archivoMime: entregaArchivo?.mime || null,
    };
    if (!entrega.contenido && !entrega.archivoB64) {
      setEntregaError('Adjunta un archivo o escribe un comentario para entregar.');
      return;
    }

    setEntregando(true);
    setEntregaError(null);
    try {
      await entregarActividad(act.cursoId, actId, entrega);
      setData((prev) => ({
        ...prev,
        actividades: prev.actividades.map((a) =>
          a.id === actId ? { ...a, estado_est: 'entregado' } : a
        ),
      }));
      setModalEntrega(null);
      setEntregaArchivo(null);
      setEntregaComentario('');
      alert('¡Tarea entregada exitosamente!');
    } catch (err) {
      setEntregaError(err.message);
    } finally {
      setEntregando(false);
      recargar();
    }
  };

  /* Lee el archivo elegido y lo deja en base64, que es como viaja a la API. */
  const elegirArchivoEntrega = (file) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setEntregaError('El archivo supera el máximo de 4 MB.');
      return;
    }
    const lector = new FileReader();
    lector.onload = () => {
      const b64 = String(lector.result).split(',')[1] || '';
      setEntregaArchivo({ name: file.name, mime: file.type || 'application/octet-stream', b64 });
      setEntregaError(null);
    };
    lector.readAsDataURL(file);
  };

  const handleSolicitarCertificado = (tipo) => {
    const nuevo = {
      id: Date.now(),
      tipo,
      fecha: null,
      estado: 'en_proceso',
      solicitado: new Date().toISOString().split('T')[0],
    };
    setData((prev) => ({
      ...prev,
      certificados: [nuevo, ...prev.certificados],
    }));
    solicitarCertificado(tipo).catch(() => { }).finally(recargar);
    setModalCert(null);
    alert(`Solicitud de ${tipo} enviada correctamente. Disponible en 2 a 5 días hábiles.`);
  };

  /* Descarga del certificado. El PDF lo genera el servidor con los datos
     guardados; aquí solo se pide el archivo y se le pasa al navegador. Antes
     esto era un `alert` que decía "Descargando..." sin bajar nada. */
  const handleDescargarCertificado = async (certificado) => {
    setDescargando(certificado.id);
    try {
      const nombre = await descargarCertificado(certificado.id);
      setAvisoDescargas({
        ok: true,
        texto: `Se descargó ${nombre}. Ábrelo para ver el certificado con sello de la universidad.`,
      });
    } catch (err) {
      setAvisoDescargas({
        ok: false,
        texto: `No se pudo descargar el certificado: ${err.message}`,
      });
    } finally {
      setDescargando(null);
    }
  };

  // Cálculos de Tareas
  const tareasPendientes = data.actividades.filter((a) => a.estado_est === 'pendiente');
  const tareasEntregadas = data.actividades.filter((a) => a.estado_est !== 'pendiente');
  const tareasVisibles =
    tareasFiltro === 'todas'
      ? data.actividades
      : data.actividades.filter((a) =>
        tareasFiltro === 'pendientes' ? a.estado_est === 'pendiente' : a.estado_est !== 'pendiente'
      );
  const tasaEntrega = data.actividades.length
    ? Math.round((tareasEntregadas.length / data.actividades.length) * 100)
    : 0;

  /* El docente no gestiona pagos ni tiene notas propias: su portada muestra
     sus cursos y actividades, no un promedio ni un volumetrico de pagos. */
  const totalEstudiantes = data.cursos.reduce((acc, c) => acc + (c.estudiantes || 0), 0);

  // Cálculos de Pagos
  const totalPagado = data.pagos
    .filter((p) => p.estado === 'pagado')
    .reduce((acc, p) => acc + p.valor, 0);
  const totalPendiente = data.pagos
    .filter((p) => p.estado === 'pendiente')
    .reduce((acc, p) => acc + p.valor, 0);
  const pagosVisibles =
    pagosFiltro === 'todos'
      ? data.pagos
      : data.pagos.filter((p) => (pagosFiltro === 'pagados' ? p.estado === 'pagado' : p.estado === 'pendiente'));

  // Periodos disponibles (ordenados del más reciente al más antiguo) y el
  // filtro de la tabla de materias. "todos" = todos los periodos.
  const periodosDisponibles = [...new Set((data.materias || []).map((m) => m.periodo))]
    .sort()
    .reverse();
  const materiasFiltradas = periodoMaterias === 'todos'
    ? (data.materias || [])
    : (data.materias || []).filter((m) => m.periodo === periodoMaterias);

  // Promedio ponderado por créditos sobre TODAS las materias cerradas (todos
  // los periodos). Usa la definitiva ya ponderada por cortes (30/30/40) del
  // servidor, así coincide con la nota que se ve en la tabla.
  // Una materia cuenta solo si tiene nota real: definitiva registrada y al
  // menos un corte mayor que cero. Las que tienen 0 en todos los cortes aún no
  // tienen calificaciones y no deben bajar el promedio como si fueran reprobadas.
  const tieneNotaReal = (m) => m.definitiva != null
    && [m.nota1, m.nota2, m.nota3].some((n) => n != null && n > 0);
  // El promedio sigue al filtro de periodo: con "todos" es el general, y con
  // un periodo es el de ese periodo. Mismo criterio de nota real en ambos.
  const cerradas = materiasFiltradas.filter((m) => tieneNotaReal(m) && m.creditos > 0);
  const totalCreditos = cerradas.reduce((acc, m) => acc + m.creditos, 0);
  const promedioActual = totalCreditos
    ? (cerradas.reduce((acc, m) => acc + m.definitiva * m.creditos, 0) / totalCreditos).toFixed(2)
    : '—';
  const creditosFiltrados = materiasFiltradas.reduce((acc, m) => acc + (m.creditos || 0), 0);
  const etiquetaPeriodo = periodoMaterias === 'todos' ? 'todos los periodos' : periodoMaterias;
  const materiasPeriodo = materiasFiltradas;
  const pagosPendientes = data.pagos.filter((p) => p.estado === 'pendiente').length;

  // Título dinámico del Topbar
  let topbarTitle = 'Panel Principal';
  let topbarSub = 'Bienvenido al sistema institucional';
  if (currentView === 'academico') {
    topbarTitle = 'Gestión Académica';
    topbarSub = esDocente ? 'Registro de notas y certificados' : 'Notas, certificados y pagos';
  } else if (currentView === 'lms') {
    topbarTitle = 'Campus Virtual';
    topbarSub = 'Cursos, tareas y recursos';
  } else if (currentView === 'perfil') {
    topbarTitle = 'Mi Perfil';
    topbarSub = 'Información y credenciales';
  }

  const moduleByRole = {
    admin: ['/admin', 'Panel de Administración'],
    asistente: ['/admin', 'Panel de Administración'],
    rectoria: ['/rectoria', 'Rectoría e Indicadores'],
    admisiones: ['/admisiones', 'Admisiones y Registro'],
    profesor: ['/docente', 'Mi Cátedra'],
    director: ['/director', 'Dirección de Programa'],
    talento_humano: ['/talento-humano', 'Talento Humano'],
    contabilidad: ['/contabilidad', 'Contabilidad'],
  };
  const [modulePath, moduleLabel] = moduleByRole[user.role] || [null, null];

  return (
    <div className="app-wrap admin-shell">
      {/* ── BARRA LATERAL ── */}
      <Sidebar
        currentView={currentView}
        currentTab={currentTab}
        compactModuleNav={!!modulePath}
        compactModuleLabel={moduleLabel}
        compactModulePath={modulePath}
        compactModuleView={null}
        collapseModuleNav={!!modulePath}
        hideStudentSections={false}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* ── CONTENIDO PRINCIPAL ── */}
      <div className="content-area">
        <Topbar
          title={topbarTitle}
          subtitle={topbarSub}
          onNavigate={handleNavigate}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          notifications={notificacionesDeRol(data.notificaciones, user.role, user?.estudiante?.estado)}
          onMarkNotifRead={handleMarkNotifRead}
          onOpenNotif={handleOpenNotif}
        />

        <div className={`main-content${['academico', 'lms'].includes(currentView) ? ' dashboard-tabs-shell' : ''}`}>
          {/* ========================================================= */}
          {/* VISTA 1: HOME (PANEL PRINCIPAL)                           */}
          {/* ========================================================= */}
          {currentView === 'home' && (
            <div className="fade-in">
              <div className="hero">
                <div>
                  <div className="hero-period"><Icon name="calendario" size={16} /> Viernes, 26 de Septiembre de 2026</div>
                  <div className="hero-title">Hola, {user.name.split(' ')[0]} <Icon name="estrella" size={18} /></div>
                  <div className="hero-sub">{roleLabels[user.role] || user.role} · {user.code || ''}</div>
                </div>
                <div className="hero-badge">
                  <div className="hero-badge-v">2026-1</div>
                  <div className="hero-badge-l">Período académico</div>
                </div>
              </div>

              {/* Los roles administrativos no tienen notas, cursos ni tareas:
                  su portada es la del panel del cargo, no la del estudiante. */}
              {tienePanelPropio(user.role) ? (
                <PanelInicio role={user.role} data={data} />
              ) : (
                <div>
                  {/* El docente no tiene notas ni volumetricos de pago: su
                      portada muestra lo suyo (cursos, actividades y
                      estudiantes). El alumno si ve promedio y pagos. */}
                  {esDocente ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => handleNavigate('lms', 'cursos')}
                        title="Ver mis cursos"
                      >
                        <div className="stat-ic" style={{ background: '#6d4ac4' }}><Icon name="libro" size={18} /></div>
                        <div>
                          <div className="stat-v">{data.cursos.length}</div>
                          <div className="stat-l">Mis cursos</div>
                          <div className="stat-go">Ver cursos →</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => handleNavigate('lms', 'tareas')}
                        title="Ver entregas por revisar"
                      >
                        <div className="stat-ic" style={{ background: '#efe9fb' }}><Icon name="cuaderno" size={18} /></div>
                        <div>
                          <div className="stat-v">{porCalificar.filter((e) => !e.calificada).length}</div>
                          <div className="stat-l">Por calificar</div>
                          <div className="stat-go">Revisar entregas →</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => handleNavigate('lms', 'cursos')}
                        title="Ver estudiantes"
                      >
                        <div className="stat-ic" style={{ background: '#d8f0e5' }}><Icon name="usuarios" size={18} /></div>
                        <div>
                          <div className="stat-v">{totalEstudiantes}</div>
                          <div className="stat-l">Estudiantes</div>
                          <div className="stat-go">Ver cursos →</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => navigate('/docente?tab=notas')}
                        title="Ir al registro de notas"
                      >
                        <div className="stat-ic" style={{ background: '#e3f1ff' }}><Icon name="cuaderno" size={18} /></div>
                        <div>
                          <div className="stat-v">{data.materias.length}</div>
                          <div className="stat-l">Asignaturas</div>
                          <div className="stat-go">Registrar notas →</div>
                        </div>
                      </button>
                    </div>
                  ) : enIngreso ? (
                    /* Estudiante en proceso de inscripción: sin materias ni pagos aún */
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
                      <div className="stat-card">
                        <div className="stat-ic" style={{ background: '#e3f1ff' }}><Icon name="archivo" size={18} /></div>
                        <div>
                          <div className="stat-v" style={{ fontSize: 14, color: '#0a5cae' }}>En revisión</div>
                          <div className="stat-l">Estado de tu solicitud</div>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-ic" style={{ background: '#d8f0e5' }}><Icon name="check" size={18} /></div>
                        <div>
                          <div className="stat-v" style={{ fontSize: 14, color: '#0a6e4b' }}>
                            {user?.estudiante?.documentos === 'completo' ? 'Completos' : 'Pendientes'}
                          </div>
                          <div className="stat-l">Documentos de admisión</div>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-ic" style={{ background: '#fbefd6' }}><Icon name="calendario" size={18} /></div>
                        <div>
                          <div className="stat-v" style={{ fontSize: 13, color: '#99610e' }}>2026-2</div>
                          <div className="stat-l">Período al que aspiras</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => handleNavigate('academico', 'notas')}
                        title="Ver mis notas"
                      >
                        <div className="stat-ic" style={{ background: '#e3f1ff' }}><Icon name="estrella" size={18} /></div>
                        <div>
                          <div className="stat-v">{promedioActual}</div>
                          <div className="stat-l">Promedio actual</div>
                          <div className="stat-go">Ver notas →</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => handleNavigate('academico', 'notas')}
                        title="Ver materias matriculadas"
                      >
                        <div className="stat-ic" style={{ background: '#d8f0e5' }}><Icon name="libro" size={18} /></div>
                        <div>
                          <div className="stat-v">{materiasPeriodo.length}</div>
                          <div className="stat-l">Materias activas</div>
                          <div className="stat-go">Ver materias →</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => { setTareasFiltro('pendientes'); handleNavigate('lms', 'tareas'); }}
                        title="Ver tareas pendientes"
                      >
                        <div className="stat-ic" style={{ background: '#efe9fb' }}><Icon name="check" size={18} /></div>
                        <div>
                          <div className="stat-v">{tareasPendientes.length}</div>
                          <div className="stat-l">Tareas pendientes</div>
                          <div className="stat-go">Ver tareas →</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="stat-card stat-card-btn"
                        onClick={() => { setPagosFiltro('pendientes'); handleNavigate('academico', 'pagos'); }}
                        title="Ver pagos pendientes"
                      >
                        <div className="stat-ic" style={{ background: '#fbefd6' }}><Icon name="tarjeta-credito" size={18} /></div>
                        <div>
                          <div className="stat-v">{pagosPendientes}</div>
                          <div className="stat-l">Pagos pendientes</div>
                          <div className="stat-go">Ver pagos →</div>
                        </div>
                      </button>
                    </div>
                  )}

                  {/* Accesos rápidos y eventos: solo para estudiantes activos y docentes */}
                  {!enIngreso && (<div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
                    <div className="card">
                      <div className="card-hd"><span className="card-ttl"> Accesos Rápidos</span></div>
                      <div className="card-bd">
                        <div className="qa-grid">
                          {/* Notas y Pagos son del alumno: el docente abre su
                          registro de notas, no un promedio que no gestiona. */}
                          {esDocente ? (
                            <button onClick={() => navigate('/docente?tab=notas')} className="qa-btn">
                              <div className="qa-ic" style={{ background: '#0a84ff' }}><Icon name="cuaderno" size={18} /></div>
                              <span className="qa-lbl">Registro Notas</span>
                            </button>
                          ) : (
                            <button onClick={() => handleNavigate('academico', 'notas')} className="qa-btn">
                              <div className="qa-ic" style={{ background: '#0a84ff' }}><Icon name="estrella" size={18} /></div>
                              <span className="qa-lbl">Mis Notas</span>
                            </button>
                          )}
                          {esDocente && (
                            <button onClick={() => handleNavigate('lms', 'tareas')} className="qa-btn">
                              <div className="qa-ic" style={{ background: '#0e8a5f' }}><Icon name="mensaje" size={18} /></div>
                              <span className="qa-lbl">Foros</span>
                            </button>
                          )}
                          {!esDocente && (
                            <button onClick={() => handleNavigate('academico', 'pagos')} className="qa-btn">
                              <div className="qa-ic" style={{ background: '#0e8a5f' }}><Icon name="tarjeta-credito" size={18} /></div>
                              <span className="qa-lbl">Pagos</span>
                            </button>
                          )}
                          <button onClick={() => handleNavigate('academico', 'certificados')} className="qa-btn">
                            <div className="qa-ic" style={{ background: '#c77e12' }}><Icon name="certificado" size={18} /></div>
                            <span className="qa-lbl">Certificados</span>
                          </button>
                          <button onClick={() => handleNavigate('lms', 'cursos')} className="qa-btn">
                            <div className="qa-ic" style={{ background: '#6d4ac4' }}><Icon name="libro" size={18} /></div>
                            <span className="qa-lbl">Mis Cursos</span>
                          </button>
                          <button onClick={() => handleNavigate('lms', 'tareas')} className="qa-btn">
                            <div className="qa-ic" style={{ background: '#c2560f' }}>{esDocente ? <><Icon name="cuaderno" size={18} /></> : <><Icon name="check" size={18} /></>}</div>
                            <span className="qa-lbl">{esDocente ? 'Por Calificar' : 'Tareas'}</span>
                          </button>
                          {!esDocente && (
                            <button onClick={() => navigate('/matricula')} className="qa-btn">
                              <div className="qa-ic" style={{ background: '#0a2fb0' }}><Icon name="cuaderno" size={18} /></div>
                              <span className="qa-lbl">Matrícula</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="card">
                      <div className="card-hd"><span className="card-ttl"><Icon name="calendario" size={16} /> Próximos eventos</span></div>
                      <div>
                        {data.eventos.map((ev, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid #f0eee9' }}>
                            <div style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 11,
                              fontWeight: 700,
                              flexShrink: 0,
                              background: ev.tipo === 'tarea' ? '#fbe9d8' : '#e3f1ff',
                              color: ev.tipo === 'tarea' ? '#9c4710' : '#06468c'
                            }}>
                              <span style={{ fontSize: 17, lineHeight: 1 }}>{ev.fecha}</span>
                              <span>ago</span>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ fontSize: 13, fontWeight: 600, color: '#211d17', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {ev.titulo}
                              </p>
                              <p style={{ fontSize: 11, color: '#9c988e', margin: '2px 0 0' }}>
                                {ev.tipo === 'tarea' ? 'Entrega' : 'Clase'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>)}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VISTA 2: GESTIÓN ACADÉMICA                                */}
          {/* ========================================================= */}
          {currentView === 'academico' && tabsAcademico.length > 0 && (
            <div className="fade-in">
              {/* Las pestañas se dibujan desde el menú del rol, no fijas. */}
              <div className="tabs-bar">
                {tabsAcademico.map((t) => (
                  <button
                    key={t.key}
                    className={`t-btn ${tabAcademico === t.tab ? 'active' : ''}`}
                    onClick={() => setCurrentTab(t.tab)}
                  >
                    <Ico name={t.icon} size={15} /> {t.label}
                  </button>
                ))}
              </div>

              {/* ── SUBPESTAÑA: CERTIFICADOS (EXACTO A IMAGEN 1) ── */}
              {tabAcademico === 'certificados' && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 24 }}>

                    {[
                      { ic: <Icon name="archivo" size={16} />, t: 'Certificado de Estudios', bg: '#e3f1ff' },
                      { ic: <Icon name="estrella" size={18} />, t: 'Constancia de Notas', bg: '#d8f0e5' },
                      { ic: <Icon name="check" size={18} />, t: 'Paz y Salvo Financiero', bg: '#fbefd6' },
                      { ic: 'cuaderno', t: 'Certificado de Matrícula', bg: '#efe9fb' },
                      { ic: 'graduacion', t: 'Constancia de Egresado', bg: '#dfe7ff' },
                      { ic: <Icon name="correo" size={18} />, t: 'Carta de Presentación', bg: '#fbe6ef' },
                    ].map((c, i) => (
                      <button
                        key={i}
                        onClick={() => setModalCert(c.t)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 14,
                          padding: '16px',
                          background: '#fff',
                          borderRadius: 12,
                          border: '2px solid #e5e2da',
                          cursor: 'pointer',
                          textAlign: 'left',
                          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
                          transition: 'all .18s',
                          fontFamily: 'inherit'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.borderColor = '#8ecbff';
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.1)';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.borderColor = '#e5e2da';
                          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,.06)';
                        }}
                      >
                        <div style={{
                          width: 46,
                          height: 46,
                          background: c.bg,
                          borderRadius: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 22,
                          flexShrink: 0
                        }}>
                          <Ico name={c.ic} size={18} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontWeight: 700, fontSize: 14, color: '#211d17', margin: 0 }}>{c.t}</p>
                          <p style={{ fontSize: 12, color: '#6f6b62', margin: '2px 0 0' }}>Click para solicitar</p>
                        </div>
                        <span style={{ color: '#cdc9bf', fontSize: 14 }}>›</span>
                      </button>
                    ))}
                  </div>

                  {/* Tabla Mis Solicitudes */}
                  <div className="card">
                    <div className="card-hd">
                      <span className="card-ttl"><Icon name="reloj" size={16} /> Mis Solicitudes</span>
                    </div>
                    <div className="reg-lista" style={{ marginTop: 10 }}>
                      {data.certificados.map((c) => (
                        <div key={c.id} className="reg-card">
                          <div className="reg-id">
                            <div className="reg-nombre">{c.tipo}</div>
                            <div className="reg-sub">Solicitado el {formatDate(c.solicitado)}</div>
                          </div>
                          <div className="reg-datos">
                            <div className="reg-dato">
                              <span className="reg-etq">Fecha Emisión</span>
                              <span>{formatDate(c.fecha)}</span>
                            </div>
                            <div className="reg-dato">
                              <span className="reg-etq">Estado</span>
                              <span className={`bs ${certificadoDescargable(c) ? 'bg-g' : 'bg-y'}`}>
                                {certificadoDescargable(c)
                                  ? (c.estado === 'entregado' ? <><Icon name="check" size={18} /> Entregado</> : <><Icon name="check" size={18} /> Disponible</>)
                                  : <><Icon name="reloj" size={14} /> En proceso</>}
                              </span>
                            </div>
                          </div>
                          <div className="reg-estado" />
                          <div className="reg-acciones">
                            {certificadoDescargable(c) ? (
                              <button
                                onClick={() => handleDescargarCertificado(c)}
                                disabled={descargando === c.id}
                                data-testid={`descargar-certificado-${c.id}`}
                                className="btn"
                                style={{ padding: '6px 10px', fontSize: 12 }}
                              >
                                {descargando === c.id ? <><Icon name="reloj" size={14} /> Generando...</> : <><Icon name="descargar" size={16} /> Descargar</>}
                              </button>
                            ) : (
                              <span style={{ fontSize: 12, color: '#9c988e' }}>En proceso...</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    {data.certificados.length === 0 && (
                      <div style={{ padding: '28px 20px', textAlign: 'center', color: '#9c988e', fontSize: 13 }}>
                        No tienes solicitudes de certificados.
                      </div>
                    )}
                    {avisoDescargas && (
                      <div
                        role="status"
                        data-testid="aviso-descarga-certificado"
                        style={{
                          margin: '12px 16px 0', padding: '10px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                          background: avisoDescargas.ok ? '#d8f0e5' : '#ffe0e5',
                          color: avisoDescargas.ok ? '#0a6e4b' : '#c1122c',
                        }}
                      >
                        {avisoDescargas.texto}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── SUBPESTAÑA: PAGOS (EXACTO A IMAGEN 2) ── */}
              {tabAcademico === 'pagos' && (
                <div>
                  {/* 3 Tarjetas KPI — clicables = filtro */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
                    <button
                      type="button"
                      className={`stat-card stat-card-btn ${pagosFiltro === 'pagados' ? 'is-active' : ''}`}
                      onClick={() => toggleFiltro(pagosFiltro, 'pagados', setPagosFiltro)}
                      aria-pressed={pagosFiltro === 'pagados'}
                    >
                      <div className="stat-ic" style={{ background: '#d8f0e5' }}><Icon name="check" size={18} /></div>
                      <div>
                        <div className="stat-v" style={{ fontSize: 20, color: '#0e8a5f' }}>{formatCurrency(totalPagado)}</div>
                        <div className="stat-l">Total pagado 2026</div>
                        <div className="stat-go">{pagosFiltro === 'pagados' ? <><Icon name="check" size={14} /> Filtrando</> : 'Ver solo pagados →'}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`stat-card stat-card-btn ${pagosFiltro === 'pendientes' ? 'is-active' : ''}`}
                      onClick={() => toggleFiltro(pagosFiltro, 'pendientes', setPagosFiltro)}
                      aria-pressed={pagosFiltro === 'pendientes'}
                    >
                      <div className="stat-ic" style={{ background: '#ffe0e5' }}><Icon name="reloj" size={16} /></div>
                      <div>
                        <div className="stat-v" style={{ fontSize: 20, color: '#d2233c' }}>{formatCurrency(totalPendiente)}</div>
                        <div className="stat-l">Pendiente</div>
                        <div className="stat-go">{pagosFiltro === 'pendientes' ? <><Icon name="check" size={14} /> Filtrando</> : 'Ver solo pendientes →'}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`stat-card stat-card-btn ${pagosFiltro === 'todos' ? 'is-active' : ''}`}
                      onClick={() => setPagosFiltro('todos')}
                      aria-pressed={pagosFiltro === 'todos'}
                    >
                      <div className="stat-ic" style={{ background: '#e3f1ff' }}><Icon name="recibo" size={18} /></div>
                      <div>
                        <div className="stat-v">{data.pagos.length}</div>
                        <div className="stat-l">Total recibos</div>
                        <div className="stat-go">{pagosFiltro === 'todos' ? <><Icon name="check" size={14} /> Mostrando todo</> : 'Ver todos →'}</div>
                      </div>
                    </button>
                  </div>

                  {/* Estado de Cuenta */}
                  <div className="card">
                    <div className="card-hd">
                      <span className="card-ttl"><Icon name="tarjeta-credito" size={18} /> Estado de Cuenta</span>
                      <span className="bs bg-s">
                        {pagosVisibles.length} de {data.pagos.length} recibos
                        {pagosFiltro !== 'todos' && ' · filtrado'}
                      </span>
                    </div>
                    <div className="overflow-x">
                      {pagosVisibles.length === 0 ? (
                        <div style={{ padding: '28px 20px', textAlign: 'center', color: '#9c988e', fontSize: 13 }}>
                          No hay recibos que coincidan con este filtro.
                        </div>
                      ) : (
                    <div className="reg-lista" style={{ marginTop: 10 }}>
                      {pagosVisibles.map((p) => (
                        <div key={p.id} className="reg-card">
                          <div className="reg-id">
                            <div className="reg-nombre">{p.concepto}</div>
                          </div>
                          <div className="reg-datos">
                            <div className="reg-dato">
                              <span className="reg-etq">Valor</span>
                              <span style={{ fontWeight: 700 }}>{formatCurrency(p.valor)}</span>
                            </div>
                            <div className="reg-dato">
                              <span className="reg-etq">Fecha Límite</span>
                              <span>{formatDate(p.fecha_limite)}</span>
                            </div>
                            <div className="reg-dato">
                              <span className="reg-etq">Fecha Pago</span>
                              <span>{formatDate(p.fecha_pago)}</span>
                            </div>
                            <div className="reg-dato">
                              <span className="reg-etq">Estado</span>
                              <span className={`bs ${p.estado === 'pagado' ? 'bg-g' : 'bg-r'}`}>
                                {p.estado === 'pagado' ? <><Icon name="check" size={18} /> Pagado</> : <><Icon name="x" size={14} /> Pendiente</>}
                              </span>
                            </div>
                          </div>
                          <div className="reg-estado" />
                          <div className="reg-acciones">
                            {p.estado === 'pagado' ? (
                              <button
                                onClick={() => alert(`Imprimiendo comprobante de ${p.concepto}...`)}
                                className="btn"
                                style={{ padding: '6px 10px', fontSize: 12 }}
                              >
                                <Icon name="recibo" size={14} /> Comprobante
                              </button>
                            ) : (
                              <button
                                onClick={() => setModalVolante(p)}
                                className="btn b-primary"
                                style={{ padding: '6px 10px', fontSize: 12 }}
                              >
                                <Icon name="archivo" size={14} /> Volante
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tabAcademico === 'horario' && (
                <div className="card" style={{ padding: 24 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 16, color: '#211d17' }}>
                    Horario Semanal — Periodo 2026-1
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
                    {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map((dia) => (
                      <div key={dia} style={{ background: '#f7f6f3', borderRadius: 12, padding: 14, border: '1px solid #e5e2da', minHeight: 220 }}>
                        <div style={{ fontWeight: 800, color: '#00116f', fontSize: 13, marginBottom: 10, borderBottom: '1px solid #cdc9bf', paddingBottom: 6 }}>
                          {dia}
                        </div>
                        <div style={{ background: '#eef7ff', borderLeft: '3px solid #0a5cae', padding: '8px 10px', borderRadius: 6, marginBottom: 8 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#04295f' }}>7:00am - 9:00am</div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#211d17' }}>Bases de Datos II</div>
                          <div style={{ fontSize: 10, color: '#6f6b62' }}>Lab B-205</div>
                        </div>
                        <div style={{ background: '#f4f0fb', borderLeft: '3px solid #8a5cf0', padding: '8px 10px', borderRadius: 6 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#4e2a94' }}>9:00am - 11:00am</div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#211d17' }}>Ingeniería de Software</div>
                          <div style={{ fontSize: 10, color: '#6f6b62' }}>Aula 304</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── SUBPESTAÑA: NOTAS ── */}
              {tabAcademico === 'notas' && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 16 }}>
                    <div className="stat-card">
                      <div className="stat-ic" style={{ background: '#e3f1ff', flexShrink: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="estrella" size={18} /></div>
                      <div style={{ minWidth: 0, overflow: 'hidden' }}>
                        <div className="stat-v">{promedioActual}</div>
                        <div className="stat-l" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Promedio · {etiquetaPeriodo}</div>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-ic" style={{ background: '#d8f0e5', flexShrink: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="libro" size={18} /></div>
                      <div style={{ minWidth: 0, overflow: 'hidden' }}>
                        <div className="stat-v">{materiasFiltradas.length}</div>
                        <div className="stat-l" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Materias · {etiquetaPeriodo}</div>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-ic" style={{ background: '#efe9fb', flexShrink: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="graduacion" size={18} /></div>
                      <div style={{ minWidth: 0, overflow: 'hidden' }}>
                        <div className="stat-v">{creditosFiltrados}</div>
                        <div className="stat-l" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Créditos · {etiquetaPeriodo}</div>
                      </div>
                    </div>
                  </div>

                  <div className="card tabla-card">
                    <div className="card-hd tabla-card-hd">
                      <span className="card-ttl"><Icon name="estrella" size={18} /> Materias {periodoMaterias === 'todos' ? '· Todos los periodos' : `· ${periodoMaterias}`}</span>
                      <div className="tabla-filtro-wrap">
                        <Select
                          label="Periodo"
                          value={periodoMaterias}
                          onChange={(v) => setPeriodoMaterias(v)}
                          groups={[{ options: [
                            { value: 'todos', label: 'Todos los periodos' },
                            ...periodosDisponibles.map((per) => ({ value: per, label: per })),
                          ] }]}
                        />
                      </div>
                    </div>
                    <TablaDatos
                      datos={materiasFiltradas}
                      getRowId={(m) => String(m.id)}
                      columnas={[
                        { id: 'codigo', header: 'Código', accessorKey: 'codigo', cell: (c) => <span className="tabla-codigo-txt">{c.getValue()}</span> },
                        { id: 'nombre', header: 'Materia', accessorKey: 'nombre', cell: (c) => (
                          <>
                            <strong>{c.getValue()}</strong>
                            <span className="tabla-sub">{c.row.original.profesor}</span>
                          </>
                        ) },
                        { id: 'creditos', header: 'Créd.', accessorKey: 'creditos', alinear: 'center', cell: (c) => c.getValue() },
                        { id: 'nota1', header: 'Nota 1 30%', accessorKey: 'nota1', alinear: 'center', cell: (c) => <span className="tabla-num">{c.getValue() ?? '—'}</span> },
                        { id: 'nota2', header: 'Nota 2 30%', accessorKey: 'nota2', alinear: 'center', cell: (c) => <span className="tabla-num">{c.getValue() ?? '—'}</span> },
                        { id: 'nota3', header: 'Nota 3 40%', accessorKey: 'nota3', alinear: 'center', cell: (c) => <span className="tabla-num">{c.getValue() ?? '—'}</span> },
                        { id: 'definitiva', header: 'Definitiva', accessorKey: 'definitiva', alinear: 'center', cell: (c) => {
                          const v = c.getValue();
                          if (v == null) return <span className="tabla-muted">—</span>;
                          const aprob = v >= 3;
                          return <span className={`tabla-def ${aprob ? 'tabla-def-ok' : 'tabla-def-fail'}`}>{v}</span>;
                        } },
                        { id: 'estado', header: 'Estado', accessorKey: 'estado', cell: (c) => {
                          const m = c.row.original;
                          const e = m.estado;
                          if (!tieneNotaReal(m)) return <span className="pill pill-gris">Sin notas</span>;
                          if (m.definitiva == null) return <span className="pill pill-azul">En curso</span>;
                          if (e === 'aprobado') return <span className="pill pill-verde">Aprobado</span>;
                          return <span className="pill pill-rojo">Reprobado</span>;
                        } },
                      ]}
                      vacio="Sin materias registradas en este periodo."
                    />
                  </div>
                </div>
              )}

              {/* ── SUBPESTAÑA: REGISTRO DE NOTAS (docente) ── */}
              {tabAcademico === 'registro' && esDocente && (
                <RegistroNotas
                  cursos={data.cursos}
                  cursoId={cursoRegistro ?? data.cursos[0]?.id ?? null}
                  onCambiarCurso={setCursoRegistro}
                />
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VISTA 3: CAMPUS VIRTUAL (LMS)                             */}
          {/* ========================================================= */}
          {currentView === 'lms' && tabsLms.length > 0 && (
            <div className="fade-in">
              <div className="tabs-bar">
                {tabsLms.map((t) => (
                  <button
                    key={t.key}
                    className={`t-btn ${tabLms === t.tab ? 'active' : ''}`}
                    onClick={() => setCurrentTab(t.tab)}
                  >
                    <Ico name={t.icon} size={15} /> {t.label}
                  </button>
                ))}
              </div>

              {/* ── SUBPESTAÑA: TAREAS ──
                  Para el estudiante son las actividades que tiene por
                  entregar. Para el docente es la bandeja de lo que recibio
                  y tiene que revisar: ver el documento y poner la nota. */}
              {tabLms === 'tareas' && esDocente && (
                <div data-testid="docente-por-calificar">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
                    <div className="stat-card">
                      <div className="stat-ic" style={{ background: '#fbe9d8' }}><Icon name="reloj" size={18} /></div>
                      <div>
                        <div className="stat-v" style={{ color: '#c2560f' }}>
                          {porCalificar.filter((e) => !e.calificada).length}
                        </div>
                        <div className="stat-l">Sin calificar</div>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-ic" style={{ background: '#d8f0e5' }}><Icon name="check" size={18} /></div>
                      <div>
                        <div className="stat-v" style={{ color: '#0e8a5f' }}>
                          {porCalificar.filter((e) => e.calificada).length}
                        </div>
                        <div className="stat-l">Calificadas</div>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-ic" style={{ background: '#e3f1ff' }}><Icon name="archivo" size={16} /></div>
                      <div>
                        <div className="stat-v" style={{ color: '#0a5cae' }}>
                          {porCalificar.filter((e) => e.archivo).length}
                        </div>
                        <div className="stat-l">Con documento</div>
                      </div>
                    </div>
                  </div>

                  {errorBandeja && (
                    <div className="card" style={{ padding: 16, marginBottom: 16, color: '#8f0d22', fontSize: 13 }}>
                      No se pudo cargar la bandeja: {errorBandeja}
                    </div>
                  )}

                  <div className="card">
                    <div className="card-hd">
                      <span className="card-ttl"><Icon name="cuaderno" size={18} /> Entregas por revisar</span>
                      <button type="button" className="btn b-outline b-sm" onClick={cargarBandeja}>
                        Actualizar
                      </button>
                    </div>
                    <div>
                      {porCalificar.length === 0 ? (
                        <div style={{ padding: '28px 20px', textAlign: 'center', color: '#9c988e', fontSize: 13 }}>
                          No hay entregas por revisar. Cuando un estudiante entregue algo, aparecerá aquí.
                        </div>
                      ) : (
                        porCalificar.map((e) => (
                          <div
                            key={e.entregaId}
                            style={{ padding: '14px 20px', borderBottom: '1px solid #f0eee9', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}
                          >
                            <div style={{ flex: 1, minWidth: 220 }}>
                              <p style={{ fontWeight: 700, color: '#211d17', fontSize: 14, margin: '0 0 2px' }}>
                                {e.estudiante}
                              </p>
                              <p style={{ fontSize: 12, color: '#6f6b62', margin: 0 }}>
                                {e.titulo} · Corte {e.corte} · {e.puntos} pts
                              </p>
                              <p style={{ fontSize: 11, color: '#9c988e', margin: '3px 0 0' }}>
                                {e.archivo ? <><Icon name="archivo" size={16} />{e.archivo}</> : e.tieneRespuestas ? <><Icon name="cuaderno" size={18} /> Respuestas del parcial</> : 'Sin documento'}
                                {e.entregadoEn ? ` · ${formatDate(e.entregadoEn)}` : ''}
                              </p>
                            </div>
                            <span className={`bs ${e.calificada ? 'bg-g' : 'bg-y'}`}>
                              {e.calificada ? `Nota ${e.nota}` : 'Sin calificar'}
                            </span>
                            <button
                              type="button"
                              className="btn b-primary b-sm"
                              onClick={() => navigate(`/curso/${e.cursoId}?tab=entrega&id=${e.actividadId}&est=${e.estudianteId}&volver=actividad`)}
                            >
                              {e.calificada ? 'Ver hoja' : 'Revisar y calificar'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tabLms === 'tareas' && !esDocente && (
                <div>
                  {/* 3 Tarjetas KPI — clicables = filtro */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
                    <button
                      type="button"
                      className={`stat-card stat-card-btn ${tareasFiltro === 'pendientes' ? 'is-active' : ''}`}
                      onClick={() => toggleFiltro(tareasFiltro, 'pendientes', setTareasFiltro)}
                      aria-pressed={tareasFiltro === 'pendientes'}
                    >
                      <div className="stat-ic" style={{ background: '#fbe9d8' }}><Icon name="reloj" size={18} /></div>
                      <div>
                        <div className="stat-v" style={{ color: '#c2560f' }}>{tareasPendientes.length}</div>
                        <div className="stat-l">Pendientes</div>
                        <div className="stat-go">{tareasFiltro === 'pendientes' ? <><Icon name="check" size={14} /> Filtrando</> : 'Ver solo pendientes →'}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`stat-card stat-card-btn ${tareasFiltro === 'entregadas' ? 'is-active' : ''}`}
                      onClick={() => toggleFiltro(tareasFiltro, 'entregadas', setTareasFiltro)}
                      aria-pressed={tareasFiltro === 'entregadas'}
                    >
                      <div className="stat-ic" style={{ background: '#d8f0e5' }}><Icon name="check" size={18} /></div>
                      <div>
                        <div className="stat-v" style={{ color: '#0e8a5f' }}>{tareasEntregadas.length}</div>
                        <div className="stat-l">Realizadas</div>
                        <div className="stat-go">{tareasFiltro === 'entregadas' ? <><Icon name="check" size={14} /> Filtrando</> : 'Ver solo realizadas →'}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`stat-card stat-card-btn ${tareasFiltro === 'todas' ? 'is-active' : ''}`}
                      onClick={() => setTareasFiltro('todas')}
                      aria-pressed={tareasFiltro === 'todas'}
                    >
                      <div className="stat-ic" style={{ background: '#e3f1ff' }}><Icon name="grafica-barras" size={18} /></div>
                      <div>
                        <div className="stat-v" style={{ color: '#0a5cae' }}>{tasaEntrega}%</div>
                        <div className="stat-l">Tasa de entrega</div>
                        <div className="stat-go">{tareasFiltro === 'todas' ? <><Icon name="check" size={14} /> Mostrando todo</> : 'Ver todas →'}</div>
                      </div>
                    </button>
                  </div>

                  {/* Actividades filtradas */}
                  <div className="card">
                    <div className="card-hd">
                      <span className="card-ttl"><Icon name="check" size={18} /> Actividades</span>
                      <span className="bs bg-s">
                        {tareasVisibles.length} de {data.actividades.length}
                        {tareasFiltro !== 'todas' && ' · filtrado'}
                      </span>
                    </div>
                    <div>
                      {tareasVisibles.length === 0 ? (
                        <div style={{ padding: '28px 20px', textAlign: 'center', color: '#9c988e', fontSize: 13 }}>
                          No hay actividades que coincidan con este filtro.
                        </div>
                      ) : (
                        tareasVisibles.map((a) => {
                          const cursoObj = data.cursos.find((c) => c.id === a.cursoId);
                          const tcol = {
                            taller: { bg: '#e3f1ff', color: '#06468c' },
                            quiz: { bg: '#fbefd6', color: '#99610e' },
                            proyecto: { bg: '#efe9fb', color: '#5a37ad' },
                            informe: { bg: '#d8f0e5', color: '#0a6e4b' },
                          }[a.tipo] || { bg: '#f0eee9', color: '#4e4a43' };

                          return (
                            <div key={a.id} style={{ padding: '16px 20px', borderBottom: '1px solid #f0eee9' }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                                <div style={{ flex: 1 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                                    <span style={{
                                      background: tcol.bg,
                                      color: tcol.color,
                                      padding: '2px 10px',
                                      borderRadius: 20,
                                      fontSize: 11,
                                      fontWeight: 600
                                    }}>
                                      {a.tipo}
                                    </span>
                                    <span style={{ fontSize: 12, color: '#9c988e' }}>{cursoObj?.nombre || ''}</span>
                                  </div>
                                  <p style={{ fontWeight: 700, color: '#211d17', fontSize: 14, margin: '0 0 2px' }}>{a.titulo}</p>
                                  <p style={{ fontSize: 13, color: '#6f6b62', margin: '0 0 6px' }}>{a.descripcion}</p>
                                  <p style={{ fontSize: 11, color: '#9c988e', margin: 0 }}>
                                    <Icon name="calendario" size={16} /> {formatDate(a.fechaEntrega)} · <Icon name="estrella" size={18} /> {a.puntos} pts · Corte {a.corte || '?'}
                                  </p>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
                                  <span className={`bs ${a.estado_est === 'calificado' ? 'bg-g' : (a.estado_est === 'entregado' ? 'bg-b' : 'bg-r')}`}>
                                    {a.estado_est === 'calificado' ? <><Icon name="check" size={14} />{a.nota}/{a.puntos}</> : (a.estado_est === 'entregado' ? 'Entregado' : 'Pendiente')}
                                  </span>
                                  {a.estado_est === 'pendiente' && (
                                    <button
                                      onClick={() => {
                                        /* Cada entrega arranca limpia: sin el archivo ni
                                           el comentario de la tarea anterior. */
                                        setEntregaArchivo(null);
                                        setEntregaComentario('');
                                        setEntregaError(null);
                                        setModalEntrega(a);
                                      }}
                                      className="btn b-primary b-sm"
                                    >
                                      <Icon name="subir" size={14} /> Entregar
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── SUBPESTAÑA: CURSOS ── */}
              {tabLms === 'cursos' && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <strong style={{ color: '#3a3630' }}>{data.cursos.length} cursos activos — 2026-1</strong>
                    {esDocente ? (
                      /* El docente no se matricula a si mismo: matricula a los
                         alumnos de SU curso, asi que el botón lo lleva a la
                         lista de inscritos del primer curso que tiene. */
                      <button
                        onClick={() => data.cursos[0] && navigate(`/curso/${data.cursos[0].id}?tab=estudiantes`)}
                        className="btn b-outline b-sm"
                        disabled={!data.cursos.length}
                      >
                        <Icon name="usuarios" size={18} /> Inscribir estudiantes
                      </button>
                    ) : (
                      <button onClick={() => navigate('/matricula')} className="btn b-outline b-sm">
                        <Icon name="cuaderno" size={18} /> Ir a Matrícula
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                    {data.cursos.map((c) => (
                      <div
                        key={c.id}
                        className="course-card"
                        onClick={() => navigate(`/curso/${c.id}`)}
                      >
                        <div className="course-img" style={{ background: c.color }}><Ico name={c.icon} size={22} /></div>
                        <div className="course-info">
                          <div className="course-title">{c.nombre}</div>
                          <div className="course-meta">marcador {c.codigo} · Grupo {c.grupo}</div>
                          <div className="course-meta"><Icon name="usuario" size={16} /> {c.profesor}</div>
                          <div className="course-meta" style={{ marginBottom: 10 }}><Icon name="usuarios" size={18} /> {c.estudiantes} estudiantes</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                            <span style={{ color: '#6f6b62' }}>Progreso</span>
                            <span style={{ fontWeight: 700 }}>{c.progreso}%</span>
                          </div>
                          <div className="prog-bar">
                            <div
                              className="prog-fill"
                              style={{
                                width: `${c.progreso}%`,
                                background: c.progreso === 100 ? '#17a06d' : (c.progreso > 60 ? '#0a84ff' : '#e0a52e')
                              }}
                            />
                          </div>
                          {/* Acceso directo a la matriculacion del propio curso:
                              abrir el curso y luego buscar la pestaña hace
                              demasiado trabajo para una acción frecuente. */}
                          {esDocente && (
                            <button
                              className="btn b-outline b-sm"
                              style={{ marginTop: 10, width: '100%' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/curso/${c.id}?tab=estudiantes`);
                              }}
                            >
                              <Icon name="usuarios" size={18} /> Gestionar inscritos
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── SUBPESTAÑA: RECURSOS ── */}
              {tabLms === 'recursos' && (
                <div className="card">
                  <div className="card-hd"><span className="card-ttl"><Icon name="carpeta" size={16} /> Material Institucional</span></div>
                  <div>
                    {[
                      { nom: 'Calendario Académico 2026', t: 'PDF', p: '1.4 MB' },
                      { nom: 'Reglamento Estudiantil Vigente', t: 'PDF', p: '2.8 MB' },
                      { nom: 'Guía de Estilos de Grado y Tesis', t: 'DOCX', p: '520 KB' },
                    ].map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: '1px solid #f0eee9' }}>
                        <div style={{ fontSize: 26 }}><Icon name="archivo" size={16} /></div>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: 13, fontWeight: 600, color: '#211d17', margin: 0 }}>{r.nom}</p>
                          <p style={{ fontSize: 11, color: '#9c988e', margin: '2px 0 0' }}>{r.t} · {r.p}</p>
                        </div>
                        <button onClick={() => alert(`Descargando ${r.nom}...`)} className="btn b-secondary b-sm">
                          Descargar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VISTA: DOCUMENTOS DE INGRESO                             */}
          {/* ========================================================= */}
          {currentView === 'ingreso' && <DocumentosIngreso />}

          {/* ========================================================= */}
          {/* VISTA 4: PERFIL                                           */}
          {/* ========================================================= */}
          {currentView === 'perfil' && (
            <div style={{ maxWidth: 720 }}>
              {/* ── Identidad ── */}
              <div className="card">
                <div className="card-hd">
                  <span className="card-ttl"><Icon name="usuario" size={16} /> Mi Perfil</span>
                  <span className={`bs ${user.role === 'estudiante' ? 'bg-b' : 'bg-p'}`}>
                    {roleLabels[user.role] || user.role}
                  </span>
                </div>
                <div className="card-bd">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
                    <Avatar nombre={user.name} foto={user.avatar} clase={user.avatarClass} tamano={72} radio={36} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h3 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>{user.name}</h3>
                      <p style={{ fontSize: 12, color: '#6f6b62', margin: '4px 0 0' }}>
                        Código institucional: <strong>{user.code}</strong>
                      </p>
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <label className="btn b-secondary" style={{ cursor: 'pointer', fontSize: 12, padding: '6px 12px' }}>
                          {user.avatar ? 'Cambiar foto' : 'Subir foto'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            style={{ display: 'none' }}
                            onChange={(e) => { subirFotoPerfil(e.target.files?.[0]); e.target.value = ''; }}
                          />
                        </label>
                        {user.avatar && (
                          <button type="button" className="btn b-secondary" style={{ fontSize: 12, padding: '6px 12px' }} onClick={quitarFotoPerfil} disabled={guardandoFoto}>
                            Quitar foto
                          </button>
                        )}
                      </div>
                      {avisoFoto && (
                        <p style={{ fontSize: 12, marginTop: 6, color: avisoFoto.ok ? '#0a6e4b' : '#c1122c' }}>{avisoFoto.texto}</p>
                      )}
                    </div>
                  </div>

                  {/* ── Datos académicos (solo lectura: los emite el sistema) ── */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, padding: 14, background: '#f7f6f3', border: '1px solid #e5e2da', borderRadius: 10 }}>
                    <div>
                      <span style={{ color: '#6f6b62', display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 3 }}>
                        {user.program ? 'Programa' : 'Dependencia'}
                      </span>
                      <strong style={{ fontSize: 13 }}>{user.program || user.department || 'Facultad General'}</strong>
                    </div>
                    {user.semester && (
                      <div>
                        <span style={{ color: '#6f6b62', display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 3 }}>
                          Semestre
                        </span>
                        <strong style={{ fontSize: 13 }}>{user.semester}</strong>
                      </div>
                    )}
                    <div>
                      <span style={{ color: '#6f6b62', display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 3 }}>
                        Sesión iniciada
                      </span>
                      <strong style={{ fontSize: 13 }}>{user.username || user.code || '—'}</strong>
                    </div>
                  </div>
                  <p style={{ fontSize: 11, color: '#9c988e', margin: '10px 0 0' }}>
                    <Icon name="info" size={14} /> Los datos académicos los administra la institución y no se pueden editar desde el portal.
                  </p>
                </div>
              </div>

              {/* ── Datos personales: lectura + modo edición ── */}
              <div className="card">
                <div className="card-hd">
                  <span className="card-ttl"> Datos Personales</span>
                  {!editando && (
                    <button type="button" className="btn b-outline b-sm" onClick={handleEditProfile}>
                      <Icon name="editar" size={16} /> Editar Información
                    </button>
                  )}
                </div>
                <div className="card-bd">
                  {!editando ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                      {[
                        ['Nombre completo', user.name],
                        ['Correo electrónico', user.email],
                        ['Teléfono', user.phone],
                        ['Dirección de residencia', user.address],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <span style={{ color: '#6f6b62', display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 4 }}>
                            {label}
                          </span>
                          <strong style={{ fontSize: 13.5, color: value ? '#211d17' : '#9c988e', fontWeight: value ? 600 : 400 }}>
                            {value || 'No registrado'}
                          </strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="f-group">
                        <label className="f-label" htmlFor="pf-name">Nombre completo</label>
                        <input
                          id="pf-name"
                          className="f-ctrl"
                          type="text"
                          value={perfilDraft.name}
                          onChange={(e) => { setPerfilDraft({ ...perfilDraft, name: e.target.value }); setPerfilMsg(null); }}
                          placeholder="Ej. Carlos Andrés Martínez"
                          autoFocus
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                        <div className="f-group">
                          <label className="f-label" htmlFor="pf-email">Correo electrónico</label>
                          <input
                            id="pf-email"
                            className="f-ctrl"
                            type="email"
                            value={perfilDraft.email}
                            onChange={(e) => { setPerfilDraft({ ...perfilDraft, email: e.target.value }); setPerfilMsg(null); }}
                            placeholder="usuario@uni.edu.co"
                          />
                        </div>
                        <div className="f-group">
                          <label className="f-label" htmlFor="pf-phone">Teléfono</label>
                          <input
                            id="pf-phone"
                            className="f-ctrl"
                            type="tel"
                            value={perfilDraft.phone}
                            onChange={(e) => { setPerfilDraft({ ...perfilDraft, phone: e.target.value }); setPerfilMsg(null); }}
                            placeholder="300 000 0000"
                          />
                        </div>
                      </div>

                      <div className="f-group">
                        <label className="f-label" htmlFor="pf-address">Dirección de residencia</label>
                        <input
                          id="pf-address"
                          className="f-ctrl"
                          type="text"
                          value={perfilDraft.address}
                          onChange={(e) => { setPerfilDraft({ ...perfilDraft, address: e.target.value }); setPerfilMsg(null); }}
                          placeholder="Cra. 00 #00-00, Ciudad"
                        />
                      </div>
                    </>
                  )}

                  {perfilMsg && (
                    <div
                      role="status"
                      style={{
                        background: perfilMsg.ok ? '#d8f0e5' : '#ffe0e5',
                        color: perfilMsg.ok ? '#0a6e4b' : '#c1122c',
                        border: `1px solid ${perfilMsg.ok ? '#a7e3c8' : '#f4b6bf'}`,
                        padding: '10px 14px',
                        borderRadius: 9,
                        fontSize: 13,
                        marginTop: 14,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span>{perfilMsg.ok ? <><Icon name="check" size={18} /></> : <><Icon name="alerta" size={14} /></>}</span>
                      <span>{perfilMsg.text}</span>
                    </div>
                  )}

                  {editando && (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                      <button type="button" className="btn b-primary" onClick={handleSaveProfile}>
                        <Icon name="guardar" size={16} /> Guardar Cambios
                      </button>
                      <button type="button" className="btn b-secondary" onClick={handleResetProfile}>
                        <Icon name="flecha-izquierda" size={16} /> Descartar Cambios
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Acciones ── */}
              <div className="card">
                <div className="card-hd">
                  <span className="card-ttl"><Icon name="config" size={16} /> Acciones</span>
                </div>
                <div className="card-bd" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {/* Solo se ofrecen los accesos que el rol realmente tiene:
                      los botones llevan a la vista `academico`, que para
                      estudiante y profesor existe, pero para los roles
                      administrativos no tiene pestañas y dejaría la pantalla
                      en blanco. */}
                  {tabsAcademico.some((t) => t.tab === 'certificados') && (
                    <button type="button" className="btn b-secondary" onClick={() => handleNavigate('academico', 'certificados')}>
                      <Icon name="certificado" size={18} /> Mis Certificados
                    </button>
                  )}
                  {tabsAcademico.some((t) => t.tab === 'pagos') && (
                    <button type="button" className="btn b-secondary" onClick={() => handleNavigate('academico', 'pagos')}>
                      <Icon name="tarjeta-credito" size={18} /> Estado de Cuenta
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn b-danger"
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                  >
                    <Icon name="salir" size={16} /> Cerrar Sesión
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL: SOLICITAR CERTIFICADO ── */}
      {modalCert && (
        <div className="modal-ov open">
          <div className="modal-box">
            <div className="modal-hd">
              <span className="modal-ttl"><Icon name="archivo" size={16} /> Solicitar: {modalCert}</span>
              <button className="modal-x" onClick={() => setModalCert(null)}><Icon name="x" size={14} /></button>
            </div>
            <div className="modal-bd">
              <div style={{ background: '#eef7ff', border: '1px solid #cfe8ff', borderRadius: 9, padding: 12, fontSize: 13, color: '#06468c', marginBottom: 16 }}>
                <Icon name="info" size={14} /> Disponible en <strong>2 a 5 días hábiles</strong> después de la solicitud.
              </div>
              <div className="f-group">
                <Select
                  label="Destino"
                  value={certDestino}
                  onChange={setCertDestino}
                  groups={[{
                    options: [
                      { value: 'Uso personal', label: 'Uso personal' },
                      { value: 'Entidad financiera', label: 'Entidad financiera' },
                      { value: 'Empresa / Empleador', label: 'Empresa / Empleador' },
                      { value: 'Otro', label: 'Otro' },
                    ]
                  }]}
                />
              </div>
              <div className="f-group">
                <label className="f-label">Número de copias</label>
                <input type="number" min="1" max="5" defaultValue="1" className="f-ctrl" />
              </div>
              <div className="f-group">
                <label className="f-label">Observaciones</label>
                <textarea className="f-ctrl" rows={2} placeholder="Indicaciones adicionales..."></textarea>
              </div>
            </div>
            <div className="modal-ft">
              <button className="btn b-secondary" onClick={() => setModalCert(null)}>Cancelar</button>
              <button className="btn b-primary" onClick={() => handleSolicitarCertificado(modalCert)}>
                <Icon name="subir" size={18} /> Enviar Solicitud
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: VOLANTE DE PAGO OFICIAL ── */}
      {modalVolante && (
        <div className="modal-ov open">
          <div className="modal-box">
            <div className="modal-hd">
              <span className="modal-ttl"><Icon name="archivo" size={16} /> Volante de Pago</span>
              <button className="modal-x" onClick={() => setModalVolante(null)}><Icon name="x" size={14} /></button>
            </div>
            <div className="modal-bd">
              <div style={{ border: '2px dashed #cdc9bf', borderRadius: 14, padding: 24, textAlign: 'center' }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}><Icon name="edificio" size={18} /></div>
                <h3 style={{ fontWeight: 800, fontSize: 17, margin: 0 }}>UniPlataforma — Universidad</h3>
                <p style={{ color: '#6f6b62', fontSize: 13, margin: '4px 0 16px' }}>NIT: 900.123.456-7</p>
                <div style={{ background: '#f7f6f3', borderRadius: 10, padding: 16, textAlign: 'left' }}>
                  {[
                    ['Estudiante', user.name],
                    ['Código', user.code],
                    ['Concepto', modalVolante.concepto],
                    ['Valor', formatCurrency(modalVolante.valor)],
                    ['Vence', '25 de julio de 2026'],
                    ['Referencia', `REF-2026-${user.code}`],
                  ].map(([k, v], idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #e5e2da', fontSize: 13 }}>
                      <span style={{ color: '#6f6b62' }}>{k}:</span>
                      <span style={{ fontWeight: 600 }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-ft">
              <button className="btn b-secondary" onClick={() => setModalVolante(null)}>Cerrar</button>
              <button className="btn b-primary" onClick={() => { alert('Imprimiendo comprobante en PDF...'); setModalVolante(null); }}>
                imprimir Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ENTREGAR TAREA ── */}
      {modalEntrega && (
        <div className="modal-ov open">
          <div className="modal-box">
            <div className="modal-hd">
              <span className="modal-ttl"><Icon name="subir" size={18} /> Entregar: {modalEntrega.titulo}</span>
              <button className="modal-x" onClick={() => setModalEntrega(null)}><Icon name="x" size={14} /></button>
            </div>
            <div className="modal-bd">
              <div style={{ background: '#eef7ff', border: '1px solid #cfe8ff', borderRadius: 9, padding: 12, marginBottom: 14, fontSize: 13 }}>
                <strong style={{ color: '#06468c' }}>{modalEntrega.titulo}</strong><br />
                <span style={{ color: '#0a84ff' }}>
                  Corte {modalEntrega.corte} · Fecha: {formatDate(modalEntrega.fechaEntrega)} · {modalEntrega.puntos} pts
                </span>
              </div>
              {/* Zona de carga real: el clic abre el explorador y también
                  acepta arrastrar y soltar. Antes era un simple adorno. */}
              <div
                className="upload-area"
                onClick={() => document.getElementById('entrega-file')?.click()}
                onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setArrastrando(false);
                  elegirArchivoEntrega(e.dataTransfer.files?.[0]);
                }}
                style={{
                  cursor: 'pointer',
                  borderColor: arrastrando ? '#0a84ff' : undefined,
                  background: arrastrando ? '#eef7ff' : undefined,
                }}
              >
                <div style={{ fontSize: 40, marginBottom: 8 }}><Icon name="subir" size={40} /></div>
                {entregaArchivo ? (
                  <>
                    <p style={{ fontWeight: 600, color: '#0a6e4b', margin: 0 }}>{entregaArchivo.name}</p>
                    <p style={{ fontSize: 12, color: '#9c988e', margin: '4px 0 0' }}>Clic para cambiarlo</p>
                  </>
                ) : (
                  <>
                    <p style={{ fontWeight: 600, color: '#4e4a43', margin: 0 }}>Arrastra tu archivo aquí o haz clic para elegirlo</p>
                    <p style={{ fontSize: 12, color: '#9c988e', margin: '4px 0 0' }}>PDF, DOCX, ZIP — máx. 4 MB</p>
                  </>
                )}
                <input
                  id="entrega-file"
                  type="file"
                  style={{ display: 'none' }}
                  onChange={(e) => { elegirArchivoEntrega(e.target.files?.[0]); e.target.value = ''; }}
                />
              </div>
              <div className="f-group" style={{ marginTop: 14 }}>
                <label className="f-label">Comentario (opcional)</label>
                <textarea
                  className="f-ctrl"
                  rows={2}
                  placeholder="Escribe un comentario..."
                  value={entregaComentario}
                  onChange={(e) => setEntregaComentario(e.target.value)}
                />
              </div>
              {entregaError && (
                <p style={{ color: '#c1122c', fontSize: 12.5, margin: '10px 0 0' }}>
                  <Icon name="alerta" size={14} /> {entregaError}
                </p>
              )}
            </div>
            <div className="modal-ft">
              <button className="btn b-secondary" onClick={() => setModalEntrega(null)}>Cancelar</button>
              <button className="btn b-success" disabled={entregando} onClick={() => handleEntregarTarea(modalEntrega.id)}>
                <Icon name="subir" size={18} /> {entregando ? 'Enviando...' : 'Enviar entrega'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
