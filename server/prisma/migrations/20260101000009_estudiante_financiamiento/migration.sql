-- AlterTable
ALTER TABLE "estudiantes" ADD COLUMN "financiacion" TEXT,
ADD COLUMN "cupoBrilla" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "tieneCajaCompensacion" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "observacionFinanciera" TEXT;
