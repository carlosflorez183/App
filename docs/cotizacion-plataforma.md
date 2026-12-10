# Cotización — UniPlataforma (Sistema Integrado Universitario)

**Fecha:** 17 de noviembre de 2026
**Documento:** cotización de avance, alcance pendiente y opciones de despliegue
**Moneda:** pesos colombianos (COP) para equipos; dólares (USD) para servicios en la nube, con precio de lista publicado.

---

## 1. Resumen ejecutivo

UniPlataforma es una plataforma web que integra la gestión académica de una universidad: admisiones, matrícula, notas, cursos virtuales, cartera, contabilidad, talento humano, dirección de programa y rectoría. Hoy el núcleo ya funciona y está en una base de datos real con usuarios, cursos y notas.

Este documento presenta:

1. Lo que ya está implementado.
2. Lo que falta por desarrollar, con su estimación.
3. Los equipos de cómputo necesarios.
4. La comparación entre desplegar en un servidor local o en la nube.
5. Una recomendación.

---

## 2. Estado actual del proyecto

Medido sobre el código del repositorio:

| Elemento | Cantidad |
|---|---|
| Pantallas (páginas) del frontend | 16 |
| Módulos por perfil implementados | Admin, Admisiones, Contabilidad, Talento Humano, Dirección de programa, Rectoría, Docente (Mi Cátedra), Estudiante, Asistente de sistemas |
| Líneas de código del frontend | ≈ 19.100 |
| Líneas de código del servidor | ≈ 7.900 |
| Endpoints de la API | ≈ 137 |
| Tablas en la base de datos | 41 |
| Usuarios de prueba cargados | 9 |
| Tamaño de la base de datos actual | 11 MB |

**Ya implementado:**

- Autenticación con roles y permisos por módulo (superadmin, asistente, docente, estudiante, admisiones, contabilidad, talento humano, dirección y rectoría).
- Perfil de usuario con foto, que se muestra en tablas y tarjetas.
- Gestión de cuentas y creación de docentes desde el panel de administración.
- Creación y configuración de cursos, con HTML sanitizado (sin scripts).
- Registro de notas con cortes ponderados (30/30/40) y promedio por créditos.
- Certificados (solicitud, emisión y descarga en PDF).
- Matrícula, documentos de ingreso y estado de cuenta.
- Campus virtual: cursos, actividades, entregas, asistencia y foros.
- Respaldo manual de la base de datos (script `backup-db.sh`).
- Empaquetado con Docker (base de datos, API, frontend y tarea de carga inicial).

---

## 3. Lo que falta por desarrollar

Estimación en horas de desarrollo. Son supuestos razonables a partir del alcance; se confirman al cerrar el detalle de cada módulo.

| # | Módulo / trabajo | Alcance | Horas estimadas |
|---|---|---|---|
| 1 | Planeación (rol y pantallas) | Rol nuevo, menú, plan de desarrollo y seguimiento | 40 |
| 2 | Coordinador de programa | Pantallas y permisos propios de coordinación | 24 |
| 3 | Horarios y salones | Asignación de horarios, aulas y conflictos | 60 |
| 4 | Calificaciones de estudiante en el campus | Vista de notas por corte y reclamaciones | 20 |
| 5 | Notificaciones por correo | Envío de avisos (matrícula, pagos, entregas) | 30 |
| 6 | Pasarela de pago | Integración con un proveedor de pagos en línea | 50 |
| 7 | Reportes y exportaciones | Excel/PDF por módulo, indicadores históricos | 35 |
| 8 | Auditoría | Registro de quién cambió qué y cuándo | 25 |
| 9 | Respaldos automáticos y restauración | Programación, copias fuera del servidor, prueba de restauración | 20 |
| 10 | Pruebas automatizadas | Pruebas de API y de flujos críticos | 40 |
| 11 | Almacenamiento de archivos | Mover archivos de la base a un almacenamiento de objetos | 16 |
| 12 | Seguridad y endurecimiento | Revisión de permisos, límites de intentos, cabeceras | 24 |
| 13 | Capacitación y documentación | Manuales por perfil y sesiones de uso | 24 |
| 14 | Puesta en producción | Dominio, certificado HTTPS, configuración y monitoreo | 16 |
| | **Total de desarrollo** | | **≈ 424 horas** |

Sugerencia de fases: (a) módulos 1, 2, 4 y 8 para cerrar roles y trazabilidad; (b) módulos 3, 5, 7 para operación diaria; (c) módulo 6 y los de seguridad antes de abrir a estudiantes reales.

---

## 4. Equipos de cómputo

Precios de referencia consultados en tiendas de Colombia (noviembre de 2026). Pueden cambiar; confirmar al comprar.

### 4.1 Equipos para el personal (computadores de escritorio)

Perfil recomendado: Intel Core i5 de 14.ª generación o superior, 16 GB de RAM, SSD de 512 GB, Windows 11 Pro.

| Opción | Referencia | Precio aproximado (COP) | Observación |
|---|---|---|---|
| Nuevo, compacto | Dell OptiPlex MFF / SFF i5, 16 GB, 512 GB SSD, con monitor 21.5" | 2.999.000 – 3.359.900 | Garantía de fábrica de 3 años |
| Nuevo, sin monitor | Dell OptiPlex / Pro Micro i5 | 3.100.000 – 3.259.900 | Se compra monitor aparte |
| Reacondicionado | Dell OptiPlex 5080 Micro i5 10.ª gen, 16 GB, 512 GB | ≈ 1.609.900 | Garantía de 6 meses; no recomendado para puestos críticos |

