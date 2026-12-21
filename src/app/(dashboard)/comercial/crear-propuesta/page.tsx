import { Suspense } from "react";
import { ModulePageSkeleton } from "@/components/dashboard/module-page-skeleton";
import { CrearPropuestaContent } from "@/components/comercial/crear-propuesta-content";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ clienteId?: string | string[]; tipo?: string | string[] }>;
};

export default function CrearPropuestaPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<ModulePageSkeleton variant="workspace" />}>
      <CrearPropuestaContent searchParams={searchParams} />
    </Suspense>
  );
}
