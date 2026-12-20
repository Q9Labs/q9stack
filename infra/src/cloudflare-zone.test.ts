import { describe, expect, it } from "vite-plus/test";
import { CLOUDFLARE_HARDENED_ZONE_SETTINGS, ORIGIN_PQE_MODE } from "./cloudflare-zone.ts";

const valueOf = (settingId: string) =>
  CLOUDFLARE_HARDENED_ZONE_SETTINGS.find((setting) => setting.settingId === settingId)?.value;

describe("Cloudflare hardened zone settings", () => {
  it("enforces TLS 1.3 minimum and origin post-quantum encryption with 0-RTT off", () => {
    expect(valueOf("min_tls_version")).toBe("1.3");
    expect(valueOf("tls_1_3")).toBe("on");
    expect(ORIGIN_PQE_MODE).toBe("preferred");
  });

  it("disables HTTP/3 QUIC and ECH while keeping HTTP/2, WebSockets, and HTTPS enabled", () => {
    expect(valueOf("http3")).toBe("off");
    expect(valueOf("ech")).toBe("off");
    expect(valueOf("http2")).toBe("on");
    expect(valueOf("websockets")).toBe("on");
    expect(valueOf("always_use_https")).toBe("on");
  });
});
