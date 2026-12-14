/** Los cobros de una OT nueva todavía no se registraron. Comparar en unidades
 * mínimas de la moneda para que 0,1 + 0,2 no produzca un excedente ficticio. */
export function pagosPrevistos(
  total: number,
  cobros: readonly { payload: { montoBruto: number } }[],
  decimales: number,
) {
  const escala = 10 ** decimales;
  const suma = cobros.reduce(
    (s, c) => s + Math.round(c.payload.montoBruto * escala),
    0,
  );
  const diferencia = Math.round(total * escala) - suma;
  return {
    cargado: suma / escala,
    saldo: Math.max(0, diferencia) / escala,
    excedente: Math.max(0, -diferencia) / escala,
  };
}

// La emisión puede navegar a otra ficha. Sólo se recuerda la cantidad de
// operaciones a revisar en esta pestaña, nunca datos de métodos ni importes.
export function recordarCobrosARevisar(ordenId: string, cantidad: number) {
  try {
    const clave = "ot:cobros-a-revisar:" + ordenId;
    if (cantidad) sessionStorage.setItem(clave, String(cantidad));
    else sessionStorage.removeItem(clave);
  } catch {
    /* El aviso de emisión sigue disponible si el navegador bloquea storage. */
  }
}

export function cobrosARevisar(ordenId: string) {
  try {
    return (
      Number(sessionStorage.getItem("ot:cobros-a-revisar:" + ordenId)) || 0
    );
  } catch {
    return 0;
  }
}
