"use client";

import { normalizarBusqueda } from "@/lib/busqueda-texto";
import { terminosBusquedaTelefono } from "@/lib/telefono-cliente";
import { useMemo, useState } from "react";
import { Autocomplete, SearchField, ListBox } from "@heroui/react";
import type { ClienteDetalle } from "@/lib/clientes";
import fieldFocus from "@/components/design-system/field-focus.module.css";
import {
  useDesignScope,
  useDesignTheme,
} from "@/components/design-system/appearance";

export type ClienteOpcion = Pick<
  ClienteDetalle,
  "id" | "nombre" | "razonSocial" | "email"
> &
  Partial<
    Pick<
      ClienteDetalle,
      | "contacto"
      | "contactos"
      | "telefonoCodigo"
      | "telefonoNumero"
      | "ciudad"
      | "direcciones"
    >
  >;

function datosBusqueda(cliente: ClienteOpcion, terminos: string[]) {
  const telefonos = [cliente, ...(cliente.contactos ?? [])];
  const coincide = telefonos.find(({ telefonoCodigo, telefonoNumero }) => {
    if (!terminos.length || !telefonoNumero || !/\d/.test(telefonoNumero))
      return false;
    const digitos = `${telefonoCodigo ?? ""}${telefonoNumero}`.replace(
      /\D/g,
      "",
    );
    return terminos.some((n) => digitos.includes(n));
  });
  const telefono = coincide ?? cliente;
  const numero = telefono.telefonoNumero?.trim()
    ? [telefono.telefonoCodigo, telefono.telefonoNumero]
        .filter(Boolean)
        .join(" ")
    : "";
  return {
    porTelefono: Boolean(coincide),
    detalle: [
      numero,
      coincide && coincide !== cliente ? coincide.nombre : "",
      cliente.razonSocial,
      cliente.email,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

/** Vista accesible reutilizable; no conoce APIs ni permisos comerciales. */
export function ClienteLista({
  value,
  onChange,
  options,
  loading,
  error,
  onInputChange,
  onOpenChange,
}: {
  value: string;
  onChange: (value: string) => void;
  options: ClienteOpcion[];
  loading?: boolean;
  error?: string | null;
  onInputChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const scope = useDesignScope();
  const themeClass = useDesignTheme();
  const [query, setQuery] = useState("");
  const coincidencias = useMemo(() => {
    const texto = normalizarBusqueda(query);
    const terminos = terminosBusquedaTelefono(query);
    const resultados = new Map<string, string>();
    for (const cliente of options) {
      const { porTelefono, detalle } = datosBusqueda(cliente, terminos);
      const campos = [
        cliente.nombre,
        cliente.razonSocial,
        cliente.email,
        cliente.contacto,
      ];
      if (
        porTelefono ||
        !texto ||
        normalizarBusqueda(campos.filter(Boolean).join(" ")).includes(texto)
      ) {
        resultados.set(cliente.id, detalle);
      }
    }
    return resultados;
  }, [options, query]);
  function buscar(texto: string) {
    setQuery(texto);
    onInputChange?.(texto);
  }
  return (
    <Autocomplete<ClienteOpcion>
      aria-label="Cliente"
      value={value || null}
      onChange={(key) => {
        if (key !== null && String(key) !== value) onChange(String(key));
      }}
      onOpenChange={(open) => {
        onOpenChange?.(open);
        if (open) buscar("");
      }}
      placeholder="Seleccionar cliente"
      allowsEmptyCollection
      fullWidth
    >
      <Autocomplete.Trigger
        aria-label="Seleccionar cliente"
        className={`${fieldFocus.singleBorder} [&>button]:absolute [&>button]:inset-0 [&>button]:rounded-field`}
      >
        <Autocomplete.Value>
          {({ isPlaceholder, defaultChildren, selectedText }) =>
            isPlaceholder ? defaultChildren : selectedText
          }
        </Autocomplete.Value>
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <Autocomplete.Popover {...scope} className={themeClass}>
        <Autocomplete.Filter
          inputValue={query}
          onInputChange={buscar}
          filter={(_, __, node) => coincidencias.has(String(node.key))}
        >
          <SearchField
            autoFocus
            aria-label="Buscar cliente o teléfono"
            className="px-2 pt-2"
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Buscar cliente o teléfono…" />
            </SearchField.Group>
          </SearchField>
          <ListBox<ClienteOpcion>
            items={options}
            dependencies={[coincidencias]}
            renderEmptyState={() => (
              <p className="px-3 py-5 text-sm text-muted-foreground">
                {loading
                  ? "Buscando clientes…"
                  : "Sin clientes para esta búsqueda."}
              </p>
            )}
          >
            {(cliente) => (
              <ListBox.Item id={cliente.id} textValue={cliente.nombre}>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-sm font-medium">
                    {cliente.nombre}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {coincidencias.get(cliente.id) || "Sin datos adicionales"}
                  </span>
                </div>
                <ListBox.ItemIndicator />
              </ListBox.Item>
            )}
          </ListBox>
        </Autocomplete.Filter>
        <p
          role="status"
          className={`border-t border-border px-3 py-2 text-xs ${error ? "text-danger" : "text-muted-foreground"}`}
        >
          {error ||
            (loading
              ? "Buscando clientes…"
              : `${coincidencias.size} ${coincidencias.size === 1 ? "cliente cargado" : "clientes cargados"}`)}
        </p>
      </Autocomplete.Popover>
    </Autocomplete>
  );
}
