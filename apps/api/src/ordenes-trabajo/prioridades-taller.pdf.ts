import { Logger } from '@nestjs/common';
import { jsPDF } from 'jspdf';
import { registrarGeist } from '../administracion/invoicing/geist';
import type { PrioridadesTaller } from './prioridades-taller.service';

type Orden = PrioridadesTaller['ordenes'][number];
type Item = Orden['items'][number];
const tinta = '#192D3C',
  gris = '#435B6C',
  verde = '#006759';
const rojo = '#AF301A',
  ocre = '#925309',
  azul = '#19557E';
const separador = '#C6D4DB';
const grupos = {
  vencidas: { titulo: 'VENCIDAS', color: rojo },
  hoy: { titulo: 'PARA HOY', color: ocre },
  futuras: { titulo: 'PRÓXIMAS ENTREGAS', color: azul },
  sinFecha: { titulo: 'SIN FECHA DE ENTREGA', color: gris },
};
function grupo(entrega: string | null, hoy: string) {
  if (!entrega) return grupos.sinFecha;
  if (entrega < hoy) return grupos.vencidas;
  return entrega === hoy ? grupos.hoy : grupos.futuras;
}
const fecha = (dia: string | null) =>
  dia ? dia.split('-').reverse().join('/') : 'Sin fecha';
const avance = (n: number | null) => (n == null ? '—' : n + ' %');
const total = (n: number, singular: string, plural: string) =>
  n + ' ' + (n === 1 ? singular : plural);
const terminado = (i: Item) =>
  ['Finalizado', 'Entregado', 'Listo en mostrador'].includes(i.estado);
const alerta = (i: Item | Orden) =>
  i.estado === 'Bloqueado' || i.estado === 'Pausado';

