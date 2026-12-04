CREATE TABLE "ProductoCambioPrecio" (
  id BIGSERIAL PRIMARY KEY,
  "productoId" UUID NOT NULL REFERENCES "Producto"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  fecha TIMESTAMPTZ(3) NOT NULL DEFAULT clock_timestamp(),
  tipo TEXT NOT NULL CHECK (tipo IN ('aumento', 'baja', 'regla'))
);
CREATE INDEX "ProductoCambioPrecio_productoId_fecha_idx" ON "ProductoCambioPrecio"("productoId", fecha);

CREATE FUNCTION registrar_cambio_precio_producto() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  anterior jsonb := OLD."precioConfigJson";
  actual jsonb := NEW."precioConfigJson";
  valor_anterior jsonb := anterior #> '{detalle,price}';
  valor_actual jsonb := actual #> '{detalle,price}';
  cambio text := 'regla';
BEGIN
  -- Sólo el precio fijo admite una dirección inequívoca con las mismas
  -- condiciones. Un margen o un tramo depende del costo o del pedido.
  IF anterior->>'metodoCalculo' = 'precio_fijo'
     AND actual->>'metodoCalculo' = 'precio_fijo'
     AND OLD."unidadComercial" = NEW."unidadComercial"
     AND anterior #- '{detalle,price}' = actual #- '{detalle,price}'
     AND jsonb_typeof(valor_anterior) = 'number' AND jsonb_typeof(valor_actual) = 'number'
     AND valor_actual <> valor_anterior THEN
    cambio := CASE WHEN valor_actual > valor_anterior THEN 'aumento' ELSE 'baja' END;
  END IF;
  INSERT INTO "ProductoCambioPrecio" ("productoId", tipo) VALUES (NEW.id, cambio);
  RETURN NEW;
END;
$$;

-- La primera configuración establece la referencia. Un guardado idéntico
-- o una edición de nombre/descripción no genera un evento.
CREATE TRIGGER producto_registrar_cambio_precio
AFTER UPDATE OF "precioConfigJson", "unidadComercial" ON "Producto"
FOR EACH ROW WHEN (
  OLD."precioConfigJson"->>'metodoCalculo' IS NOT NULL
  AND (OLD."precioConfigJson" IS DISTINCT FROM NEW."precioConfigJson"
       OR OLD."unidadComercial" IS DISTINCT FROM NEW."unidadComercial")
)
EXECUTE FUNCTION registrar_cambio_precio_producto();
