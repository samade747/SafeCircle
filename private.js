import nacl from "tweetnacl";
const base = (a) => btoa(String.fromCharCode(...a));
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function pair(storage, key) {
  let raw = storage.getItem(key);
  if (!raw) {
    raw = base(nacl.box.keyPair().secretKey);
    storage.setItem(key, raw);
  }
  const keys = nacl.box.keyPair.fromSecretKey(bytes(raw));
  return { key: base(keys.publicKey), secret: keys.secretKey };
}
export function seal(pos, peers, secret) {
  const boxes = {};
  for (const [k, pk] of Object.entries(peers)) {
    const nonce = nacl.randomBytes(nacl.box.nonceLength);
    const message = new TextEncoder().encode(JSON.stringify(pos));
    boxes[k] =
      base(nonce) + "." + base(nacl.box(message, nonce, bytes(pk), secret));
  }
  return boxes;
}
export function unseal(data, pk, secret) {
  try {
    const [n, b] = data.split(".");
    const plain = nacl.box.open(bytes(b), bytes(n), bytes(pk), secret);
    if (plain) {
      let p = JSON.parse(new TextDecoder().decode(plain));
      if (
        [p.lat, p.lng, p.accuracy, p.at].every(Number.isFinite) &&
        Math.abs(p.lat) <= 90 &&
        Math.abs(p.lng) <= 180 &&
        p.accuracy >= 0
      )
        return p;
    }
  } catch {}
}
