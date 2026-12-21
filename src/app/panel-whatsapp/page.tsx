import { CargasOtProvider } from "@/components/archivos/cargas-ot-provider";
import { CobroNuevo } from "@/components/administracion/cobro-nuevo";
import { CrearPropuestaContent } from "@/components/comercial/crear-propuesta-content";
import { CapacidadesProvider } from "@/components/navigation/capacidades-provider";
import { ConfigRegionalProvider } from "@/components/navigation/config-regional-provider";
import { NavigationFeedbackProvider } from "@/components/navigation/navigation-feedback";
import { PermisosProvider } from "@/components/navigation/permisos-provider";
import { getCurrentUserCached } from "@/lib/auth-server";
import { consultarCapacidadesCached } from "@/lib/capacidades-server";
import { getClienteById } from "@/lib/clientes-api";
import { permisosDe } from "@/lib/permisos";
import { origenPanelWhatsApp } from "@/lib/panel-whatsapp-server";
import { notFound } from "next/navigation";
import { PanelWhatsApp } from "@/components/whatsapp/panel";
import styles from "./panel.module.css";

export const dynamic = "force-dynamic";

type Parametros = Record<string, string | string[] | undefined>;
const uuid = (s: unknown): s is string =>
  typeof s === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s);

export default async function FormularioWhatsApp({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  const { extensionId, accion, empresaId, clienteId, ordenId } =
    await searchParams;
  const origen = origenPanelWhatsApp(extensionId);
  if (
    !origen ||
    !uuid(clienteId) ||
    !uuid(empresaId) ||
    (accion !== "orden" && accion !== "pago") ||
    (ordenId !== undefined && (accion !== "pago" || !uuid(ordenId)))
  )
    notFound();

  const { currentUser } = await getCurrentUserCached();
  const empresa = currentUser.tenantActual;
  const permisos = permisosDe(currentUser);
  if (
    !empresa ||
    empresa.id !== empresaId ||
    currentUser.debeCambiarPassword ||
    !permisos?.has("crm.clientes.ver")
  )
    notFound();
  const capacidades = await consultarCapacidadesCached();
  if (!capacidades.funciones.whatsapp_web) notFound();

  if (accion === "pago") {
    if (
      (!permisos.has("administracion.cobrar") &&
        !permisos.has("administracion.cobrar.gestionar")) ||
      (ordenId && !permisos.has("comercial.ordenes.ver")) ||
      (!ordenId && !capacidades.funciones.cobros)
    )
      notFound();
    const cliente = await getClienteById(clienteId);
    if (!cliente?.activo || cliente.id !== clienteId) notFound();
  } else if (
    !permisos.has("comercial.ordenes.gestionar") ||
    !capacidades.funciones.ordenes ||
    !capacidades.funciones.cotizacion
  ) {
    notFound();
  }

  return (
    <PanelWhatsApp origen={origen}>
      <PermisosProvider permisos={empresa.permisos}>
        <ConfigRegionalProvider regional={empresa.regional}>
          <CapacidadesProvider capacidades={capacidades}>
            <NavigationFeedbackProvider>
              <main className={styles.panel}>
                {accion === "orden" ? (
                  <CargasOtProvider ambito={empresa.id + "/" + currentUser.id}>
                    <CrearPropuestaContent
                      desdeWhatsApp
                      searchParams={Promise.resolve({
                        clienteId,
                        tipo: "orden_trabajo",
                      })}
                    />
                  </CargasOtProvider>
                ) : (
                  <CobroNuevo
                    clienteEsperado={clienteId}
                    searchParams={Promise.resolve(
                      ordenId ? { ordenId } : { clienteId },
                    )}
                  />
                )}
              </main>
            </NavigationFeedbackProvider>
          </CapacidadesProvider>
        </ConfigRegionalProvider>
      </PermisosProvider>
    </PanelWhatsApp>
  );
}
