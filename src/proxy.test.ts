import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";
import { SESSION_COOKIE_NAME } from "@/lib/session";

// Sólo prueba el ruteo del proxy; los guards del API verifican la firma real.
function request(path: string, tipo?: "empresa" | "plataforma" | "vencida") {
  const payload = {
    plat: tipo === "plataforma",
    exp: tipo === "vencida" ? 1 : Math.floor(Date.now() / 1000) + 3600,
  };
  const cookie = tipo
    ? `${SESSION_COOKIE_NAME}=prueba.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.prueba`
    : "";
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: { cookie },
  });
}

describe("carcasa pública de TV", () => {
  it.each([undefined, "empresa", "plataforma", "vencida"] as const)("abre sólo la ruta exacta con sesión %s", tipo => {
    expect(proxy(request("/pantalla/produccion", tipo)).headers.get("x-middleware-next")).toBe("1");
  });
  it("mantiene privada la gestión y las rutas con prefijos parecidos", () => {
    for (const path of ["/produccion/pantallas", "/pantalla/produccion/privado", "/pantalla/produccion-admin"]) {
      expect(proxy(request(path)).headers.get("location")).toBe("http://localhost:3000/login");
    }
  });
});

describe("enlaces de invitación", () => {
  it.each([undefined, "empresa", "plataforma", "vencida"] as const)(
    "permite validar el enlace con sesión %s",
    (tipo) => {
      const response = proxy(request("/aceptar-invitacion?token=prueba", tipo));
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("x-middleware-next")).toBe("1");
    },
  );
  it("conserva el acceso privado y no abre rutas con prefijos parecidos", () => {
    expect(
      proxy(request("/aceptar-invitacion-admin")).headers.get("location"),
    ).toBe("http://localhost:3000/login");
    expect(proxy(request("/", "plataforma")).headers.get("location")).toBe(
      "http://localhost:3000/plataforma",
    );
  });
});

describe("documentos legales públicos", () => {
  it.each([undefined, "empresa", "plataforma", "vencida"] as const)(
    "permite acceder a los documentos con sesión %s",
    (tipo) => {
      for (const path of [
        "/terminos",
        "/privacidad",
        "/eliminacion-de-datos",
      ]) {
        const response = proxy(request(path, tipo));
        expect(response.headers.get("location")).toBeNull();
        expect(response.headers.get("x-middleware-next")).toBe("1");
      }
    },
  );

  it("mantiene privadas las rutas con prefijos parecidos", () => {
    for (const path of [
      "/terminos-admin",
      "/privacidad-interna",
      "/eliminacion-de-datos-admin",
    ]) {
      expect(proxy(request(path)).headers.get("location")).toBe(
        "http://localhost:3000/login",
      );
    }
    expect(
      proxy(request("/registro/verificar?token=prueba")).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");
  });
});

describe("ícono de la aplicación", () => {
  it.each([undefined, "empresa", "plataforma", "vencida"] as const)(
    "entrega el SVG sin redirigir con sesión %s",
    (tipo) => {
      const response = proxy(request("/icon.svg?version=prueba", tipo));
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("x-middleware-next")).toBe("1");
    },
  );
});

describe("cambio de clave según la sesión", () => {
  it("lleva al staff al formulario de backoffice, sin abrir rutas de tenant", () => {
    expect(
      proxy(request("/cambiar-clave", "plataforma")).headers.get("location"),
    ).toBe("http://localhost:3000/backoffice/cambiar-clave");
    expect(
      proxy(request("/backoffice/cambiar-clave", "plataforma")).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");
    expect(
      proxy(request("/cambiar-clave-otra", "plataforma")).headers.get(
        "location",
      ),
    ).toBe("http://localhost:3000/plataforma");
  });
  it("conserva el formulario de empresa y exige sesión", () => {
    expect(
      proxy(request("/cambiar-clave", "empresa")).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");
    expect(proxy(request("/cambiar-clave")).headers.get("location")).toBe(
      "http://localhost:3000/login",
    );
  });
});

describe("recuperación de identidad", () => {
  it.each([undefined, "empresa", "plataforma", "vencida"] as const)("permite el enlace sin depender de una sesión %s", tipo => {
    expect(proxy(request("/recuperar-acceso", tipo)).headers.get("x-middleware-next")).toBe("1");
  });
  it("no abre rutas con un prefijo similar", () => {
    expect(proxy(request("/recuperar-acceso-admin")).headers.get("location")).toBe("http://localhost:3000/login");
  });
});

describe("registro público de clientes", () => {
  it.each([undefined, "empresa", "plataforma", "vencida"] as const)(
    "permite el enlace con sesión %s",
    (tipo) => {
      expect(
        proxy(request("/alta-cliente/TokenPublicoFicticio", tipo)).headers.get(
          "x-middleware-next",
        ),
      ).toBe("1");
    },
  );
  it("no abre prefijos parecidos ni la bandeja privada", () => {
    for (const path of [
      "/alta-cliente-admin/token",
      "/alta-cliente/token/admin",
      "/crm/clientes/solicitudes",
    ])
      expect(proxy(request(path)).headers.get("location")).toBe(
        "http://localhost:3000/login",
      );
  });
});

describe("formularios privados del panel de WhatsApp", () => {
  const id = "a".repeat(32);
  const ruta = "/panel-whatsapp?extensionId=" + id;
  it("sólo autoriza incrustar la ruta exacta desde el ID configurado con sesión de empresa", () => {
    const anterior = process.env.GRAFO_WHATSAPP_EXTENSION_IDS;
    try {
      const politica = (path:string, sesion?: "empresa"|"plataforma") => proxy(request(path,sesion)).headers.get("content-security-policy");
      delete process.env.GRAFO_WHATSAPP_EXTENSION_IDS;
      expect(politica(ruta, "empresa")).toBeNull();
      process.env.GRAFO_WHATSAPP_EXTENSION_IDS = id;
      expect(politica(ruta,"empresa")).toBe("frame-ancestors chrome-extension://" + id + "; base-uri 'self'; form-action 'self'");
      for(const path of ["/?extensionId="+id,"/panel-whatsapp/otro?extensionId="+id, ruta+"b",ruta+"&extensionId="+id,"/panel-whatsapp?extensionId="+"b".repeat(32),"/api/backend/chrome-whatsapp/contexto?extensionId="+id])
        expect(politica(path,"empresa")).toBeNull();
      expect(politica(ruta)).toBeNull();
      expect(politica(ruta, "plataforma")).toBeNull();
    } finally {
      if(anterior===undefined)delete process.env.GRAFO_WHATSAPP_EXTENSION_IDS;
      else process.env.GRAFO_WHATSAPP_EXTENSION_IDS=anterior;
    }
  });
});