export function generarPrioridadesTallerPdf(datos: PrioridadesTaller) {
  const { ordenes, hoy, hora, empresa } = datos;
  const pdf = new jsPDF({
    unit: 'pt',
    format: 'a4',
    compress: true,
    putOnlyUsedFonts: true,
  });
  const fuente = registrarGeist(
    pdf,
    new Logger('PrioridadesTaller'),
    'prioridades de taller',
  );
  pdf.setProperties({
    title: 'Prioridades de taller · ' + fecha(hoy),
    author: empresa,
  });
  const margen = 26,
    derecha = pdf.internal.pageSize.getWidth() - margen;
  const ancho = derecha - margen,
    alto = pdf.internal.pageSize.getHeight(),
    limite = alto - 64;
  const columnas = [31, 91, 169, 316, 420, 452];
  const estilo = (tam: number, negrita = false, color = tinta) =>
    pdf
      .setFont(fuente, negrita ? 'bold' : 'normal')
      .setFontSize(tam)
      .setTextColor(color);
  const limpiar = (s: string) => s.replace(/\s+/g, ' ').trim() || '—';
  function ajustar(texto: string, espacio: number) {
    const s = limpiar(texto);
    if (pdf.getTextWidth(s) <= espacio) return s;
    let n = Math.floor((s.length * espacio) / pdf.getTextWidth(s));
    while (n && pdf.getTextWidth(s.slice(0, n) + '…') > espacio) n--;
    return s.slice(0, n) + '…';
  }
  const items = ordenes.flatMap((o) => o.items);
  const pendientes = ordenes.filter((o) => o.estado === 'Pendiente').length;
  const vencidas = ordenes.filter(
    (o) => grupo(o.entrega, hoy) === grupos.vencidas,
  ).length;
  const paraHoy = ordenes.filter((o) => o.entrega === hoy);
  const adelantadas = ordenes.filter((o) =>
    o.items.some(
      (i) =>
        !terminado(i) &&
        i.entrega &&
        i.entrega <= hoy &&
        (!o.entrega || i.entrega < o.entrega),
    ),
  );
  const bloqueadas = ordenes.filter((o) =>
    o.items.some((i) => i.estado === 'Bloqueado'),
  );
  const pausadas = ordenes.filter((o) =>
    o.items.some((i) => i.estado === 'Pausado'),
  );
  const resumen = [
    total(ordenes.length, 'orden', 'órdenes') +
      ' / ' +
      total(items.length, 'ítem', 'ítems'),
    total(pendientes, 'pendiente', 'pendientes'),
    ordenes.length - pendientes + ' en producción',
  ].join('  ·  ');
  const filas = [
    {
      titulo: 'Para hoy',
      lista: paraHoy,
      detalle: (o: Orden) =>
        o.numero +
        ' · ' +
        o.cliente +
        (o.avance == null ? '' : ' (' + avance(o.avance) + ')'),
    },
    {
      titulo: 'Ítems previos¹',
      lista: adelantadas,
      detalle: (o: Orden) => o.numero,
    },
    {
      titulo: 'Con bloqueos',
      lista: bloqueadas,
      detalle: (o: Orden) => o.numero,
    },
    { titulo: 'Con pausas', lista: pausadas, detalle: (o: Orden) => o.numero },
  ].filter((f) => f.lista.length);
  let y = 0,
    pagina = 0;
  let grupoVisible: (typeof grupos)[keyof typeof grupos] | undefined;
  let fechasHoja: string[] = [];
  function rangoHoja() {
    const fechas = fechasHoja.filter((d) => d !== 'Sin fecha');
    const primera = fechas[0],
      ultima = fechas.at(-1);
    const intervalo = primera === ultima ? primera : primera + ' al ' + ultima;
    const rango = !fechas.length
      ? 'Sin fecha'
      : intervalo +
        (fechas.length < fechasHoja.length ? '  ·  y sin fecha' : '');
    estilo(9.5, true).text(rango, derecha, 50, { align: 'right' });
  }
  function iniciarHoja() {
    if (pagina) {
      rangoHoja();
      pdf.addPage();
    }
    pagina++;
    fechasHoja = [];
    grupoVisible = undefined;
    estilo(8.3, true, verde).text(
      ajustar(
        'GRAFOPRINT  /  ' + empresa.toUpperCase() + '  /  PRODUCCIÓN',
        329,
      ),
      margen,
      27,
    );
    estilo(8.5, false, gris).text(
      'Corte del ' + fecha(hoy) + ' a las ' + hora + ' h · Hora local',
      derecha,
      27,
      { align: 'right' },
    );
    estilo(20, true).text('Prioridades de taller', margen, 51);
    estilo(10, true).text(resumen, margen, 70);
    estilo(10, true, rojo).text(
      total(vencidas, 'vencida', 'vencidas') +
        ' / ' +
        paraHoy.length +
        ' para hoy',
      derecha,
      70,
      { align: 'right' },
    );
    y = 81;
    if (pagina === 1 && filas.length) {
      const h = 10 + filas.length * 15;
      pdf.setFillColor('#F8F2E9').rect(margen, y, ancho, h, 'F');
      pdf.setFillColor(ocre).rect(margen, y, 3, h, 'F');
      filas.forEach(({ titulo, lista, detalle }, index) => {
        const linea = y + 15 + index * 15;
        estilo(9, true, rojo).text(titulo, margen + 9, linea);
        estilo(9);
        const refs: string[] = [];
        for (const ot of lista) {
          const ref = ajustar(detalle(ot), 325);
          if (pdf.getTextWidth([...refs, ref].join('  /  ')) > ancho - 162)
            break;
          refs.push(ref);
        }
        const mas = lista.length - refs.length;
        pdf.text(
          refs.join('  /  ') + (mas ? '  y ' + mas + ' más' : ''),
          margen + 91,
          linea,
        );
      });
      y += h + 7;
    }
    pdf.setFillColor(tinta).rect(margen, y, ancho, 24, 'F');
    estilo(9.1, true, '#FFFFFF');
    [
      'Entrega',
      'OT / Cant.',
      'Cliente / Ítem',
      'Estado',
      'Avance',
      'Vendedor / Paso',
    ].forEach((s, i) =>
      pdf.text(s, columnas[i], y + 15.5, {
        align: i === 4 ? 'center' : 'left',
      }),
    );
    y += 24;
  }
  // La altura real de cada fila se calcula con la tipografía de impresión.
  function medir(fila: Orden | Item) {
    const ot = 'numero' in fila;
    const tam = ot ? 9.2 : 8.6;
    const fuenteCelda = (i: number, color = tinta) =>
      estilo(
        [0, 1, 3, 5].includes(i) ? tam - 0.3 : tam,
        ot || (i === 3 && alerta(fila)),
        color,
      );
    const valores = [
      fecha(fila.entrega),
      ot ? fila.numero : fila.cantidad,
      ot ? fila.cliente : fila.nombre,
      fila.estado,
      avance(fila.avance),
      ot ? fila.vendedor : fila.paso,
    ];
    const anchos = [57, ot ? 74 : 63, ot ? 141 : 131, 79, 43, derecha - 456];
    const celdas = valores.map((valor, i) => {
      fuenteCelda(i);
      return pdf.splitTextToSize(limpiar(valor), anchos[i]) as string[];
    });
    const altoFila = (lineas: number) =>
      Math.max(ot ? 24 : 18, lineas * 10.5 + (ot ? 10 : 7));
    return {
      fila,
      celdas,
      fuenteCelda,
      altoFila,
      lineas: Math.max(...celdas.map((c) => c.length)),
    };
  }
  function dibujar(r: ReturnType<typeof medir>, desde = 0, n = r.lineas) {
    const { fila, celdas, fuenteCelda } = r;
    const ot = 'numero' in fila,
      h = r.altoFila(n);
    const tono = grupo(fila.entrega, hoy).color;
    if (ot) {
      fechasHoja.push(fecha(fila.entrega));
      pdf.setFillColor('#EAF0F3').rect(margen, y, ancho, h, 'F');
      pdf.setFillColor(tono).rect(margen, y, 3, h, 'F');
      if (fila.avance != null) {
        pdf.setFillColor('#B7C9D1').rect(403, y + h / 2 + 5, 34, 2, 'F');
        pdf
          .setFillColor(verde)
          .rect(403, y + h / 2 + 5, (34 * fila.avance) / 100, 2, 'F');
      }
    } else {
      const centro = y + h / 2;
      pdf
        .setDrawColor(gris)
        .setLineWidth(0.55)
        .rect(91, centro - 3, 6.5, 6.5);
      pdf
        .line(169, centro - 3, 169, centro + 2)
        .line(169, centro + 2, 174, centro + 2);
    }
    celdas.forEach((celda, i) => {
      let color = ot || i === 2 || i === 3 ? tinta : gris;
      if (i === 0 && fila.entrega && fila.entrega <= hoy) color = tono;
      if (i === 3) {
        if (ot && fila.estado === 'En producción') color = azul;
        if (!ot && terminado(fila)) color = verde;
        if (!ot && alerta(fila)) color = rojo;
      }
      fuenteCelda(i, color);
      const x = columnas[i] + (!ot && i === 1 ? 11 : !ot && i === 2 ? 10 : 0);
      const lineas = celda.slice(desde, desde + n);
      const base =
        y +
        h / 2 +
        3 -
        (lineas.length - 1) * 5.25 -
        (ot && i === 4 && fila.avance != null ? 3 : 0);
      lineas.forEach((s, j) =>
        pdf.text(s, x, base + j * 10.5, { align: i === 4 ? 'center' : 'left' }),
      );
    });
    y += h;
    pdf.setDrawColor(separador).setLineWidth(0.5).line(margen, y, derecha, y);
  }

  iniciarHoja();
  for (const orden of ordenes) {
    const seccion = grupo(orden.entrega, hoy);
    const cabecera = medir(orden);
    const detalle = orden.items.map(medir);
    const hOT = cabecera.altoFila(cabecera.lineas);
    const completo =
      hOT + detalle.reduce((s, r) => s + r.altoFila(r.lineas), 0);
    const espacioHojaNueva = limite - 105 - 19;
    const primero = detalle[0];
    const minimo =
      hOT +
      (primero
        ? Math.min(primero.altoFila(primero.lineas), espacioHojaNueva - hOT)
        : 0);
    const necesario = completo <= espacioHojaNueva ? completo : minimo;
    if (
      y + necesario + (grupoVisible === seccion ? 0 : 19) > limite &&
      fechasHoja.length
    )
      iniciarHoja();
    function comenzarOrden(continua: boolean) {
      if (grupoVisible !== seccion) {
        estilo(9, true, seccion.color).text(seccion.titulo, margen + 4, y + 13);
        if (continua)
          estilo(8.5, true, gris).text(
            'Continuación de ' + orden.numero,
            derecha,
            y + 13,
            {
              align: 'right',
            },
          );
        y += 19;
        grupoVisible = seccion;
      }
      dibujar(cabecera);
    }
    comenzarOrden(false);
    for (const r of detalle) {
      let desde = 0;
      while (desde < r.lineas) {
        const faltan = r.lineas - desde;
        if (
          y + r.altoFila(faltan) > limite &&
          (r.altoFila(faltan) + hOT <= espacioHojaNueva ||
            y + r.altoFila(1) > limite)
        ) {
          iniciarHoja();
          comenzarOrden(true);
        }
        const n = Math.min(
          faltan,
          Math.max(1, Math.floor((limite - y - 7) / 10.5)),
        );
        dibujar(r, desde, n);
        desde += n;
      }
    }
    y += 4;
  }
  rangoHoja();
  for (let p = 1; p <= pagina; p++) {
    pdf.setPage(p);
    pdf
      .setDrawColor(gris)
      .setLineWidth(0.6)
      .line(margen, alto - 56, derecha, alto - 56);
    estilo(8.4, false, gris).text(
      'Cada subfila muestra la entrega del ítem, su cantidad y el paso actual o siguiente.',
      margen,
      alto - 43,
    );
    pdf.text(
      'El avance considera las operaciones completadas y sus tiempos estimados.',
      margen,
      alto - 31,
    );
    if (p === 1 && adelantadas.length)
      pdf.text(
        '¹ Ítems sin terminar con entrega hasta hoy, anterior a la de la OT o sin fecha general.',
        margen,
        alto - 19,
      );
    estilo(9, true).text('Hoja ' + p + ' de ' + pagina, derecha, alto - 32, {
      align: 'right',
    });
  }
  return Buffer.from(pdf.output('arraybuffer'));
}
