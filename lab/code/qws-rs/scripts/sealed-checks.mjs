// Are the host tests of qws-sealed awake? This script takes one check at a time out of a copy of src/lib.rs, runs the
// host tests, and expects at least one of them to fail. The source in the repository is not touched, and the copy is built
// in a folder of its own, so that no build without a check can be taken for the real one.
//   node qws-rs/scripts/sealed-checks.mjs            prints the list (about ten minutes on two cores)
//   node qws-rs/scripts/sealed-checks.mjs --write    also writes qws-rs/qws-sealed/checks.json
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));

/** [where, what the check does, the text, the text without the check] */
export const CHECKS = [
  ['record', 'the sender signed', 'if !sender.is_signer { return Err(SIGNER); }', ''],
  ['record', 'the key account is a key of this program', 'typed(key, id, KEY)?; typed(sig, id, SIG)?;', 'typed(sig, id, SIG)?;'],
  ['record', 'the signature account is a signature of this program', 'typed(key, id, KEY)?; typed(sig, id, SIG)?;', 'typed(key, id, KEY)?;'],
  ['record', 'the algorithm is the one of the registry', 'if k[8] != r.alg() { return Err(BAD_ALG); }', ''],
  ['record', 'the key hash is the one of the registry', 'if key_hash(k[8], &k[KEY_HEADER..]) != r.key_hash() { return Err(BAD_KEY); }', ''],
  ['record', 'the data has two bytes for k', 'if m.len() < 2 { return Err(BAD_LENGTH); }', ''],
  ['record', 'the data has exactly k proofs', 'if m.len() != 2 + 32 * n { return Err(BAD_LENGTH); }', 'if m.len() < 2 + 32 * n { return Err(BAD_LENGTH); }'],
  ['record', 'at least one proof', 'if n == 0 { return Err(EMPTY); }', ''],
  ['record', 'no proof twice in the batch', 'if new.windows(2).any(|w| w[0] == w[1]) { return Err(DUPLICATE); }', ''],
  ['record', 'no proof that the registry holds', 'if new.iter().any(|e| r.contains(e)) { return Err(REPLAY); }', ''],
  ['record', 'room for the whole batch', 'if r.len() + n > r.capacity() { return Err(FULL); }', 'if r.len() + n > r.capacity() + 1 { return Err(FULL); }'],
  ['record', 'the seal', 'verify_seal(r.alg(), &k[KEY_HEADER..], &sig.data.borrow()[DATA_HEADER..], &d2)?;', 'let _ = verify_seal(r.alg(), &k[KEY_HEADER..], &sig.data.borrow()[DATA_HEADER..], &d2);'],
  ['record', 'the sender is in D2', 'registry, &a, sender, &e, &k]', 'registry, &a, mint, &e, &k]'],
  ['record', 'the registry is in D2', 'program, mint, registry, &a', 'program, mint, mint, &a'],
  ['record', 'each block moves to its own place', 'hi = lo;', ''],
  ['create', 'the registry is a new account', 'fresh(reg, id)?;', ''],
  ['create', 'the key account is a key of this program', 'typed(key, id, KEY)?;\n    if !is_mint', 'if !is_mint'],
  ['create', 'exactly twelve bytes of data', 'if m.len() != 12 { return Err(BAD_LENGTH); }', 'if m.len() < 12 { return Err(BAD_LENGTH); }'],
  ['create', 'the mint', 'if !is_mint(mint.owner, &mint.data.borrow()) { return Err(BAD_MINT); }', ''],
  ['create', 'a mint of SPL Token has 82 bytes', 'if owner == &TOKEN { d.len() == 82 }', 'if owner == &TOKEN { d.len() >= 82 }'],
  ['create', 'a mint is initialized', 'shape && d[45] == 1', 'shape'],
  ['create', 'at least one place', 'if capacity == 0 || d.len()', 'if d.len()'],
  ['create', 'the key is ready', 'if k[9] != 1 { return Err(BAD_PREPARED); }', ''],
  ['open', 'the account is new', 'let [kind] = m else { return Err(BAD_LENGTH) };\n    fresh(a, id)?;', 'let [kind] = m else { return Err(BAD_LENGTH) };'],
  ['open', 'the opener signed', 'fresh(a, id)?;\n    if !opener.is_signer { return Err(SIGNER); }', 'fresh(a, id)?;'],
  ['open', 'the account has the size of its kind', 'if !fits { return Err(BAD_LENGTH); }', ''],
  ['open, create', 'a new account belongs to this program', 'if a.owner != id { return Err(BAD_OWNER); }\n    if !a.is_signer', 'if !a.is_signer'],
  ['open, create', 'a new account signs', 'if !a.is_signer { return Err(SIGNER); }', ''],
  ['open, create', 'a new account can hold a type', 'if d.len() < 8 { return Err(BAD_LENGTH); }', ''],
  ['open, create', 'a new account has no type yet', 'if d[..8] != [0; 8] { return Err(EXISTS); }', ''],
  ['write', 'the account belongs to this program', 'if a.owner != id { return Err(BAD_OWNER); }\n    if m.len() < 5', 'if m.len() < 5'],
  ['write', 'at least one byte', 'if m.len() < 5 { return Err(BAD_LENGTH); }', 'if m.len() < 4 { return Err(BAD_LENGTH); }'],
  ['write', 'the account can hold a type', 'if d.len() < 8 { return Err(BAD_TYPE); }', ''],
  ['write', 'an ML-DSA-44 key is not written', 't if t == KEY => return Err(BAD_PREPARED),', 't if t == KEY => (16, KEY_HEADER),'],
  ['write', 'the bytes stay inside the account', 'if to > d.len() { return Err(BAD_LENGTH); }', ''],
  ['write', 'a written key is not ready', 'if header == KEY_HEADER { d[9] = 0; }', ''],
  ['write, prepare', 'the signer is the opener', 'if !who.is_signer || d[at..at + 32] != who.key.to_bytes()', 'if !who.is_signer'],
  ['write, prepare', 'the opener signed', 'if !who.is_signer || d[at..at + 32]', 'if d[at..at + 32]'],
  ['prepare', 'the account is a key of this program', 'typed(key, id, KEY)?;\n    let mut d', 'let mut d'],
  ['prepare', 'no data for a Falcon-512 key', 'if !m.is_empty() { return Err(BAD_LENGTH); }', ''],
  ['prepare', 'the shape of a Falcon-512 key', 'Falcon512PreparedPubkey::<false>::try_from_slice(&d[KEY_HEADER..]).map_err(|_| BAD_PREPARED)?;', ''],
  ['prepare', 'the range is a range', 'if from > to || to >= POLYS { return Err(BAD_LENGTH); }', ''],
  ['prepare', 'the raw key is another account', 'if raw.key == key.key { return Err(BAD_TYPE); }', ''],
  ['prepare', 'the raw key is a raw key of this program', 'typed(raw, id, RAW)?;', ''],
  ['prepare', 'a ready key is not prepared again', 'if d[9] == 1 || (done', 'if (done'],
  ['prepare', 'all parts come from one raw key', '(done != 0 && arr::<32>(&d, 48) != rh)', 'false'],
  ['prepare', 'ready only when all twenty parts are done', 'let last = done == ALL_DONE;', 'let last = true;'],
];
/** Checks that no test can miss, because the same fact is checked a second time or cannot arise through the program. */
export const TWICE = [
  ['record', 'the registry has the type of a registry', 'typed(reg, id, REG)', 'Registry::read looks at the type again; the owner is tested'],
  ['record', 'size and length of the registry', 'Registry::read', 'create and record keep them true; the reader itself has a test'],
  ['verify_seal', 'the prepared key has a valid shape', 'map_err(|_| BAD_PREPARED)', 'only a ready key gets into a registry, and its hash is compared first'],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = mkdtempSync(join(tmpdir(), 'sealed-checks-'));
  cpSync(at('../qws-sealed'), join(dir, 'qws-rs/qws-sealed'), { recursive: true, filter: (p) => !p.includes('/target') });
  cpSync(at('../../qws/qws007-vectors.json'), join(dir, 'qws/qws007-vectors.json'));
  const file = join(dir, 'qws-rs/qws-sealed/src/lib.rs'), src = readFileSync(file, 'utf8');
  const run = () => spawnSync('cargo', ['test', '--release', '--test', 'host'], { cwd: join(dir, 'qws-rs/qws-sealed'), encoding: 'utf8', env: { ...process.env, CARGO_TARGET_DIR: join(dir, 'target') }, maxBuffer: 1 << 26 });
  const failed = (o) => [...o.matchAll(/^test (\w+) \.\.\. FAILED/gm)].map((m) => m[1]);
  const whole = run();
  if (!/test result: ok\. \d+ passed; 0 failed/.test(whole.stdout)) { console.error(whole.stdout, whole.stderr); throw new Error('the tests do not pass on the whole program'); }
  const rows = [];
  for (const [where, check, a, b] of CHECKS) {
    if (src.split(a).length !== 2) throw new Error(`the text of "${check}" stands ${src.split(a).length - 1} times in lib.rs`);
    writeFileSync(file, src.replace(a, () => b));
    const r = run(), tests = failed(r.stdout);
    if (!/running \d+ tests/.test(r.stdout)) throw new Error(`"${check}": does not build without it\n${r.stderr.slice(-1500)}`);
    rows.push({ where, check, tests });
    console.log(`${tests.length ? 'seen    ' : 'NOT SEEN'} ${where} · ${check}${tests.length ? ` · ${tests.join(', ')}` : ''}`);
  }
  rmSync(dir, { recursive: true, force: true });
  const missed = rows.filter((r) => !r.tests.length);
  console.log(`${rows.length - missed.length} of ${rows.length} seen`);
  if (process.argv.includes('--write')) writeFileSync(at('../qws-sealed/checks.json'), JSON.stringify({ what: 'One check at a time taken out of qws-sealed/src/lib.rs; the host tests that failed without it. Script: qws-rs/scripts/sealed-checks.mjs', seen: rows.length - missed.length, of: rows.length, rows, twice: TWICE.map(([where, check, text, why]) => ({ where, check, why })) }, null, 1) + '\n');
  process.exitCode = missed.length ? 1 : 0;
}
