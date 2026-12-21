import Link from "next/link";
import { puedeConfigurar, tieneCapacidad } from "@/lib/capacidades-server";
import { FuncionNoIncluida } from "@/components/navigation/funcion-no-incluida";

import { PropuestaFicha } from "@/components/comercial/propuesta-ficha";

import { getClientes } from "@/lib/clientes-api";
import type { ClienteDetalle } from "@/lib/clientes";
import { tryGetCurrentUser, type CurrentUser } from "@/lib/auth";
import {
  getCargosDirectosCatalogo,
  getProductos,
} from "@/lib/productos-servicios-api";
import type {
  CargoDirectoCatalogo,
  ProductoListItem,
} from "@/lib/productos-servicios";

type Props = {
  searchParams: Promise<{
    clienteId?: string | string[];
    tipo?: string | string[];
  }>;
};

function AccesoNoDisponible() {
  return (
    <div className="mx-auto max-w-lg space-y-3 p-6" role="alert">
      <h1 className="text-lg font-semibold">
        No se pudo abrir la propuesta para este cliente
      </h1>
      <p>
        Verificá la empresa activa, tus permisos y que la ficha siga habilitada.
      </p>
      <Link href="/comercial/crear-propuesta" className="underline">
        Elegir cliente manualmente
      </Link>
    </div>
  );
}

export async function CrearPropuestaContent({
  searchParams,
  desdeWhatsApp,
}: Props & { desdeWhatsApp?: boolean }) {
  if (!(await tieneCapacidad("cotizacion"))) return <FuncionNoIncluida />;
  const { clienteId, tipo } = await searchParams;
  let inicio:
    | {
        clienteId: string;
        tipo: "orden_trabajo" | "presupuesto";
        canalVenta?: "whatsapp";
      }
    | undefined;
  if (clienteId !== undefined || tipo !== undefined) {
    if (
      typeof clienteId !== "string" ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(clienteId) ||
      (tipo !== "orden_trabajo" && tipo !== "presupuesto")
    )
      return <AccesoNoDisponible />;
    const autorizado =
      tipo === "orden_trabajo"
        ? await puedeConfigurar("ordenes", "comercial.ordenes.gestionar")
        : await puedeConfigurar(
            "presupuestos",
            "comercial.presupuestos.gestionar",
          );
    if (!autorizado) return <AccesoNoDisponible />;
    inicio = {
      clienteId,
      tipo,
      ...(desdeWhatsApp && tipo === "orden_trabajo"
        ? { canalVenta: "whatsapp" as const }
        : {}),
    };
  }
  const [clientesResult, productosResult, cargosResult, usuarioResult] =
    await Promise.allSettled([
      getClientes(
        inicio ? { id: inicio.clienteId, limit: 1 } : { limit: 30 },
        true,
      ),
      getProductos(true, true),
      getCargosDirectosCatalogo(true, true),
      tryGetCurrentUser(),
    ]);
  const clientes: ClienteDetalle[] =
    clientesResult.status === "fulfilled" ? clientesResult.value : [];
  // El selector sigue buscando por nombre y teléfono. La ficha del enlace
  // debe existir y estar activa en la empresa de la sesión actual.
  if (inicio && !clientes.some((c) => c.id === inicio.clienteId && c.activo))
    return <AccesoNoDisponible />;
  const productos: ProductoListItem[] =
    productosResult.status === "fulfilled" ? productosResult.value : [];
  const cargosDirectos: CargoDirectoCatalogo[] =
    cargosResult.status === "fulfilled" ? cargosResult.value : [];
  const currentUser: CurrentUser | null =
    usuarioResult.status === "fulfilled"
      ? (usuarioResult.value?.currentUser ?? null)
      : null;
  const initialLoadErrors = [
    clientesResult.status === "rejected" ? "clientes" : null,
    productosResult.status === "rejected" ? "productos" : null,
    cargosResult.status === "rejected" ? "cargos" : null,
    usuarioResult.status === "rejected" ? "usuario" : null,
  ].filter((value): value is string => value !== null);

  return (
    <PropuestaFicha
      key={inicio ? `${inicio.tipo}-${inicio.clienteId}` : "nueva"}
      inicio={inicio}
      initialClientes={clientes}
      initialProductos={productos}
      initialCargosDirectos={cargosDirectos}
      currentUser={currentUser}
      initialLoadErrors={initialLoadErrors}
    />
  );
}
