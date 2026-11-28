import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { env } from "./env";

/** 192-bit random token, URL-safe. */
export function newToken() {
  return randomBytes(24).toString("base64url");
}

/** Tokens are stored only as keyed hashes (HMAC with a server pepper). */
export function hashToken(token: string) {
  return createHmac("sha256", env.pepper).update(token).digest("hex");
}

export function looksLikeToken(t: unknown): t is string {
  return typeof t === "string" && /^[A-Za-z0-9_-]{32}$/.test(t);
}

/*
 * The host must be able to re-share player links, but we store only hashes.
 * Each room has an X25519 keypair. Player tokens are sealed to the room's
 * public key (works on join, without the host present). The private key is
 * stored encrypted under a key derived from the host token, so only the host
 * link can unseal player links. A database leak alone reveals no working link.
 */
function aesKeyFrom(secret: string | Buffer, info: string) {
  return Buffer.from(hkdfSync("sha256", secret, "partyroom", info, 32));
}

function aesSeal(key: Buffer, plain: Buffer) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, ct, c.getAuthTag()]);
}

function aesOpen(key: Buffer, buf: Buffer) {
  const d = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(12, buf.length - 16)), d.final()]);
}

export function makeRoomKeys(hostToken: string) {
  const { publicKey, privateKey } = generateKeyPairSync("x25519");
  const pub = publicKey.export({ type: "spki", format: "der" }).toString("base64url");
  const priv = privateKey.export({ type: "pkcs8", format: "der" });
  const privEnc = aesSeal(aesKeyFrom(hostToken, "room-private-key-v1"), priv).toString("base64url");
  return { pub, privEnc };
}

export function sealToRoom(roomPub: string, playerToken: string) {
  const eph = generateKeyPairSync("x25519");
  const shared = diffieHellman({ privateKey: eph.privateKey, publicKey: createPublicKey({ key: Buffer.from(roomPub, "base64url"), format: "der", type: "spki" }) });
  const ephPub = eph.publicKey.export({ type: "spki", format: "der" });
  const sealed = aesSeal(aesKeyFrom(shared, "player-link-v1"), Buffer.from(playerToken, "utf8"));
  return Buffer.concat([Buffer.from([ephPub.length]), ephPub, sealed]).toString("base64url");
}

/** Returns a function that unseals player links, given the host token. */
export function hostUnsealer(hostToken: string, privEnc: string) {
  const der = aesOpen(aesKeyFrom(hostToken, "room-private-key-v1"), Buffer.from(privEnc, "base64url"));
  const privateKey = createPrivateKey({ key: der, format: "der", type: "pkcs8" });
  return (sealedB64: string) => {
    const buf = Buffer.from(sealedB64, "base64url");
    const n = buf[0];
    const ephPub = createPublicKey({ key: buf.subarray(1, 1 + n), format: "der", type: "spki" });
    const shared = diffieHellman({ privateKey, publicKey: ephPub });
    return aesOpen(aesKeyFrom(shared, "player-link-v1"), buf.subarray(1 + n)).toString("utf8");
  };
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
