import { describe, it, expect } from "vitest";
import { pagosPrevistos } from "./pagos-previstos";

describe("pagos al emitir una orden", () => {
  const cobro = (montoBruto: number) => ({ payload: { montoBruto } });
  it("recalcula saldo y excedente cuando cambia el precio", () => {
    const cobros = [cobro(700), cobro(300)];
    expect(pagosPrevistos(1200, cobros, 2)).toEqual({
      cargado: 1000,
      saldo: 200,
      excedente: 0,
    });
    expect(pagosPrevistos(999.99, cobros, 2).excedente).toBe(0.01);
    expect(pagosPrevistos(0, cobros, 2).excedente).toBe(1000);
  });
  it("respeta la precisión de la moneda", () => {
    expect(pagosPrevistos(0.3, [cobro(0.1), cobro(0.2)], 2).excedente).toBe(0);
    expect(pagosPrevistos(900, [cobro(900.1)], 0).excedente).toBe(0);
  });
});
