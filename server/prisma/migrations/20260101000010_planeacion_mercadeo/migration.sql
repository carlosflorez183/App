-- Planeación y Mercadeo: datos reales en lugar de muestras.
CREATE TABLE IF NOT EXISTS "planes_estrategicos" (
  "id" SERIAL PRIMARY KEY,
  "objetivo" TEXT NOT NULL,
  "meta" DOUBLE PRECISION NOT NULL,
  "resultado" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "unidad" TEXT NOT NULL DEFAULT '%',
  "anio" INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS "planes_accion" (
  "id" SERIAL PRIMARY KEY,
  "titulo" TEXT NOT NULL,
  "descripcion" TEXT,
  "responsable" TEXT NOT NULL,
  "fechaInicio" TIMESTAMP(3),
  "fechaFin" TIMESTAMP(3),
  "presupuesto" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "estado" TEXT NOT NULL DEFAULT 'planificado'
);
CREATE TABLE IF NOT EXISTS "campanas" (
  "id" SERIAL PRIMARY KEY,
  "nombre" TEXT NOT NULL,
  "canal" TEXT NOT NULL,
  "programaId" INTEGER,
  "presupuesto" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "fechaInicio" TIMESTAMP(3),
  "fechaFin" TIMESTAMP(3),
  "estado" TEXT NOT NULL DEFAULT 'planificada',
  "alcance" INTEGER NOT NULL DEFAULT 0,
  "conversiones" INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS "eventos_mercadeo" (
  "id" SERIAL PRIMARY KEY,
  "nombre" TEXT NOT NULL,
  "tipo" TEXT NOT NULL DEFAULT 'charla',
  "fecha" TIMESTAMP(3) NOT NULL,
  "lugar" TEXT,
  "capacidad" INTEGER NOT NULL DEFAULT 0,
  "confirmados" INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS "seguimientos_prospecto" (
  "id" SERIAL PRIMARY KEY,
  "estudianteId" TEXT NOT NULL REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "medio" TEXT NOT NULL DEFAULT 'llamada',
  "resultado" TEXT NOT NULL,
  "nota" TEXT,
  "usuarioId" INTEGER
);
CREATE INDEX IF NOT EXISTS "seguimientos_prospecto_estudianteId_idx" ON "seguimientos_prospecto"("estudianteId");
ALTER TABLE "aspirantes" ADD COLUMN IF NOT EXISTS "canal" TEXT;
