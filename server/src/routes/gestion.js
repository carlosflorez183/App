/* =============================================
   Planeación y Mercadeo: rutas del módulo de gestión
   institucional. Cada área solo accede a sus rutas
   (planeacion / mercadeo) y el administrador a ambas.
   ============================================= */
import { prisma } from '../config.js';

const fechaOpt = (v) => (v ? new Date(v) : null);
const numero = (v, def = 0) => (Number.isFinite(Number(v)) ? Number(v) : def);
const texto = (v) => String(v ?? '').trim();

export default async function rutasGestion(app) {
  const planeacion = { preHandler: [app.autenticar, app.requiereRoles('planeacion', 'admin')] };
  const mercadeo = { preHandler: [app.autenticar, app.requiereRoles('mercadeo', 'admin')] };

  /* ── PLANEACIÓN ─────────────────────────────────────────────── */

  app.get('/planeacion/indicadores', planeacion, async () => {
    const [porEstado, programas, aspirantes] = await Promise.all([
      prisma.estudiante.groupBy({ by: ['estado'], _count: { _all: true } }),
      prisma.programa.findMany({ select: { id: true, nombre: true, cupo: true, matriculados: true }, orderBy: { nombre: 'asc' } }),
      prisma.aspirante.groupBy({ by: ['estado'], _count: { _all: true } }),
    ]);
    const conteo = (estado) => porEstado.find((e) => e.estado === estado)?._count._all ?? 0;
    const total = porEstado.reduce((a, e) => a + e._count._all, 0);
    const matriculados = programas.reduce((a, p) => a + (p.matriculados || 0), 0);
    const cupos = programas.reduce((a, p) => a + (p.cupo || 0), 0);
    const retirados = conteo('retirado');
    return {
      total,
      matriculados,
      enInscripcion: conteo('en_inscripcion'),
      retirados,
      ocupacion: cupos ? Math.round((matriculados / cupos) * 100) : 0,
      desercion: total ? Math.round((retirados / total) * 100) : 0,
      aspirantes: aspirantes.map((a) => ({ estado: a.estado, total: a._count._all })),
      programas: programas.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        cupo: p.cupo,
        matriculados: p.matriculados,
        ocupacion: p.cupo ? Math.round(((p.matriculados || 0) / p.cupo) * 100) : 0,
      })),
    };
  });

  app.get('/planeacion/planes-estrategicos', planeacion, async () =>
    prisma.planEstrategico.findMany({ orderBy: [{ anio: 'desc' }, { id: 'asc' }] }));

  app.post('/planeacion/planes-estrategicos', planeacion, async (req, reply) => {
    const { objetivo, meta, resultado, unidad, anio } = req.body || {};
    if (!texto(objetivo)) return reply.code(400).send({ error: 'El objetivo es obligatorio' });
    return reply.code(201).send(await prisma.planEstrategico.create({
      data: {
        objetivo: texto(objetivo),
        meta: numero(meta),
        resultado: numero(resultado),
        unidad: texto(unidad) || '%',
        anio: numero(anio, new Date().getFullYear()),
      },
    }));
  });

  app.patch('/planeacion/planes-estrategicos/:id', planeacion, async (req) => {
    const { objetivo, meta, resultado, unidad, anio } = req.body || {};
    const data = {};
    if (objetivo !== undefined) data.objetivo = texto(objetivo);
    if (meta !== undefined) data.meta = numero(meta);
    if (resultado !== undefined) data.resultado = numero(resultado);
    if (unidad !== undefined) data.unidad = texto(unidad) || '%';
    if (anio !== undefined) data.anio = numero(anio);
    return prisma.planEstrategico.update({ where: { id: Number(req.params.id) }, data });
  });

  app.delete('/planeacion/planes-estrategicos/:id', planeacion, async (req) => {
    await prisma.planEstrategico.delete({ where: { id: Number(req.params.id) } });
    return { ok: true };
  });

  app.get('/planeacion/planes-accion', planeacion, async () =>
    prisma.planAccion.findMany({ orderBy: { id: 'asc' } }));

  app.post('/planeacion/planes-accion', planeacion, async (req, reply) => {
    const b = req.body || {};
    if (!texto(b.titulo)) return reply.code(400).send({ error: 'El título es obligatorio' });
    return reply.code(201).send(await prisma.planAccion.create({
      data: {
        titulo: texto(b.titulo),
        descripcion: texto(b.descripcion) || null,
        responsable: texto(b.responsable) || 'Sin asignar',
        fechaInicio: fechaOpt(b.fechaInicio),
        fechaFin: fechaOpt(b.fechaFin),
        presupuesto: numero(b.presupuesto),
        estado: texto(b.estado) || 'planificado',
      },
    }));
  });

  app.patch('/planeacion/planes-accion/:id', planeacion, async (req) => {
    const b = req.body || {};
    const data = {};
    for (const k of ['titulo', 'descripcion', 'responsable', 'estado']) if (b[k] !== undefined) data[k] = texto(b[k]) || null;
    if (b.presupuesto !== undefined) data.presupuesto = numero(b.presupuesto);
    if (b.fechaInicio !== undefined) data.fechaInicio = fechaOpt(b.fechaInicio);
    if (b.fechaFin !== undefined) data.fechaFin = fechaOpt(b.fechaFin);
    return prisma.planAccion.update({ where: { id: Number(req.params.id) }, data });
  });

  app.delete('/planeacion/planes-accion/:id', planeacion, async (req) => {
    await prisma.planAccion.delete({ where: { id: Number(req.params.id) } });
    return { ok: true };
  });

  app.get('/planeacion/proyectos', planeacion, async () =>
    prisma.proyecto.findMany({ orderBy: { id: 'asc' } }));

  app.post('/planeacion/proyectos', planeacion, async (req, reply) => {
    const b = req.body || {};
    if (!texto(b.nombre)) return reply.code(400).send({ error: 'El nombre es obligatorio' });
    return reply.code(201).send(await prisma.proyecto.create({
      data: {
        nombre: texto(b.nombre),
        area: texto(b.area) || 'General',
        responsable: texto(b.responsable) || 'Sin asignar',
        presupuesto: numero(b.presupuesto),
        ejecutado: numero(b.ejecutado),
        avance: Math.min(100, Math.max(0, numero(b.avance))),
        estado: texto(b.estado) || 'planificado',
        inicio: fechaOpt(b.inicio),
        fin: fechaOpt(b.fin),
      },
    }));
  });

  /* ── MERCADEO ───────────────────────────────────────────────── */

  app.get('/mercadeo/campanas', mercadeo, async () =>
    prisma.campana.findMany({ orderBy: { id: 'asc' } }));

  app.post('/mercadeo/campanas', mercadeo, async (req, reply) => {
    const b = req.body || {};
    if (!texto(b.nombre)) return reply.code(400).send({ error: 'El nombre es obligatorio' });
    return reply.code(201).send(await prisma.campana.create({
      data: {
        nombre: texto(b.nombre),
        canal: texto(b.canal) || 'otro',
        programaId: b.programaId ? Number(b.programaId) : null,
        presupuesto: numero(b.presupuesto),
        fechaInicio: fechaOpt(b.fechaInicio),
        fechaFin: fechaOpt(b.fechaFin),
        estado: texto(b.estado) || 'planificada',
        alcance: numero(b.alcance),
        conversiones: numero(b.conversiones),
      },
    }));
  });

  app.patch('/mercadeo/campanas/:id', mercadeo, async (req) => {
    const b = req.body || {};
    const data = {};
    for (const k of ['nombre', 'canal', 'estado']) if (b[k] !== undefined) data[k] = texto(b[k]) || null;
    for (const k of ['presupuesto', 'alcance', 'conversiones']) if (b[k] !== undefined) data[k] = numero(b[k]);
    if (b.fechaInicio !== undefined) data.fechaInicio = fechaOpt(b.fechaInicio);
    if (b.fechaFin !== undefined) data.fechaFin = fechaOpt(b.fechaFin);
    return prisma.campana.update({ where: { id: Number(req.params.id) }, data });
  });

  app.delete('/mercadeo/campanas/:id', mercadeo, async (req) => {
    await prisma.campana.delete({ where: { id: Number(req.params.id) } });
    return { ok: true };
  });

  app.get('/mercadeo/eventos', mercadeo, async () =>
    prisma.eventoMercadeo.findMany({ orderBy: { fecha: 'asc' } }));

  app.post('/mercadeo/eventos', mercadeo, async (req, reply) => {
    const b = req.body || {};
    if (!texto(b.nombre)) return reply.code(400).send({ error: 'El nombre es obligatorio' });
    if (!fechaOpt(b.fecha)) return reply.code(400).send({ error: 'La fecha es obligatoria' });
    return reply.code(201).send(await prisma.eventoMercadeo.create({
      data: {
        nombre: texto(b.nombre),
        tipo: texto(b.tipo) || 'charla',
        fecha: fechaOpt(b.fecha),
        lugar: texto(b.lugar) || null,
        capacidad: numero(b.capacidad),
        confirmados: numero(b.confirmados),
      },
    }));
  });

  app.delete('/mercadeo/eventos/:id', mercadeo, async (req) => {
    await prisma.eventoMercadeo.delete({ where: { id: Number(req.params.id) } });
    return { ok: true };
  });

  /* Prospectos: inscritos que aún no están matriculados. Sus datos de contacto
     salen del registro que hacen al crear la cuenta. */
  app.get('/mercadeo/prospectos', mercadeo, async () => {
    const estudiantes = await prisma.estudiante.findMany({
      where: { estado: 'en_inscripcion' },
      orderBy: { fechaIngreso: 'desc' },
      include: {
        programa: { select: { nombre: true } },
        usuario: { select: { avatar: true, avatarClass: true, email: true, telefono: true } },
        seguimientos: { orderBy: { fecha: 'desc' }, take: 1 },
        _count: { select: { seguimientos: true } },
      },
    });
    return estudiantes.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      documento: e.documento,
      correo: e.usuario?.email || e.correo || null,
      telefono: e.usuario?.telefono || e.telefono || null,
      programa: e.programa?.nombre || null,
      fechaIngreso: e.fechaIngreso,
      documentos: e.documentos,
      avatar: e.usuario?.avatar || null,
      avatarClass: e.usuario?.avatarClass || null,
      contactos: e._count.seguimientos,
      ultimoContacto: e.seguimientos[0] || null,
    }));
  });

  app.get('/mercadeo/prospectos/:id/seguimientos', mercadeo, async (req) =>
    prisma.seguimientoProspecto.findMany({
      where: { estudianteId: String(req.params.id) },
      orderBy: { fecha: 'desc' },
    }));

  app.post('/mercadeo/prospectos/:id/seguimientos', mercadeo, async (req, reply) => {
    const b = req.body || {};
    const id = String(req.params.id);
    const existe = await prisma.estudiante.findUnique({ where: { id }, select: { id: true } });
    if (!existe) return reply.code(404).send({ error: 'Prospecto no encontrado' });
    if (!texto(b.resultado)) return reply.code(400).send({ error: 'Registre el resultado del contacto' });
    return reply.code(201).send(await prisma.seguimientoProspecto.create({
      data: {
        estudianteId: id,
        medio: texto(b.medio) || 'llamada',
        resultado: texto(b.resultado),
        nota: texto(b.nota) || null,
        usuarioId: req.usuario.id,
      },
    }));
  });

  /* Captacion: aspirantes por programa, estado y canal de origen. */
  app.get('/mercadeo/captacion', mercadeo, async () => {
    const aspirantes = await prisma.aspirante.findMany({
      select: { estado: true, canal: true, programa: { select: { nombre: true } } },
    });
    const porPrograma = {};
    const porCanal = {};
    for (const a of aspirantes) {
      const prog = a.programa?.nombre || 'Sin programa';
      const canal = a.canal || 'Sin registrar';
      porPrograma[prog] ??= { programa: prog, total: 0, admitidos: 0 };
      porPrograma[prog].total += 1;
      if (a.estado === 'admitido') porPrograma[prog].admitidos += 1;
      porCanal[canal] ??= { canal, total: 0, admitidos: 0 };
      porCanal[canal].total += 1;
      if (a.estado === 'admitido') porCanal[canal].admitidos += 1;
    }
    const total = aspirantes.length;
    const admitidos = aspirantes.filter((a) => a.estado === 'admitido').length;
    return {
      total,
      admitidos,
      conversion: total ? Math.round((admitidos / total) * 100) : 0,
      porPrograma: Object.values(porPrograma).sort((x, y) => y.total - x.total),
      porCanal: Object.values(porCanal).sort((x, y) => y.total - x.total),
    };
  });
};
