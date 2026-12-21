import { CobroNuevo } from "@/components/administracion/cobro-nuevo";

export const dynamic = "force-dynamic";

export default async function RegistrarCobroPage({
  searchParams,
}: {
  searchParams: Promise<{ ordenId?: string; clienteId?: string }>;
}) {
  return CobroNuevo({ searchParams });
}
