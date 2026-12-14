-- Los productos ya guardados quedan sin grupo. No cambia el orden de producción.
ALTER TABLE "OrdenTrabajoItem" ADD COLUMN "grupoComercial" VARCHAR(80);

CREATE TABLE "PlantillaTrabajoMedida" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "clave" VARCHAR(100) NOT NULL,
    "trabajoJson" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PlantillaTrabajoMedida_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PlantillaTrabajoMedida_tenantId_fkey"
        FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PlantillaTrabajoMedida_tenantId_clave_key" ON "PlantillaTrabajoMedida"("tenantId","clave");
