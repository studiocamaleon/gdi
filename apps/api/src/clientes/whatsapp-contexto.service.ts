import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  deudaDe,
  ESTADOS_OT_CON_CARGO,
  saldoComercialCliente,
} from '../administracion/saldo-comercial';
import { progresoDeOrden } from '../common/progreso-produccion';
import { regionalDelTenant } from '../common/regional';
import { claveFechaEnZona } from '../common/zona';
import { pasosProgresoSelect } from '../ordenes-trabajo/progreso-select';
import { CapacidadesEmpresaService } from '../suscripciones/capacidades-empresa.service';
import {
  decisionCapacidad,
  type ClaveCapacidad,
} from '../suscripciones/evaluador-capacidades';
import type { CurrentAuth } from '../auth/auth.types';
import { aE164 } from '../integraciones/telefono';
import { PrismaService } from '../prisma/prisma.service';
import type { WhatsappContextoDto } from './dto/whatsapp-contexto.dto';

type CandidatoTelefono = {
  id: string;
  nombre: string;
  razonSocial: string | null;
  activo: boolean;
  telefonoCodigo: string | null;
  telefonoNumero: string | null;
  paisCodigo: string;
  contactoNombre: string | null;
};

@Injectable()
export class WhatsappContextoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly capacidades: CapacidadesEmpresaService = new CapacidadesEmpresaService(
      prisma,
    ),
  ) {}

  async sesion(auth: CurrentAuth) {
    const empresa = await this.prisma.tenant.findUniqueOrThrow({
      where: { id: auth.tenantId },
      select: { id: true, nombre: true },
    });
    return {
      empresa,
      permisos: {
        clientes: auth.permisos?.has('crm.clientes.ver') === true,
        ordenes: [
          'produccion.tablero.ver',
          'comercial.ordenes.ver',
          'administracion.facturacion.ver',
          'administracion.facturacion.gestionar',
        ].some((permiso) => auth.permisos?.has(permiso)),
      },
    };
  }

  async contexto(
    auth: CurrentAuth,
    input: WhatsappContextoDto,
    vista: 'panel' | 'inbox' = 'inbox',
  ) {
    if (!auth.permisos?.has('crm.clientes.ver'))
      throw new ForbiddenException('No tenés permiso para consultar clientes.');
    if (!/^\+[\d\s().-]{7,39}$/.test(input.telefono))
      throw new BadRequestException(
        'Ingresá el teléfono completo con + y código de país.',
      );
    const numero = aE164({ telefonoNumero: input.telefono, paisCodigo: 'AR' });
    if (!numero.ok)
      throw new BadRequestException(
        'Ingresá un teléfono válido, con código de país y de área.',
      );
    // El sufijo sólo reduce candidatos en SQL. La identidad se decide por
    // igualdad E.164 completa, nunca por los últimos dígitos ni por el nombre.
    const sufijo = `%${numero.e164.slice(-6)}`;
    const candidatos = await this.prisma.$queryRaw<CandidatoTelefono[]>`
      SELECT c.id, c.nombre, c."razonSocial", c.activo, c."telefonoCodigo",
             c."telefonoNumero", c."paisCodigo", NULL::text AS "contactoNombre"
      FROM "Cliente" c
      WHERE c."tenantId" = ${auth.tenantId}::uuid
        AND regexp_replace(c."telefonoNumero", '[^0-9]', '', 'g') LIKE ${sufijo}
      UNION ALL
      SELECT c.id, c.nombre, c."razonSocial", c.activo, t."telefonoCodigo",
             t."telefonoNumero", c."paisCodigo", t.nombre AS "contactoNombre"
      FROM "ClienteContacto" t JOIN "Cliente" c ON c.id = t."clienteId"
      WHERE t."tenantId" = ${auth.tenantId}::uuid AND c."tenantId" = ${auth.tenantId}::uuid
        AND regexp_replace(t."telefonoNumero", '[^0-9]', '', 'g') LIKE ${sufijo}
    `;
    const unicos = new Map<
      string,
      {
        id: string;
        nombre: string;
        razonSocial: string | null;
        activo: boolean;
        contactos: string[];
      }
    >();
    for (const candidato of candidatos) {
      const normalizado = aE164(candidato);
      if (!normalizado.ok || normalizado.e164 !== numero.e164) continue;
      const cliente = unicos.get(candidato.id) ?? {
        id: candidato.id,
        nombre: candidato.nombre,
        razonSocial: candidato.razonSocial,
        activo: candidato.activo,
        contactos: [],
      };
      if (
        candidato.contactoNombre &&
        !cliente.contactos.includes(candidato.contactoNombre)
      ) {
        cliente.contactos.push(candidato.contactoNombre);
      }
      unicos.set(cliente.id, cliente);
    }
    const coincidencias = [...unicos.values()].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es'),
    );
    const cliente = input.clienteId
      ? unicos.get(input.clienteId)
      : coincidencias.length === 1
        ? coincidencias[0]
        : undefined;
    if (input.clienteId && !cliente)
      throw new NotFoundException(
        'Esa ficha no corresponde al teléfono consultado.',
      );
    const sesion = await this.sesion(auth);
    // Sólo el controlador de la extensión solicita el detalle. Las bandejas
    // de Meta siguen recibiendo el contexto básico sin datos contables.
    const detalle =
      cliente && vista === 'panel'
        ? await this.panel(auth, cliente, sesion.permisos)
        : {
            ordenes:
              cliente && sesion.permisos.ordenes
                ? await this.ultimasOrdenes(
                    this.prisma,
                    auth.tenantId,
                    cliente.id,
                  )
                : [],
          };
    return {
      ...sesion,
      telefono: `+${numero.e164}`,
      estado: cliente
        ? 'encontrado'
        : coincidencias.length
          ? 'seleccionar_cliente'
          : 'sin_coincidencias',
      coincidencias,
      cliente: cliente ?? null,
      ...detalle,
    };
  }

  private async panel(
    auth: CurrentAuth,
    cliente: { id: string; activo: boolean },
    base: { clientes: boolean; ordenes: boolean },
  ) {
    const { tenantId } = auth;
    const { contrato, acceso } = await this.capacidades.actual(tenantId);
    const plan = (clave: ClaveCapacidad) =>
      decisionCapacidad(contrato, clave, acceso);
    const tiene = (permiso: string) => auth.permisos?.has(permiso) === true;
    const crear = cliente.activo && plan('cotizacion').puedeOperar;
    const cobrar =
      cliente.activo &&
      acceso.modo === 'operativo' &&
      (tiene('administracion.cobrar') ||
        tiene('administracion.cobrar.gestionar'));
    const permisos = {
      ...base,
      registrarPago: cobrar && plan('cobros').puedeOperar,
      ordenes: base.ordenes && plan('ordenes').incluida,
      saldos:
        tiene('administracion.cobrar.ver') && plan('cuentas_cobrar').incluida,
      presupuestos:
        tiene('comercial.presupuestos.ver') && plan('presupuestos').incluida,
      crearOrden:
        crear &&
        tiene('comercial.ordenes.gestionar') &&
        plan('ordenes').puedeOperar,
      crearPresupuesto:
        crear &&
        tiene('comercial.presupuestos.gestionar') &&
        plan('presupuestos').puedeOperar,
    };
    const regional =
      permisos.saldos || permisos.presupuestos
        ? await regionalDelTenant(this.prisma, tenantId)
        : null;
    const consultar = async (db: Prisma.TransactionClient) => {
      const ordenes = permisos.ordenes
        ? await this.ultimasOrdenes(
            db,
            tenantId,
            cliente.id,
            permisos.saldos,
            tiene('produccion.tablero.ver') || tiene('comercial.ordenes.ver'),
            cobrar && tiene('comercial.ordenes.ver')
              ? permisos.registrarPago
                ? 'general'
                : 'continuidad'
              : null,
          )
        : [];
      const saldo = permisos.saldos
        ? await saldoComercialCliente(db, tenantId, cliente.id)
        : undefined;
      return { ordenes, ...(saldo !== undefined && { saldo }) };
    };
    // Un pago concurrente no debe aparecer en la OT y faltar en el saldo global.
    const resumen = permisos.saldos
      ? await this.prisma.$transaction(consultar, {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        })
      : await consultar(this.prisma);
    return {
      permisos,
      ...resumen,
      ...(regional && {
        moneda: {
          codigo: regional.moneda.codigo,
          decimales: regional.moneda.decimales,
        },
      }),
      ...(permisos.presupuestos &&
        regional && {
          presupuestos: await this.pendientes(
            tenantId,
            cliente.id,
            regional.zonaHoraria,
          ),
        }),
    };
  }

  private async pendientes(tenantId: string, clienteId: string, zona: string) {
    const presupuestos = await this.prisma.cotizacion.findMany({
      where: {
        tenantId,
        clienteId,
        numero: { not: null },
        versionVigente: true,
        convertidaOrdenId: null,
        estado: { in: ['enviado', 'pendiente_aprobacion'] },
        OR: [{ fechaValidez: null }, { fechaValidez: { gte: new Date() } }],
      },
      orderBy: [{ fechaValidez: 'asc' }, { createdAt: 'desc' }],
      take: 11,
      select: {
        id: true,
        numero: true,
        estado: true,
        fechaValidez: true,
        total: true,
      },
    });
    return {
      hayMas: presupuestos.length > 10,
      pendientes: presupuestos.slice(0, 10).map((p) => ({
        id: p.id,
        numero: p.numero,
        estado: p.estado,
        total: p.total == null ? null : Number(p.total),
        fechaValidez: p.fechaValidez
          ? claveFechaEnZona(p.fechaValidez, zona)
          : null,
      })),
    };
  }

  private async ultimasOrdenes(
    db: Prisma.TransactionClient,
    tenantId: string,
    clienteId: string,
    saldos = false,
    avance = false,
    cobro: 'general' | 'continuidad' | null = null,
  ) {
    const ordenes = await db.ordenTrabajo.findMany({
      where: { tenantId, clienteId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 10,
      select: {
        id: true,
        numero: true,
        estado: true,
        fechaEntrega: true,
        createdAt: true,
        ...((saldos || cobro) && { total: true, cobradoTotal: true }),
        ...(cobro === 'continuidad' && { cobrosHabilitadosEmision: true }),
        ...(avance && { pasos: { select: pasosProgresoSelect } }),
        items: {
          where: { parentItemId: null },
          orderBy: { ordenIndice: 'asc' },
          take: 3,
          select: { nombre: true, cantidad: true, cantidadUnidad: true },
        },
      },
    });
    return ordenes.map((orden) => {
      const progreso =
        avance && ['pendiente', 'produccion'].includes(orden.estado)
          ? progresoDeOrden(orden)
          : null;
      return {
        id: orden.id,
        numero: orden.numero,
        estado: orden.estado,
        fechaEntrega: orden.fechaEntrega?.toISOString().slice(0, 10) ?? null,
        createdAt: orden.createdAt.toISOString(),
        items: orden.items.map((item) => ({
          nombre: item.nombre,
          cantidadUnidad: item.cantidadUnidad,
          cantidad: Number(item.cantidad),
        })),
        // Mostrar la acción no habilita la lectura del saldo de la ficha.
        ...(cobro &&
          (cobro === 'general' || orden.cobrosHabilitadosEmision === true) &&
          ESTADOS_OT_CON_CARGO.includes(orden.estado) &&
          Number(orden.total) > Number(orden.cobradoTotal) && {
            registrarPago: true,
          }),
        ...(saldos &&
          orden.total != null &&
          ESTADOS_OT_CON_CARGO.includes(orden.estado) && {
            pagos: {
              total: Number(orden.total),
              pagado: Number(orden.cobradoTotal),
              pendiente: deudaDe(orden),
            },
          }),
        ...(progreso && {
          avance: {
            porcentaje: progreso.porcentaje,
            completadas: progreso.operacionesCompletadas,
            operaciones: progreso.operacionesTotal,
            base: progreso.base,
          },
        }),
      };
    });
  }
}
