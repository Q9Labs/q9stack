/**
 * Hardened Cloudflare zone defaults enforced by Alchemy on every deployment:
 * - Post-quantum transport: `min_tls_version: "1.3"` + `tls_1_3: "on"` enables Cloudflare's
 *   hybrid X25519MLKEM768 key exchange while keeping 0-RTT disabled (setting `"zrt"` turns 0-RTT on).
 * - Origin post-quantum encryption: `ORIGIN_PQE_MODE = "preferred"` negotiates PQ key agreement
 *   between Cloudflare's edge and the origin whenever supported.
 * - PTCL and restrictive corporate firewall reliability: `http3: "off"` avoids UDP/443 QUIC
 *   blackholing stalls, and `ech: "off"` avoids SNI-inspecting middleboxes dropping TLS handshakes.
 */
interface ZoneSettingSpec {
  readonly id: string;
  readonly settingId:
    | "min_tls_version"
    | "tls_1_3"
    | "http3"
    | "ech"
    | "http2"
    | "websockets"
    | "always_use_https"
    | "automatic_https_rewrites";
  readonly value: string;
}

export const ORIGIN_PQE_MODE = "preferred" as const;

export const CLOUDFLARE_HARDENED_ZONE_SETTINGS: ReadonlyArray<ZoneSettingSpec> = [
  { id: "MinTls13", settingId: "min_tls_version", value: "1.3" },
  { id: "Tls13NoZeroRtt", settingId: "tls_1_3", value: "on" },
  { id: "DisableHttp3Quic", settingId: "http3", value: "off" },
  { id: "DisableEch", settingId: "ech", value: "off" },
  { id: "EnableHttp2", settingId: "http2", value: "on" },
  { id: "EnableWebSockets", settingId: "websockets", value: "on" },
  { id: "AlwaysUseHttps", settingId: "always_use_https", value: "on" },
  { id: "AutomaticHttpsRewrites", settingId: "automatic_https_rewrites", value: "on" },
];
