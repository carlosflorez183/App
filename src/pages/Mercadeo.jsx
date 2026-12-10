import React, { useCallback, useEffect, useState } from 'react';
import Select from '../components/Select';
import ModuleLayout from '../components/ModuleLayout';
import '../assets/css/registros.css';
import Avatar from '../components/Avatar';
import {
  listarCampanas, crearCampana, actualizarCampana, eliminarCampana,
  listarEventosMercadeo, crearEventoMercadeo, eliminarEventoMercadeo,
  listarProspectos, registrarSeguimiento, captacionMercadeo,
} from '../api/client';
import { formatCurrency, formatDate } from '../data/mockData';
import { EstadoVacio } from '../components/Estado';

const TABS = [
  { key: 'campanas', label: 'Campañas', icon: 'megafono' },
  { key: 'leads', label: 'Leads/Interesados', icon: 'usuarios' },
  { key: 'eventos', label: 'calendario', icon: 'calendario' },
  { key: 'redes', label: 'Redes Sociales', icon: 'mensaje' },
  { key: 'reportes', label: 'Reportes', icon: 'grafica-barras' },
];







const card = { background: '#fff', border: '1px solid #e5e2da', borderRadius: 16, padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' };
const input = { padding: '10px 14px', borderRadius: 10, border: '1px solid #d9d5ca', fontSize: 13, background: '#fafafa', fontFamily: 'inherit', width: '100%' };
const label = { fontSize: 12, fontWeight: 600, color: '#5a5753', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 };
const btnPrimary = { padding: '10px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer', background: '#0066cc', color: '#fff', transition: 'all 0.2s' };
const btnSecondary = { padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: '1px solid #d9d5ca', cursor: 'pointer', background: '#fff', color: '#0066cc', transition: 'all 0.2s' };

const Badge = ({ children, tone = 'slate' }) => {
  const tones = {
    slate: ['#f0eee9', '#4e4a43'], green: ['#d8f0e5', '#0a6e4b'], amber: ['#fbefd6', '#99610e'],
    red: ['#ffe0e5', '#c1122c'], blue: ['#e3f1ff', '#06468c'],
  };
  const [bg, fg] = tones[tone] || tones.slate;
  return <span style={{ background: bg, color: fg, padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{children}</span>;
};

const Aviso = ({ children, tone = 'red' }) => {
  if (!children) return null;
  const estilo = tone === 'red'
    ? { background: '#ffe0e5', color: '#8f0d22', borderColor: '#f4c2ca' }
    : { background: '#d8f0e5', color: '#0a5c40', borderColor: '#b6e3cf' };
  return (
    <div style={{ ...estilo, border: '1px solid', borderRadius: 10, padding: '12px 16px', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
      {children}
    </div>
  );
};

// Modal para crear/editar campaña
const ModalCampana = ({ abierto, editando, campana, onGuardar, onCancelar, guardando }) => {
  const [form, setForm] = useState(campana || {
    nombre: '',
    canal: 'redes',
    programa: '',
    presupuesto: '',
    fechaInicio: '',
    fechaFin: '',
    estado: 'planificada',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      alert('El nombre de la campaña es requerido');
      return;
    }
    onGuardar(form);
    setForm({
      nombre: '',
      canal: 'redes',
      programa: '',
      presupuesto: '',
      fechaInicio: '',
      fechaFin: '',
      estado: 'planificada',
    });
  };

  if (!abierto) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: 20,
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 16,
        padding: 32,
        maxWidth: 600,
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 24, color: '#06468c' }}>
          {editando ? '✏️ Editar Campaña' : '➕ Crear Nueva Campaña'}
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          <div>
            <label style={label}>Nombre *</label>
            <input
              style={input}
              type="text"
              placeholder="Nombre de la campaña"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={label}>Canal</label>
              <Select
                groups={[
                  {
                    options: [
                      { label: 'Redes Sociales', value: 'redes' },
                      { label: 'Email', value: 'email' },
                      { label: 'Web', value: 'web' },
                      { label: 'Eventos', value: 'eventos' },
                    ]
                  }
                ]}
                value={form.canal}
                onChange={(val) => setForm({ ...form, canal: val || 'redes' })}
              />
            </div>
            <div>
              <label style={label}>Programa</label>
              <input
                style={input}
                type="text"
                placeholder="Nombre del programa"
                value={form.programa}
                onChange={(e) => setForm({ ...form, programa: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={label}>Presupuesto (COP)</label>
              <input
                style={input}
                type="number"
                placeholder="0"
                value={form.presupuesto}
                onChange={(e) => setForm({ ...form, presupuesto: e.target.value })}
              />
            </div>
            <div>
              <label style={label}>Estado</label>
              <Select
                groups={[
                  {
                    options: [
                      { label: 'Planificada', value: 'planificada' },
                      { label: 'Activa', value: 'activa' },
                      { label: 'Pausada', value: 'pausada' },
                      { label: 'Finalizada', value: 'finalizada' },
                    ]
                  }
                ]}
                value={form.estado}
                onChange={(val) => setForm({ ...form, estado: val || 'planificada' })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={label}>Fecha Inicio</label>
              <input
                style={input}
                type="date"
                value={form.fechaInicio}
                onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
              />
            </div>
            <div>
              <label style={label}>Fecha Fin</label>
              <input
                style={input}
                type="date"
                value={form.fechaFin}
                onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 20 }}>
            <button
              type="button"
              onClick={onCancelar}
              style={{ ...btnSecondary, background: '#f9f8f4', border: '1px solid #d9d5ca' }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              style={{ ...btnPrimary }}
            >
              {guardando ? 'Guardando...' : editando ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function Mercadeo() {
  const [campanas, setCampanas] = useState([]);
  const [leads, setLeads] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [captacion, setCaptacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [modalProspecto, setModalProspecto] = useState(null); // { id, nombre }
  const [contactos, setContactos] = useState([]);
  const [nuevoContacto, setNuevoContacto] = useState({ resultado: '', medio: 'llamada', nota: '' });

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [c, e, p, cap] = await Promise.all([
        listarCampanas(), listarEventosMercadeo(), listarProspectos(), captacionMercadeo(),
      ]);
      setCampanas(c);
      setEventos(e);
      setLeads(p);
      setCaptacion(cap);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const abrirSeguimiento = async (prospecto) => {
    setModalProspecto(prospecto);
    setNuevoContacto({ resultado: '', medio: 'llamada', nota: '' });
    try {
      const lista = await (await fetch(`/api/mercadeo/prospectos/${prospecto.id}/seguimientos`, { headers: { authorization: `Bearer ${localStorage.getItem('uni:token') || ''}` } })).json();
      setContactos(Array.isArray(lista) ? lista : []);
    } catch { setContactos([]); }
  };

  const guardarSeguimiento = async (form) => {
    setGuardando(true);
    try {
      await registrarSeguimiento(modalProspecto.id, form);
      setModalProspecto(null);
      await cargar();
      avisar('Contacto registrado');
    } catch (err) {
      avisar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };
  const [exito, setExito] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);

  const avisar = (msg, tono = 'ok') => {
    if (tono === 'error') { setError(msg); setExito(''); } else { setExito(msg); setError(''); }
    setTimeout(() => { setError(''); setExito(''); }, 5000);
  };

  const guardarCampana = async (form) => {
    setGuardando(true);
    try {
      if (editando) {
        await actualizarCampana(editando, form);
        avisar('Campaña actualizada');
      } else {
        await crearCampana(form);
        avisar('Campaña creada');
      }
      setModalAbierto(false);
      setEditando(null);
      await cargar();
    } catch (err) {
      avisar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarCampana = async (id) => {
    if (!window.confirm('¿Eliminar esta campaña?')) return;
    try {
      await eliminarCampana(id);
      await cargar();
      avisar('Campaña eliminada');
    } catch (err) {
      avisar(err.message, 'error');
    }
  };

  const eliminarEvento = async (id) => {
    if (!window.confirm('¿Eliminar este evento?')) return;
    try {
      await eliminarEventoMercadeo(id);
      await cargar();
      avisar('Evento eliminado');
    } catch (err) {
      avisar(err.message, 'error');
    }
  };

  const guardarEvento = async (form) => {
    setGuardando(true);
    try {
      await crearEventoMercadeo(form);
      await cargar();
      avisar('Evento creado');
    } catch (err) {
      avisar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  const abrirModal = (campana = null) => {
    if (campana) {
      setEditando(campana.id);
    }
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setEditando(null);
  };

  const renderTabContent = (tabKey) => {
    if (tabKey === 'campanas') {
      return (
        <div className="fade-in">
          {error && <Aviso tone="red">{error}</Aviso>}
          {exito && <Aviso tone="green">{exito}</Aviso>}
          
          <div style={{ marginBottom: 24 }}>
            <button
              onClick={() => abrirModal()}
              style={{
                ...btnPrimary,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                fontSize: 14,
              }}
            >
              ➕ Crear Nueva Campaña
            </button>
          </div>

          <ModalCampana
            abierto={modalAbierto}
            editando={editando}
            campana={editando ? campanas.find(c => c.id === editando) : null}
            onGuardar={guardarCampana}
            onCancelar={cerrarModal}
            guardando={guardando}
          />

          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16, color: '#06468c' }}>📢 Campañas</div>
          {campanas.length === 0 ? (
            <EstadoVacio />
          ) : (
            <div className="reg-lista">
              {campanas.map((c) => (
                <div key={c.id} className="reg-card" style={{ borderLeft: `4px solid ${c.estado === 'activa' ? '#0066cc' : c.estado === 'finalizada' ? '#0a6e4b' : '#99610e'}` }}>
                  <div className="reg-id">
                    <div className="reg-nombre">{c.nombre}</div>
                    <div className="reg-sub">{c.programa}</div>
                  </div>
                  <div className="reg-datos">
                    <div className="reg-dato">
                      <span className="reg-etq">Canal</span>
                      <span style={{ textTransform: 'capitalize' }}>{c.canal}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Presupuesto</span>
                      <span style={{ fontWeight: 700 }}>{formatCurrency(Number(c.presupuesto) || 0)}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Duración</span>
                      <span>{formatDate(c.fechaInicio)} - {formatDate(c.fechaFin)}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Alcance</span>
                      <span>{c.alcance?.toLocaleString()}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Estado</span>
                      <Badge tone={c.estado === 'activa' ? 'blue' : c.estado === 'finalizada' ? 'green' : 'amber'}>
                        {c.estado.toUpperCase()}
                      </Badge>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => abrirModal(c)} style={{ ...btnSecondary, fontSize: 11, background: '#e3f1ff', color: '#06468c' }}>Editar</button>
                      <button onClick={() => eliminarCampana(c.id)} style={{ ...btnSecondary, fontSize: 11, background: '#ffe0e5', color: '#c1122c' }}>Eliminar</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (tabKey === 'leads') {
      return (
        <div className="fade-in">
          <div style={card}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>👥 Leads y Contactos</div>
            {leads.length === 0 ? (
              <EstadoVacio mensaje="Sin prospectos por contactar." />
            ) : (
              <div className="reg-lista">
                {leads.map((l) => (
                  <div key={l.id} className="reg-card">
                    <Avatar nombre={l.nombre} foto={l.avatar} clase={l.avatarClass} tamano={44} radio={22} />
                    <div className="reg-id">
                      <div className="reg-nombre">{l.nombre}</div>
                      <div className="reg-sub">{l.programa || 'Sin programa'}</div>
                    </div>
                    <div className="reg-datos">
                      <div className="reg-dato">
                        <span className="reg-etq">Correo</span>
                        <span>{l.correo || '—'}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Teléfono</span>
                        <span>{l.telefono || '—'}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Documentos</span>
                        <Badge tone={l.documentos === 'completo' ? 'green' : 'amber'}>{l.documentos || '—'}</Badge>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Contactos</span>
                        <span>{l.contactos}</span>
                      </div>
                    </div>
                    <div className="reg-acciones">
                      <button
                        style={{ ...btnSecondary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        onClick={() => abrirSeguimiento(l)}
                      >
                        📞 {l.contactos ? 'Registrar contacto' : 'Llamar'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (tabKey === 'eventos') {
      return (
        <div className="fade-in">
          <div style={card}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>📅 Eventos y Jornadas</div>
            {eventos.length === 0 ? (
              <EstadoVacio />
            ) : (
              <div className="reg-lista">
                {eventos.map((e) => (
                  <div key={e.id} className="reg-card">
                    <div className="reg-id">
                      <div className="reg-nombre">{e.nombre}</div>
                      <div className="reg-sub">{e.lugar}</div>
                    </div>
                    <div className="reg-datos">
                      <div className="reg-dato">
                        <span className="reg-etq">Fecha</span>
                        <span>{formatDate(e.fecha)}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Tipo</span>
                        <Badge tone="blue">{e.tipo}</Badge>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Confirmados</span>
                        <span>{e.confirmados}/{e.capacidad}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Ocupación</span>
                        <span>{Math.round((e.confirmados / e.capacidad) * 100)}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (tabKey === 'redes') {
      return (
        <div className="fade-in">
          <div style={card}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>📱 Redes Sociales</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <div style={{ background: '#f9f8f4', padding: 16, borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Instagram</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>2.5K</div>
                <div style={{ fontSize: 11, color: '#99610e', marginTop: 4 }}>+150 esta semana</div>
              </div>
              <div style={{ background: '#f9f8f4', padding: 16, borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Facebook</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>1.8K</div>
                <div style={{ fontSize: 11, color: '#99610e', marginTop: 4 }}>+80 esta semana</div>
              </div>
              <div style={{ background: '#f9f8f4', padding: 16, borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>LinkedIn</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>980</div>
                <div style={{ fontSize: 11, color: '#99610e', marginTop: 4 }}>+45 esta semana</div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tabKey === 'reportes') {
      const totalPresupuesto = campanas.reduce((a, c) => a + (Number(c.presupuesto) || 0), 0);
      const totalConversiones = campanas.reduce((a, c) => a + (c.conversiones || 0), 0);
      return (
        <div className="fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 18 }}>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Campañas Activas</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{campanas.filter(c => c.estado === 'activa').length}</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Presupuesto Total</div>
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{formatCurrency(totalPresupuesto)}</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Conversiones</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{totalConversiones}</div>
            </div>
          </div>

          {captacion && (
            <>
              <div style={{ ...card, marginBottom: 16 }}>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>Captación de aspirantes</div>
                <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 14 }}>
                  <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Total inscritos</span><div style={{ fontSize: 22, fontWeight: 800 }}>{captacion.total}</div></div>
                  <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Admitidos</span><div style={{ fontSize: 22, fontWeight: 800, color: '#0a6e4b' }}>{captacion.admitidos}</div></div>
                  <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Conversión</span><div style={{ fontSize: 22, fontWeight: 800, color: '#06468c' }}>{captacion.conversion}%</div></div>
                </div>
                <table className="tabla-datos">
                  <thead><tr><th>Programa</th><th>Inscritos</th><th>Admitidos</th></tr></thead>
                  <tbody>
                    {captacion.porPrograma.map((p) => (
                      <tr key={p.programa}><td>{p.programa}</td><td>{p.total}</td><td>{p.admitidos}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={card}>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>Origen (canal)</div>
                <table className="tabla-datos">
                  <thead><tr><th>Canal</th><th>Inscritos</th><th>Admitidos</th></tr></thead>
                  <tbody>
                    {captacion.porCanal.map((c) => (
                      <tr key={c.canal}><td>{c.canal}</td><td>{c.total}</td><td>{c.admitidos}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      );
    }

    return <EstadoVacio />;
  };

  return (
    <>
    {modalProspecto && (
      <div role="presentation" onMouseDown={() => !guardando && setModalProspecto(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(24,20,14,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 1000 }}>
        <div role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', padding: 22 }}>
          <div style={{ fontSize: 16, fontWeight: 800 }}>Seguimiento de {modalProspecto.nombre}</div>
          <div style={{ fontSize: 12, color: '#9c988e', marginBottom: 14 }}>{modalProspecto.correo || 'sin correo'} · {modalProspecto.telefono || 'sin teléfono'}</div>

          {contactos.length > 0 && (
            <div style={{ marginBottom: 16, maxHeight: 180, overflowY: 'auto' }}>
              <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>Contactos anteriores</div>
              {contactos.map((c) => (
                <div key={c.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0eee9', fontSize: 12 }}>
                  <strong>{formatDate(c.fecha)}</strong> · {c.medio} · {c.resultado}
                  {c.nota && <div style={{ color: '#6f6b62' }}>{c.nota}</div>}
                </div>
              ))}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); guardarSeguimiento(nuevoContacto); }}>
            <div style={{ display: 'grid', gap: 12 }}>
              <label style={label}>Resultado del contacto
                <input style={input} value={nuevoContacto.resultado} onChange={(e) => setNuevoContacto({ ...nuevoContacto, resultado: e.target.value })} placeholder="Ej: contestó, pidió información, no contestó…" />
              </label>
              <label style={label}>Medio
                <select style={input} value={nuevoContacto.medio} onChange={(e) => setNuevoContacto({ ...nuevoContacto, medio: e.target.value })}>
                  <option value="llamada">Llamada</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="correo">Correo</option>
                  <option value="otro">Otro</option>
                </select>
              </label>
              <label style={label}>Nota
                <textarea rows={2} style={input} value={nuevoContacto.nota} onChange={(e) => setNuevoContacto({ ...nuevoContacto, nota: e.target.value })} />
              </label>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="button" style={btnSecondary} onClick={() => setModalProspecto(null)} disabled={guardando}>Cancelar</button>
              <button type="submit" style={btnPrimary} disabled={guardando || !nuevoContacto.resultado.trim()}>{guardando ? 'Guardando…' : 'Registrar contacto'}</button>
            </div>
          </form>
        </div>
      </div>
    )}
    <ModuleLayout title="Mercadeo" subtitle="Gestión de campañas, prospectos y captación" tabs={TABS} rutaModulo="/mercadeo">
      {({ tab }) => renderTabContent(tab)}
    </ModuleLayout>
    </>
  );
}
