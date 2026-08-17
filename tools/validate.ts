// ─────────────────────────────────────────────────────────────
// BUILD-TIME LEVEL VALIDATOR (design §2, §35, §44)
// Runs the reachability oracle + structural checks across ALL 250 levels
// and FAILS the build if any level is unbeatable or malformed. Deterministic:
// the seed for a composed level is its number. Run with `npm run validate`.
//   --verbose  print a VALID line for every level, not just failures.
// ─────────────────────────────────────────────────────────────

import { dataFor, TOTAL_LEVELS } from '../src/game/registry';
import { portalReachable } from '../src/game/reach';
import type { LevelData } from '../src/core/types';

interface Report { level: number; seed: number; valid: boolean; reasons: string[] }

function validateLevel(n: number): Report {
  const reasons: string[] = [];
  let d: LevelData | null = null;
  try {
    d = dataFor(n);
  } catch (err) {
    return { level: n, seed: n, valid: false, reasons: [`threw: ${(err as Error).message}`] };
  }

  const rows = d.grid;
  const width = rows[0]?.length ?? 0;
  if (rows.length === 0 || width === 0) reasons.push('empty grid');
  if (rows.some((r) => r.length !== width)) reasons.push('ragged grid (rows differ in length)');

  const flat = rows.join('');
  const spawns = (flat.match(/P/g) ?? []).length;
  const portals = (flat.match(/E/g) ?? []).length;
  if (spawns !== 1) reasons.push(`spawn count ${spawns} (want 1)`);
  if (portals !== 1) reasons.push(`portal count ${portals} (want 1)`);

  // The core fairness gate: the exit must be physically reachable from spawn,
  // accounting for dynamic footing and gravity flips. Levels whose real route
  // needs a switch/door/teleporter (routing the oracle can't trace) use the
  // lenient check; everything else uses the STRICT check, where a bottomless
  // pit is NOT walkable — so the composer can never hide unfairness behind the
  // old "walk the pit floor" heuristic (fairness audit 2026-08-17).
  const unmodeledRouting =
    (d.switches?.length ?? 0) > 0 ||
    (d.teleporters?.length ?? 0) > 0 ||
    (d.dynamics ?? []).some((x) => x.type === 'door');
  if (spawns === 1 && portals === 1 && !portalReachable(d, !unmodeledRouting)) {
    reasons.push(unmodeledRouting ? 'portal UNREACHABLE' : 'portal UNREACHABLE (strict/void)');
  }

  return { level: n, seed: n, valid: reasons.length === 0, reasons };
}

const verbose = process.argv.includes('--verbose');
const failures: Report[] = [];
const t0 = Date.now();

for (let n = 1; n <= TOTAL_LEVELS; n++) {
  const r = validateLevel(n);
  if (!r.valid) failures.push(r);
  if (verbose) {
    const tag = r.valid ? 'VALID  ' : 'INVALID';
    console.log(`L${String(n).padStart(3)}  seed=${String(n).padStart(3)}  ${tag}  ${r.reasons.join('; ')}`);
  }
}

const ms = Date.now() - t0;
if (failures.length === 0) {
  console.log(`\n✅ all ${TOTAL_LEVELS} levels valid & beatable (${ms}ms)`);
  process.exit(0);
} else {
  console.error(`\n❌ ${failures.length}/${TOTAL_LEVELS} levels FAILED validation:`);
  for (const f of failures) {
    console.error(`  L${String(f.level).padStart(3)} (seed ${f.seed}): ${f.reasons.join('; ')}`);
  }
  process.exit(1);
}
