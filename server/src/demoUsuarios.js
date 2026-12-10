export const CLAVES_ROL = {
  estudiante: 'estudiante',
  profesor: 'profesor',
  admin: 'admin',
  admisiones: 'admisiones',
  rectoria: 'rectoria',
  talento_humano: 'talento_humano',
  contabilidad: 'contabilidad',
  director: 'director',
  planeacion: 'planeacion',
  mercadeo: 'mercadeo',
};

/* Metadatos de las cuentas de demostración. A propósito NO llevan contraseña:
   las credenciales solo viven en la base de datos. El seed crea estas cuentas
   tomando la clave de una variable de entorno (ver `DEMO_PASSWORD`). */
export const USUARIOS_DEMO = [
  {
    usuario: 'EST001', role: 'estudiante',
    nombre: 'Carlos Andrés Martínez', codigo: '20231001',
    documento: '1.023.445.671', programaId: 1, semester: '6',
    email: 'c.martinez@uni.edu.co', telefono: '310 456 7890',
    direccion: 'Cra. 12 #45-67, Bogotá', avatar: 'CA', avatarClass: 'av-blue',
  },
  {
    usuario: 'PROF001', role: 'profesor',
    nombre: 'Dra. Laura Sánchez', codigo: 'DOC-0045',
    email: 'l.sanchez@uni.edu.co', telefono: '311 222 3344',
    direccion: 'Cra. 7 #89-10, Bogotá', avatar: 'LS', avatarClass: 'av-purple',
  },
  {
    usuario: 'ADMI', role: 'admisiones',
    nombre: 'Ana Camila Restrepo', codigo: 'ADM-004',
    email: 'a.restrepo@uni.edu.co', telefono: '317 222 9911',
    direccion: 'Cra. 11 #22-33, Bogotá', avatar: 'AR', avatarClass: 'av-purple',
  },
  {
    usuario: 'ADMIN', role: 'admin',
    nombre: 'Administrador General', codigo: 'ADM-001',
    email: 'admin@uni.edu.co', telefono: '318 555 1122',
    direccion: 'Cra. 1 #2-3, Bogotá', avatar: 'AG', avatarClass: 'av-green',
  },
  {
    usuario: 'RECTOR', role: 'rectoria',
    nombre: 'Rector Juan Pablo Gómez', codigo: 'REC-001',
    email: 'rector@uni.edu.co', telefono: '300 111 2233',
    direccion: 'Cra. 5 #6-7, Bogotá', avatar: 'JG', avatarClass: 'av-red',
  },
  {
    usuario: 'TALENTO', role: 'talento_humano',
    nombre: 'María Fernanda López', codigo: 'TH-002',
    email: 'm.lopez@uni.edu.co', telefono: '315 909 1212',
    direccion: 'Cra. 9 #30-25, Bogotá', avatar: 'ML', avatarClass: 'av-yellow',
  },
  {
    usuario: 'CONTA', role: 'contabilidad',
    nombre: 'Jorge Alberto Ríos', codigo: 'CONT-003',
    email: 'j.rios@uni.edu.co', telefono: '316 404 5050',
    direccion: 'Cra. 3 #14-8, Bogotá', avatar: 'JR', avatarClass: 'av-blue',
  },
  {
    /* Director de programa: gestiona SOLO el programa que dirige
       (programaId). Aquí, Ingeniería de Sistemas (programaId 1). */
    usuario: 'DIR001', role: 'director',
    nombre: 'Ing. Paula Restrepo', codigo: 'DIR-001',
    programaId: 1,
    email: 'p.restrepo@uni.edu.co', telefono: '319 808 7070',
    direccion: 'Cra. 8 #12-34, Bogotá', avatar: 'PR', avatarClass: 'av-green',
  },
  {
    /* Director de Planeación: gestiona planes estratégicos, infraestructura,
       asignación de salones, etc. a nivel institucional. */
    usuario: 'PLAN001', role: 'planeacion',
    nombre: 'Dr. Hector Montoya', codigo: 'PLAN-001',
    email: 'h.montoya@uni.edu.co', telefono: '320 666 7777',
    direccion: 'Cra. 6 #23-45, Bogotá', avatar: 'HM', avatarClass: 'av-blue',
  },
  {
    /* Coordinador de Mercadeo: gestiona campañas, leads, eventos,
       redes sociales y reportes de conversión. */
    usuario: 'MERC001', role: 'mercadeo',
    nombre: 'Lic. Sandra Velásquez', codigo: 'MERC-001',
    email: 's.velasquez@uni.edu.co', telefono: '321 777 8888',
    direccion: 'Cra. 10 #34-56, Bogotá', avatar: 'SV', avatarClass: 'av-purple',
  },
];

/* Módulos a los que tiene acceso cada rol. `*` = acceso total.
   Cada rol trabaja en su módulo: el administrador NO entra a Admisiones
   (tiene su propio panel) y el pensum solo lo consultan Admisiones y
   Administración. */
export const ACCESO_POR_ROL = {
  estudiante: ['notas', 'pagos', 'certificados', 'horario', 'matricula', 'cursos', 'tareas', 'perfil'],
  profesor: ['cursos', 'tareas', 'notas', 'recursos', 'perfil'],
  admisiones: ['admisiones', 'notificaciones', 'perfil'],
  admin: ['admin', 'matricula', 'pensum', 'notificaciones', 'perfil'],
  rectoria: ['rectoria', 'notificaciones', 'perfil'],
  talento_humano: ['talento-humano', 'notificaciones', 'perfil'],
  contabilidad: ['contabilidad', 'notificaciones', 'perfil'],
  director: ['director', 'notificaciones', 'perfil'],
  planeacion: ['planeacion', 'notificaciones', 'perfil'],
  mercadeo: ['mercadeo', 'notificaciones', 'perfil'],
  /* Asistente de sistemas / auxiliar: gestiona cursos, usuarios y soporte.
     No tiene acceso a la configuración protegida del superadmin. */
  asistente: ['admin', 'notificaciones', 'perfil'],
};