Monitor 24" Full HD: incluir en la cotización si el equipo no lo trae (precio a confirmar con el proveedor).

### 4.2 Servidor local (si se elige esta opción)

Requisito mínimo para la plataforma completa (base de datos, API, frontend y crecimiento):

- Procesador de 6 núcleos o más, 32 GB de RAM, SSD NVMe de 1 TB en RAID 1.
- Fuente redundante, UPS (regulador con batería) de al menos 1.000 VA.
- Copia de seguridad externa (disco o NAS).

Precio estimado de un servidor tipo torre de gama empresarial con esa configuración: **COP 9.000.000 – 14.000.000**, más UPS (≈ COP 800.000 – 1.200.000) y disco de respaldo (≈ COP 1.200.000). Confirmar con un proveedor local, porque el precio depende de la marca y de la garantía.

---

## 5. Opciones de despliegue: servidor local o nube

### 5.1 Servidor local

**Ventajas:** control total de los datos, sin cuota mensual de servicio, sin dependencia de internet para la operación interna.

**Desventajas:** inversión inicial alta; responsabilidad de energía, enfriamiento, respaldos y seguridad física; un solo punto de falla si no hay redundancia; el acceso desde fuera de la red requiere configuración de seguridad.

**Costo anual aproximado:** inversión inicial de COP 11.000.000 – 17.000.000 (servidor, UPS, respaldo) más mantenimiento anual estimado de COP 1.500.000 – 2.500.000 (energía adicional, soporte, reemplazo de piezas).

### 5.2 Nube (VPS)

Precio de lista publicado (noviembre de 2026), en USD, sin impuestos:

| Plan | RAM | vCPU | Disco | AWS Lightsail | DigitalOcean |
|---|---|---|---|---|---|
| Pequeño | 2 GB | 1 | 40–60 GB | 12 | 12 |
| Recomendado | 4 GB | 2 | 80 GB | 24 | 24 |
| Holgado | 8 GB | 2–4 | 160 GB | 44 | 48 |

Para UniPlataforma recomendamos el plan de **4 GB de RAM** para uso de la universidad, con crecimiento a 8 GB si el número de usuarios concurrentes supera el uso previsto.

Costos adicionales en la nube a considerar: dominio (≈ USD 12/año), certificado HTTPS (gratuito con Let's Encrypt), copias de seguridad automáticas (≈ USD 2–5/mes según volumen), almacenamiento adicional para archivos si crecen.

**Costo anual aproximado (plan de 4 GB):**
- Servidor: USD 24 × 12 = USD 288/año.
- Dominio, respaldos y extras: ≈ USD 100/año.
- **Total ≈ USD 390/año** (≈ COP 1.700.000–1.800.000 según la tasa de cambio del día).

**Ventajas:** sin inversión inicial en hardware; alta disponibilidad del proveedor; respaldos y restauración más sencillos; escalable en minutos; acceso desde cualquier lugar sin abrir puertos en la red de la universidad.

**Desventajas:** cuota mensual permanente; datos fuera de la institución (revisar requisitos de protección de datos personales en Colombia, Ley 1581 de 2012); dependencia de internet para todo el personal.

### 5.3 Comparación resumida

| Criterio | Servidor local | Nube (4 GB) |
|---|---|---|
| Inversión inicial | Alta (≈ COP 11–17 millones) | Baja (≈ COP 0 en hardware) |
| Costo anual | ≈ COP 1,5–2,5 millones de mantenimiento | ≈ COP 1,7–1,8 millones |
| Control de datos | Total | Compartido con el proveedor |
| Respaldos | Responsabilidad propia | Automatizables |
| Disponibilidad | Depende de la instalación | Alta (proveedor) |
| Escalabilidad | Lenta (comprar hardware) | Rápida |
| Dependencia de internet | Solo para acceso externo | Para todo el personal |

**Recomendación:** para una universidad que está empezando a operar la plataforma, la **nube (VPS de 4 GB)** tiene menor riesgo y menor inversión inicial, con un costo anual similar al mantenimiento de un servidor local. Si la institución exige que los datos permanezcan dentro de sus instalaciones, la opción local es válida, pero debe incluir UPS, respaldo externo y una persona responsable de su operación.

---

## 6. Resumen de la cotización

| Concepto | Valor estimado |
|---|---|
| Desarrollo de módulos pendientes (≈ 424 h) | Según tarifa de desarrollo (a definir) |
| Equipos de personal (ejemplo: 10 equipos nuevos i5 16 GB) | ≈ COP 30.000.000 – 33.600.000 |
| Monitores 24" (si no vienen incluidos, ejemplo: 10 unidades) | a confirmar |
| Despliegue en nube, primer año | ≈ COP 1.800.000 |
| Despliegue en servidor local, primer año | ≈ COP 11.000.000 – 17.000.000 |

Los valores de equipos y servicios de nube son precios de referencia; la cotización formal requiere proformas de proveedores.

---

## 7. Supuestos y próximos pasos

**Supuestos:**
- La tarifa de desarrollo y la cantidad de equipos se confirman con la institución.
- Los precios en USD se convierten con la tasa del día de compra.
- No incluye licencias de software de terceros ni servicios de soporte posteriores al período de garantía.

**Próximos pasos sugeridos:**
1. Definir la cantidad de usuarios concurrentes y el número de equipos del personal.
2. Decidir entre servidor local y nube (sección 5.3).
3. Priorizar los módulos pendientes (sección 3).
4. Solicitar proformas formales a dos o tres proveedores de equipos y de nube.
5. Confirmar requisitos de protección de datos personales de la institución.
