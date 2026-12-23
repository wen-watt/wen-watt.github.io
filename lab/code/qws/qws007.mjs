// QWS-007, version 2: the digest, the entry, the key hash and the next-registry proof, written from the
// specification with node:crypto only. It shares no code with the Rust program (qws-rs/qws-sealed).
import { createHash } from 'node:crypto';
const sha = (...parts) => { const h = createHash('sha256'); for (const p of parts) h.update(p); return h.digest(); };
const hex = (s) => { const b = Buffer.from(s, 'hex'); if (b.length !== 32 || s.length !== 64) throw new Error('32 bytes in hex expected'); return b; };
const u16le = (n) => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; };
const u32le = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const u32be = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const u64le = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
const t = (s) => Buffer.from(s, 'utf8');

export const digest = ({ program, mint, registry, algorithm, sender, epoch, proofs }) => sha(t('QWS-007/batch/v0'),
  hex(program), hex(mint), hex(registry), Buffer.from([algorithm]), hex(sender), u64le(epoch), u16le(proofs.length), ...proofs.map(hex)).toString('hex');
export const entry = ({ proof, mint, epoch }) => sha(...[t('QWS-007/entry/v0'), hex(proof), hex(mint), u64le(epoch)].flatMap((f) => [u32be(f.length), f])).toString('hex');
export const keyHash = (algorithm, prepared) => sha(t('QWS-007/key/v0'), Buffer.from([algorithm]), prepared).toString('hex');
/** entries: sorted, as they stand in the old registry before this proof is recorded. */
export const nextProof = (old, next, entries) => sha(t('QWS-007/next/v0'), hex(old), hex(next), u32le(entries.length), ...entries.map(hex)).toString('hex');

/** The byte layout of the vectors, field by field. A field that is added, moved or widened is a new version with vectors of its own.
 *  The program on devnet is locked, so it speaks layout 0 for good. */
export const LAYOUT = {
  version: 0,
  digest: { fields: [['domain', 'text', 'QWS-007/batch/v0'], ['program', 'bytes32'], ['mint', 'bytes32'], ['registry', 'bytes32'], ['algorithm', 'u8'], ['sender', 'bytes32'], ['epoch', 'u64le'], ['count', 'u16le'], ['proofs', 'bytes32[]']] },
  entry: { lengthBefore: 'u32be', fields: [['domain', 'text', 'QWS-007/entry/v0'], ['proof', 'bytes32'], ['mint', 'bytes32'], ['epoch', 'u64le']] },
  keyHash: { fields: [['domain', 'text', 'QWS-007/key/v0'], ['algorithm', 'u8'], ['keySample', 'bytes']] },
  nextProof: { fields: [['domain', 'text', 'QWS-007/next/v0'], ['registry', 'bytes32'], ['next', 'bytes32'], ['count', 'u32le'], ['sortedEntries', 'bytes32[]']] },
};

/** The first bytes of the vectors file, at a fixed place: a reader of version 0 compares them before it parses anything, and refuses another version there. */
export const VECTORS_HEAD = '{"format":"QWS-007/vectors/v0",\n';
export const readVectors = (file) => {
  if (!Buffer.from(file).subarray(0, VECTORS_HEAD.length).equals(Buffer.from(VECTORS_HEAD))) throw new Error('not a vectors file of version 0');
  return JSON.parse(file);
};

/** Read a version 2 registry account. Throws on anything that is not exactly the layout of the specification. */
export const readRegistry = (data) => {
  const d = Buffer.from(data);
  if (d.length < 89 || d.subarray(0, 8).toString('latin1') !== 'QWS7REG1') throw new Error('not a version 2 registry');
  const capacity = d.readUInt32LE(8), length = d.readUInt32LE(12);
  if (!capacity || d.length !== 89 + 32 * capacity || length > capacity) throw new Error('wrong size');
  const entries = Array.from({ length }, (_, i) => d.subarray(89 + 32 * i, 121 + 32 * i).toString('hex'));
  if (entries.some((e, i) => i && entries[i - 1] >= e)) throw new Error('not sorted, or an entry twice');
  return { capacity, length, mint: d.subarray(16, 48).toString('hex'), algorithm: d[48], keyHash: d.subarray(49, 81).toString('hex'), epoch: d.readBigUInt64LE(81), entries };
};

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv[2] === '--write') {
  const { writeFileSync } = await import('node:fs');
  const b = (n) => Buffer.alloc(32, n).toString('hex'), h = (s) => createHash('sha256').update(s).digest('hex');
  const make = (algorithm, epoch, k) => {
    const c = { program: h('program'), mint: h('mint'), registry: h('registry'), next: h('next'), algorithm, sender: h('sender'), epoch: String(epoch), keySample: b(7), proofs: Array.from({ length: k }, (_, i) => h(`proof ${i}`)) };
    const entries = c.proofs.map((proof) => entry({ proof, mint: c.mint, epoch }));
    return { ...c, digest: digest(c), entries, keyHash: keyHash(algorithm, hex(c.keySample)), nextProof: nextProof(c.registry, c.next, [...entries].sort()) };
  };
  const out = { note: 'QWS-007 version 2 test vectors. All byte strings in hex, 32 bytes each; epoch is a decimal u64. keyHash is taken over keySample as if it were the prepared key. Each hash is SHA-256 over the fields of its layout, in this order.', layout: LAYOUT, cases: [make(1, 1n, 1), make(1, 2027n, 28), make(2, 18446744073709551615n, 3), make(2, 2027n, 28)] };
  writeFileSync(new URL('./qws007-vectors.json', import.meta.url), VECTORS_HEAD + JSON.stringify(out, null, 1).slice(2) + '\n');
}
