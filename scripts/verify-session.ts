/**
 * Checks the rules that decide whether a fish lives: `yarn verify:session`.
 * They are pure functions of timestamps, so no device is needed.
 */
import type { ActiveSession, ForegroundJudgment } from "@/features/session/types";
import { judgeColdStart, judgeForeground, wasLocked } from "@/features/session/utils/machine";
import { GRACE_MS } from "@/features/session/constants";

const MIN = 60_000;
const START = 1_800_000_000_000;
const END = START + 25 * MIN;

const session = (over: Partial<ActiveSession>): ActiveSession =>
  ({
    id: "s",
    speciesId: "molly",
    colorId: "gold",
    plannedMinutes: 25,
    startedAt: START,
    backgroundedAt: null,
    lockedAt: null,
    unlockedAt: null,
    ...over,
  }) as ActiveSession;

let failures = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${ok ? "" : ` got ${JSON.stringify(actual)}`}`);
}
const kind = (j: ForegroundJudgment) => j.kind;

const left = START + 5 * MIN;

check("never left, still running", kind(judgeForeground(session({}), START + MIN)), "continue");
check("never left, time is up", kind(judgeForeground(session({}), END)), "completed");
check(
  "back within grace is a close call",
  judgeForeground(session({ backgroundedAt: left }), left + GRACE_MS),
  { kind: "continue", clearBackgrounded: true, closeCall: true },
);
check(
  "back just past grace dies",
  kind(judgeForeground(session({ backgroundedAt: left }), left + GRACE_MS + 1)),
  "failed",
);
check(
  "left for good, back after the planned end, dies",
  kind(judgeForeground(session({ backgroundedAt: left }), END + MIN)),
  "failed",
);
check(
  "left seconds before the end: finished inside the grace period",
  kind(judgeForeground(session({ backgroundedAt: END - 5000 }), END + MIN)),
  "completed",
);
check(
  "locked at once, back later: alive and no scare",
  judgeForeground(session({ backgroundedAt: left, lockedAt: left + 100 }), left + 10 * MIN),
  { kind: "continue", clearBackgrounded: true, closeCall: false },
);
check(
  "lock reported just before the app state change still counts",
  wasLocked(session({ backgroundedAt: left, lockedAt: left - 500 })),
  true,
);
check(
  "iOS reports the lock about 10s late",
  kind(judgeForeground(session({ backgroundedAt: left, lockedAt: left + 10_500 }), left + 9 * MIN)),
  "continue",
);
check(
  "locked past the end completes",
  kind(judgeForeground(session({ backgroundedAt: left, lockedAt: left }), END + 60 * MIN)),
  "completed",
);
check(
  "went to another app, locked much later: dies",
  kind(
    judgeForeground(session({ backgroundedAt: left, lockedAt: left + 3 * MIN }), left + 4 * MIN),
  ),
  "failed",
);
check(
  "locked, unlocked, straight back: alive",
  kind(
    judgeForeground(
      session({ backgroundedAt: left, lockedAt: left, unlockedAt: left + 6 * MIN }),
      left + 6 * MIN + 800,
    ),
  ),
  "continue",
);
check(
  "locked, unlocked into another app: dies",
  kind(
    judgeForeground(
      session({ backgroundedAt: left, lockedAt: left, unlockedAt: left + 6 * MIN }),
      left + 9 * MIN,
    ),
  ),
  "failed",
);
check(
  "locked past the end, then unlocked into another app: already won",
  kind(
    judgeForeground(
      session({ backgroundedAt: left, lockedAt: left, unlockedAt: END + MIN }),
      END + 30 * MIN,
    ),
  ),
  "completed",
);
check(
  "a lock from an earlier absence doesn't cover this one",
  wasLocked(session({ backgroundedAt: left, lockedAt: left - MIN })),
  false,
);
check(
  "app killed while locked, reopened after the end",
  kind(judgeColdStart(session({ backgroundedAt: left, lockedAt: left }), END + MIN)),
  "completed",
);
check("crashed in the foreground", kind(judgeColdStart(session({}), left)), "failed");
check(
  "snapshot from a build without lock fields",
  kind(
    judgeForeground(
      session({ backgroundedAt: left, lockedAt: undefined, unlockedAt: undefined }),
      left + MIN,
    ),
  ),
  "failed",
);

console.log(failures ? `${failures} failed` : "All session checks passed.");
process.exit(failures ? 1 : 0);
