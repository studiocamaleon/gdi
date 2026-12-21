BEGIN;
ALTER TABLE "TrabajoEmisionOt"
  ADD COLUMN "espera" VARCHAR(16) CHECK ("espera" IN ('materiales', 'error')),
  ADD COLUMN "faltantes" JSONB,
  ADD COLUMN "revisar" BOOLEAN NOT NULL DEFAULT false;

-- En la misma transacción que el dato de origen. Si el cálculo está en curso,
-- marcarlo para no perder un cambio entre la lectura y la entrada en espera.
-- Nunca quitar el turno a un proceso activo ni tocar los avisos ya preparados.
CREATE FUNCTION reactivar_emision_ot() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  empresa uuid;
  orden uuid;
  variantes uuid[];
  clave uuid;
BEGIN
  empresa := CASE WHEN TG_OP = 'DELETE' THEN OLD."tenantId" ELSE NEW."tenantId" END;
  IF NOT EXISTS (
    SELECT 1 FROM "TrabajoEmisionOt" t WHERE t."tenantId" = empresa
    AND (t.espera IS NOT NULL OR (t.turno IS NOT NULL AND t.planificar AND t."fechasDiferidas"))
  ) THEN RETURN NULL; END IF;

  CASE TG_TABLE_NAME
    WHEN 'OrdenTrabajo' THEN
      orden := NEW.id;
    WHEN 'StockMateriaPrimaVariante', 'OfertaCompra', 'LineaOrdenCompra' THEN
      variantes := CASE TG_OP
        WHEN 'DELETE' THEN ARRAY[OLD."varianteId"]
        WHEN 'INSERT' THEN ARRAY[NEW."varianteId"]
        ELSE ARRAY[OLD."varianteId", NEW."varianteId"] END;
    WHEN 'MateriaPrimaVariante' THEN
      variantes := ARRAY[NEW.id];
    WHEN 'Proveedor' THEN
      variantes := ARRAY(
        SELECT id FROM "MateriaPrimaVariante" WHERE "tenantId" = empresa AND "proveedorReferenciaId" = NEW.id
        UNION SELECT "varianteId" FROM "OfertaCompra" WHERE "tenantId" = empresa AND "proveedorId" = NEW.id
      );
    WHEN 'OrdenCompra' THEN
      variantes := ARRAY(SELECT "varianteId" FROM "LineaOrdenCompra" WHERE "tenantId" = empresa AND "ordenId" = NEW.id);
    WHEN 'ReservaMaterialOt' THEN
      clave := CASE WHEN TG_OP = 'DELETE' THEN OLD."necesidadId" ELSE NEW."necesidadId" END;
      variantes := ARRAY(SELECT "varianteId" FROM "NecesidadMaterialOt" WHERE "tenantId" = empresa AND id = clave);
    WHEN 'CoberturaCompra' THEN
      clave := CASE WHEN TG_OP = 'DELETE' THEN OLD."lineaId" ELSE NEW."lineaId" END;
      variantes := ARRAY(SELECT "varianteId" FROM "LineaOrdenCompra" WHERE "tenantId" = empresa AND id = clave);
    WHEN 'MateriaPrima' THEN
      variantes := ARRAY(SELECT id FROM "MateriaPrimaVariante" WHERE "tenantId" = empresa AND "materiaPrimaId" = NEW.id);
    ELSE
      -- Cambios de almacén, ubicación o política pueden afectar varias variantes.
      variantes := NULL;
  END CASE;

  UPDATE "TrabajoEmisionOt" t SET
    revisar = t.turno IS NOT NULL,
    espera = NULL, faltantes = NULL,
    intentos = CASE WHEN t.turno IS NULL THEN 0 ELSE t.intentos END,
    "disponibleEl" = CASE WHEN t.turno IS NULL THEN now() ELSE t."disponibleEl" END
  WHERE t."tenantId" = empresa AND (orden IS NULL OR t."ordenId" = orden)
    AND (
      (t.turno IS NOT NULL AND t.planificar AND t."fechasDiferidas" AND NOT t.revisar)
      OR (t.espera = 'error' AND orden IS NOT NULL)
      OR (t.espera = 'materiales' AND (variantes IS NULL OR EXISTS (
        SELECT 1 FROM unnest(variantes) v WHERE t.faltantes @> jsonb_build_array(jsonb_build_object('varianteId', v))
      )))
    );
  RETURN NULL;
END;
$$;

CREATE TRIGGER reactivar_emision AFTER UPDATE OF "fechaEntrega", estado, "materialesRevision" ON "OrdenTrabajo"
  FOR EACH ROW WHEN (OLD."fechaEntrega" IS DISTINCT FROM NEW."fechaEntrega" OR OLD.estado IS DISTINCT FROM NEW.estado
    OR OLD."materialesRevision" IS DISTINCT FROM NEW."materialesRevision") EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER INSERT OR DELETE OR UPDATE OF "cantidadDisponible", "ubicacionId" ON "StockMateriaPrimaVariante"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER INSERT OR DELETE OR UPDATE OF cantidad ON "ReservaMaterialOt"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER UPDATE OF "proveedorReferenciaId", activo, "unidadStock" ON "MateriaPrimaVariante"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER UPDATE OF activo, "unidadStock" ON "MateriaPrima"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER UPDATE OF "reposicionDias", "reposicionTipo", activo ON "Proveedor"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER INSERT OR DELETE OR UPDATE ON "OfertaCompra"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER UPDATE OF estado ON "OrdenCompra"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER INSERT OR DELETE OR UPDATE ON "LineaOrdenCompra"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER INSERT OR DELETE OR UPDATE ON "CoberturaCompra"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER UPDATE OF activo ON "AlmacenMateriaPrima"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER UPDATE OF activo, "almacenId" ON "AlmacenMateriaPrimaUbicacion"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
CREATE TRIGGER reactivar_emision AFTER INSERT OR UPDATE OR DELETE ON "PoliticaReservasMaterial"
  FOR EACH ROW EXECUTE FUNCTION reactivar_emision_ot();
COMMIT;
