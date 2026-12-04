// QWS B2W: custody of a fact.
// A "fixed fact" is a property of a mint that no key can change any more.
// Input: a jsonParsed mint account, as getAccountInfo returns it. Read-only, no keys.
export const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

// Extensions that give someone a power over holders or over every transfer.
const POWER_EXTENSIONS = {
  permanentDelegate: 'can move or burn tokens from any account',
  transferHook: 'runs a program on every transfer',
  transferFeeConfig: 'takes a fee from every transfer',
  defaultAccountState: 'can create new accounts frozen',
  pausableConfig: 'can pause all transfers',
  mintCloseAuthority: 'can close the mint',
  confidentialTransferMint: 'encrypted balances (needs the ZK ElGamal proof program)',
};

export function readFacts(account) {
  if (!account || !account.data || !account.data.parsed) throw new Error('not a parsed account');
  const parsed = account.data.parsed;
  if (parsed.type !== 'mint') throw new Error('not a mint: ' + parsed.type);
  const info = parsed.info;
  const extensions = (info.extensions || []).map((e) => ({ name: e.extension, state: e.state || {} }));
  return {
    program: account.owner,
    programName: account.owner === TOKEN_PROGRAM ? 'SPL Token' : account.owner === TOKEN_2022_PROGRAM ? 'Token-2022' : 'unknown',
    supply: BigInt(info.supply),
    decimals: info.decimals,
    mintAuthority: info.mintAuthority ?? null,
    freezeAuthority: info.freezeAuthority ?? null,
    extensions,
  };
}

// Returns the list of powers someone still holds. Empty list = every listed property is a fixed fact.
export function powers(facts) {
  const out = [];
  if (facts.mintAuthority) out.push({ what: 'mintAuthority', meaning: 'can create new supply', holder: facts.mintAuthority });
  if (facts.freezeAuthority) out.push({ what: 'freezeAuthority', meaning: 'can freeze any holder account', holder: facts.freezeAuthority });
  for (const e of facts.extensions) {
    if (!(e.name in POWER_EXTENSIONS)) continue;
    const s = e.state;
    const holder = s.delegate || s.authority || s.withdrawWithheldAuthority || s.transferFeeConfigAuthority || s.programId || s.closeAuthority || null;
    out.push({ what: e.name, meaning: POWER_EXTENSIONS[e.name], holder });
  }
  return out;
}

export function fixedFacts(facts) {
  const list = [];
  if (!facts.mintAuthority) list.push('Supply can never grow: no mint authority.');
  if (!facts.freezeAuthority) list.push('No one can freeze a holder: no freeze authority.');
  if (facts.programName === 'SPL Token') list.push('Classic SPL Token program: no transfer hook, no transfer fee, no permanent delegate are possible.');
  return list;
}
