import React, { useCallback, useEffect, useState } from 'react';
import Select from '../components/Select';
import ModuleLayout from '../components/ModuleLayout';
import '../assets/css/registros.css';
import {
  listarPlanesEstrategicos, eliminarPlanEstrategico,
  listarPlanesAccion, crearPlanAccion, actualizarPlanAccion, eliminarPlanAccion,
  listarProyectosPlaneacion, indicadoresPlaneacion,
} from '../api/client';
import { formatCurrency, formatDate } from '../data/mockData';
import { EstadoVacio } from '../components/Estado';

const TABS = [
  { key: 'plan-estrategico', label: 'Plan Estratégico', icon: 'objetivo' },
  { key: 'planes-accion', label: 'Planes de Acción', icon: 'lista-tareas' },
  { key: 'seguimiento', label: 'Seguimiento', icon: 'grafica-lineas' },
  { key: 'presupuesto', label: 'Presupuesto', icon: 'billete' },
  { key: 'indicadores', label: 'Indicadores', icon: 'grafica-barras' },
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

// Modal para crear/editar plan
const ModalPlan = ({ abierto, editando, plan, onGuardar, onCancelar, guardando }) => {
  const [form, setForm] = useState(plan || {
    titulo: '',
    descripcion: '',
    responsable: '',
    fechaInicio: '',
    fechaFin: '',
    presupuesto: '',
    estado: 'planificado',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) {
      alert('El título es requerido');
      return;
    }
    onGuardar(form);
    setForm({
      titulo: '',
      descripcion: '',
      responsable: '',
      fechaInicio: '',
      fechaFin: '',
      presupuesto: '',
      estado: 'planificado',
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
          {editando ? '✏️ Editar Plan de Acción' : '➕ Crear Nuevo Plan de Acción'}
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          <div>
            <label style={label}>Título *</label>
            <input
              style={input}
              type="text"
              placeholder="Nombre del plan"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </div>

          <div>
            <label style={label}>Descripción</label>
            <textarea
              style={{ ...input, minHeight: 80, fontFamily: 'inherit', resize: 'vertical' }}
              placeholder="Detalles y objetivos del plan"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={label}>Responsable</label>
              <input
                style={input}
                type="text"
                placeholder="Nombre de la persona responsable"
                value={form.responsable}
                onChange={(e) => setForm({ ...form, responsable: e.target.value })}
              />
            </div>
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
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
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
            <div>
              <label style={label}>Estado</label>
              <Select
                groups={[
                  {
                    options: [
                      { label: 'Planificado', value: 'planificado' },
                      { label: 'En Curso', value: 'en_curso' },
                      { label: 'Completado', value: 'completado' },
                      { label: 'Cancelado', value: 'cancelado' },
                    ]
                  }
                ]}
                value={form.estado}
                onChange={(val) => setForm({ ...form, estado: val || 'planificado' })}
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

export default function Planeacion() {
  const [planesEstrategicos, setPlanesEstrategicos] = useState([]);
  const [planesAccion, setPlanesAccion] = useState([]);
  const [proyectos, setProyectos] = useState([]);
  const [indicadores, setIndicadores] = useState(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [pe, pa, pro, ind] = await Promise.all([
        listarPlanesEstrategicos(), listarPlanesAccion(), listarProyectosPlaneacion(), indicadoresPlaneacion(),
      ]);
      setPlanesEstrategicos(pe);
      setPlanesAccion(pa);
      setProyectos(pro);
      setIndicadores(ind);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);

  const avisar = (msg, tono = 'ok') => {
    if (tono === 'error') { setError(msg); setExito(''); } else { setExito(msg); setError(''); }
    setTimeout(() => { setError(''); setExito(''); }, 5000);
  };

  const guardarPlanAccion = async (form) => {
    setGuardando(true);
    try {
      if (editando) {
        await actualizarPlanAccion(editando, form);
        avisar('Plan actualizado');
      } else {
        await crearPlanAccion(form);
        avisar('Plan creado');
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

  const abrirModal = (plan = null) => {
    if (plan) {
      setEditando(plan.id);
    }
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setEditando(null);
  };

  const eliminarPlan = async (id) => {
    if (!window.confirm('¿Eliminar este plan?')) return;
    try {
      await eliminarPlanAccion(id);
      await cargar();
      avisar('Plan eliminado');
    } catch (err) {
      avisar(err.message, 'error');
    }
  };

  const renderTabContent = (tabKey) => {
    if (tabKey === 'plan-estrategico') {
      return (
        <div className="fade-in">
          {planesEstrategicos.length === 0 ? (
            <EstadoVacio />
          ) : (
            <div style={card}>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>📊 Objetivos Institucionales</div>
              <div className="reg-lista">
                {planesEstrategicos.map((p) => (
                  <div key={p.id} className="reg-card">
                    <div className="reg-id">
                      <div className="reg-nombre">{p.objetivo}</div>
                      <div className="reg-sub">Periodo: {p.anio}</div>
                    </div>
                    <div className="reg-datos">
                      <div className="reg-dato">
                        <span className="reg-etq">Meta</span>
                        <span>{p.meta}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Resultado</span>
                        <span>{p.resultado}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Cumplimiento</span>
                        <Badge tone={p.meta ? (p.resultado / p.meta >= 0.8 ? 'green' : p.resultado / p.meta >= 0.6 ? 'amber' : 'red') : 'slate'}>
                          {p.meta ? Math.min(999, Math.round((p.resultado / p.meta) * 100)) : 0}%
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (tabKey === 'planes-accion') {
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
              ➕ Crear Nuevo Plan
            </button>
          </div>

          <ModalPlan
            abierto={modalAbierto}
            editando={editando}
            plan={editando ? planesAccion.find(p => p.id === editando) : null}
            onGuardar={guardarPlanAccion}
            onCancelar={cerrarModal}
            guardando={guardando}
          />

          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16, color: '#06468c' }}>📋 Planes Creados</div>
          {planesAccion.length === 0 ? (
            <EstadoVacio />
          ) : (
            <div className="reg-lista">
              {planesAccion.map((p) => (
                <div key={p.id} className="reg-card" style={{ borderLeft: `4px solid ${p.estado === 'en_curso' ? '#0066cc' : p.estado === 'completado' ? '#0a6e4b' : '#99610e'}` }}>
                  <div className="reg-id">
                    <div className="reg-nombre">{p.titulo}</div>
                    <div className="reg-sub">{p.descripcion}</div>
                  </div>
                  <div className="reg-datos">
                    <div className="reg-dato">
                      <span className="reg-etq">Responsable</span>
                      <span>{p.responsable || 'Sin asignar'}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Presupuesto</span>
                      <span style={{ fontWeight: 700 }}>{formatCurrency(Number(p.presupuesto) || 0)}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Duración</span>
                      <span>{formatDate(p.fechaInicio)} - {formatDate(p.fechaFin)}</span>
                    </div>
                    <div className="reg-dato">
                      <span className="reg-etq">Estado</span>
                      <Badge tone={p.estado === 'en_curso' ? 'blue' : p.estado === 'completado' ? 'green' : 'amber'}>
                        {p.estado.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => abrirModal(p)} style={{ ...btnSecondary, fontSize: 11, background: '#e3f1ff', color: '#06468c' }}>Editar</button>
                      <button onClick={() => eliminarPlan(p.id)} style={{ ...btnSecondary, fontSize: 11, background: '#ffe0e5', color: '#c1122c' }}>Eliminar</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (tabKey === 'seguimiento') {
      const enCurso = planesAccion.filter(p => p.estado === 'en_curso');
      return (
        <div className="fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 18 }}>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>En Curso</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{enCurso.length}</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Completados</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{planesAccion.filter(p => p.estado === 'completado').length}</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Presupuesto Total</div>
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{formatCurrency(planesAccion.reduce((a, p) => a + (Number(p.presupuesto) || 0), 0))}</div>
            </div>
          </div>
          <div style={card}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>Proyectos en Ejecución</div>
            {enCurso.length === 0 ? <EstadoVacio /> : (
              <div className="reg-lista">
                {enCurso.map((p) => (
                  <div key={p.id} className="reg-card">
                    <div className="reg-id">
                      <div className="reg-nombre">{p.titulo}</div>
                    </div>
                    <div className="reg-datos">
                      <div className="reg-dato">
                        <span className="reg-etq">Responsable</span>
                        <span>{p.responsable}</span>
                      </div>
                      <div className="reg-dato">
                        <span className="reg-etq">Finaliza</span>
                        <span>{formatDate(p.fechaFin)}</span>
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

    if (tabKey === 'presupuesto') {
      const total = planesAccion.reduce((a, p) => a + (Number(p.presupuesto) || 0), 0);
      return (
        <div className="fade-in">
          <div style={card}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>💰 Presupuesto Anual 2026</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 18 }}>
              <div style={{ background: '#f9f8f4', padding: 16, borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Total Presupuesto</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: '#0066cc' }}>{formatCurrency(total)}</div>
              </div>
              <div style={{ background: '#f9f8f4', padding: 16, borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Planes Registrados</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: '#0a6e4b' }}>{planesAccion.length}</div>
              </div>
            </div>
            <div style={{ borderTop: '1px solid #e5e2da', paddingTop: 12 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Desglose por Plan</div>
              <div className="reg-lista" style={{ marginTop: 12 }}>
                {planesAccion.map((p) => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f0eee9' }}>
                    <span>{p.titulo}</span>
                    <span style={{ fontWeight: 700, color: '#0066cc' }}>{formatCurrency(Number(p.presupuesto) || 0)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tabKey === 'indicadores') {
      return (
        <div className="fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Planes Activos</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{planesAccion.filter(p => p.estado === 'en_curso' || p.estado === 'planificado').length}</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Tasa Cumplimiento</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>
                {planesEstrategicos.length > 0
                  ? Math.round(planesEstrategicos.reduce((a, p) => a + (p.meta ? Math.min(1, p.resultado / p.meta) : 0), 0) / planesEstrategicos.length * 100)
                  : 0}%
              </div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 12, color: '#6f6b62', fontWeight: 600 }}>Inversión Anual</div>
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{formatCurrency(planesAccion.reduce((a, p) => a + (Number(p.presupuesto) || 0), 0))}</div>
            </div>
          </div>

          {indicadores && (
            <div style={{ ...card, marginTop: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>Indicadores institucionales</div>
              <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
                <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Estudiantes totales</span><div style={{ fontSize: 22, fontWeight: 800 }}>{indicadores.total}</div></div>
                <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Matriculados</span><div style={{ fontSize: 22, fontWeight: 800, color: '#0a6e4b' }}>{indicadores.matriculados}</div></div>
                <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Ocupación</span><div style={{ fontSize: 22, fontWeight: 800, color: '#06468c' }}>{indicadores.ocupacion}%</div></div>
                <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>Deserción</span><div style={{ fontSize: 22, fontWeight: 800, color: '#c1122c' }}>{indicadores.desercion}%</div></div>
                <div><span style={{ fontSize: 11, color: '#6f6b62', fontWeight: 600 }}>En inscripción</span><div style={{ fontSize: 22, fontWeight: 800 }}>{indicadores.enInscripcion}</div></div>
              </div>
              <table className="tabla-datos" style={{ marginTop: 16 }}>
                <thead><tr><th>Programa</th><th>Cupo</th><th>Matriculados</th><th>Ocupación</th></tr></thead>
                <tbody>
                  {indicadores.programas.map((p) => (
                    <tr key={p.id}><td>{p.nombre}</td><td>{p.cupo}</td><td>{p.matriculados}</td><td>{p.ocupacion}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    return <EstadoVacio />;
  };

  return (
    <ModuleLayout title="Planeación" subtitle="Gestión de planes estratégicos e iniciativas" tabs={TABS} rutaModulo="/planeacion">
      {({ tab }) => renderTabContent(tab)}
    </ModuleLayout>
  );
}
