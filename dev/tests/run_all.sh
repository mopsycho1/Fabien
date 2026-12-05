#!/usr/bin/env bash
# Runs the full test suite with the right settings and prints only the
# failures and a final count. Usage (from anywhere):  bash dev/tests/run_all.sh
# It starts the picture server itself, bundles the code, then runs every test.
#
# Several tests run side by side (roadmap 18.5). Settings, all optional:
#   JOBS=4            how many tests run at once (JOBS=1 = one after another)
#   CAVERN=classic    the cavern tests run on Hidden Cavern: Classic (11.13; default Layered)
#   LOG=last_run.txt  where the per-test results go: one "PASS name seconds"
#                     or "FAIL name seconds" line per test, sorted by name
# A test that fails is run once more on its own at the end. If it passes then,
# it is counted as passed but listed as SHAKY so it does not hide.
# To check the suite is steady, run it 3 times: bash dev/tests/steady.sh

cd "$(dirname "$0")" || exit 1
JOBS=${JOBS:-4}
LOG=${LOG:-last_run.txt}
START=$(date +%s)

node serve.cjs >/dev/null 2>&1 &
SERVER=$!
disown $SERVER # no "Terminated" line when it is stopped at the end
RESULTS=$(mktemp -d)
trap 'kill $SERVER 2>/dev/null; rm -rf "$RESULTS"' EXIT
sleep 2

if ! bash bundle.sh >/dev/null 2>&1; then
  echo "BUNDLE FAILED: run bash bundle.sh by hand to see why"
  exit 1
fi

# The tests that are not n*.cjs (the same list CLAUDE.md used to give).
EXTRA="ruler nov6b notes27 notes27b poison echo signatures gaha three archer sage-l approach speed duel-rules duel-scene terrain engage-scene tap-behind tap-circles tap-acted story-smoke rotate"

# settings_for <name>: the map and bench settings a test needs (most need none).
# n39 and n41 to n45 need the cavern map (see CLAUDE.md).
settings_for() {
  case $1 in
    n39) echo "FABIEN_MAP=cavern FABIEN_BENCH=e1" ;;
    n41|n42|n43|n44|n45|n53|n54|n56|n58|n59|n64|n65|n66|n67|n68|n69|n70|n71|n72|n75|n76|n77|n78|n79|n81|n82|n84|n85|n91|n105|n145|n146|n147|n148) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;;
    n50|n51) echo "FABIEN_BENCH=" ;;
    n86|n87|n89|n90|n93|n94|n100|n101|n102|n103|n104) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # the two kings (Phase 10)
    n95) echo 'FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1 FABIEN_SIDES={"e5":"hero"}' ;; # Gadara on the heroes' side (10.38); no quotes round the JSON: the word splitting would keep them
    n98) echo 'FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_SIDES={"h4":"enemy"}' ;; # Kofi on the enemy side (1.78)
    n62) echo "FABIEN_MAP=cavern" ;; # the map's own line-up: 4 against 4
    n106) echo 'FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_SIDES={"e3":"hero"}' ;; # the archer's kit, on the heroes' side (Batch 7)
    n107) echo 'FABIEN_MAP=cavern FABIEN_KINGS=1 FABIEN_BENCH=h4,e1 FABIEN_SIDES={"e5":"hero","h5":"enemy"}' ;; # Gadara's menu as a player (10.51)
    n108|n109|n110) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Sudeen, Rabdul, the Bull (Batch 7)
    n111|n112|n113|n114|n115) echo "FABIEN_MAP=cavern FABIEN_KINGS=1 FABIEN_BENCH=h4,e1" ;; # item bags for everyone, part 1 bugs of 22 Nov (the kings on the board)
    n116) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_BENCH=h4,e1" ;; # Leol and the Thief (19.1, 19.2)
    n142) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_BENCH=h4,e1" ;; # the Songstress (19.10)
    n143) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_KINGS=1 FABIEN_BENCH=" ;; # every fighter starts facing the other side (1.131)
    n144) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_BENCH=e1" ;; # spirits, traps and smoke follow a camera turn (1.140); Detection high ground (19.12)
    n117) echo "FABIEN_MAP=cavern FABIEN_KINGS=1 FABIEN_BENCH=h4,e1" ;;
    n118) echo "FABIEN_MAP=cavern FABIEN_BENCH=h4,e1" ;; # Graphics 2.0 step 1 (26 Nov: 1.111, 18.56 to 18.61)
    n121) echo "FABIEN_MAP=cavern FABIEN_BENCH=h4" ;; # 27 Nov fixes (1.116 to 1.124)
    n123) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_KINGS=1 FABIEN_BENCH=" ;; # the 27 Nov freeze: a fighter falling in its own turn
    n124) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # Kofi's Call Spirit (13.72); Claim from nature removed (10.56)
    n126) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # spirits finished: struck by anyone, the AI weighs them, the clash take-over, the save (28 Nov)
    n127) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # Call Spirit as an event: the summon show, the fade, the wait (6.99)
    n128) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Kofi's Renewal, his own spell again (13.82)
    n129) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # Gadara's masks easier to fill (10.55)
    n130) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # Alagara's Claim from spirits (10.56)
    n131) echo 'FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1 FABIEN_SIDES={"e5":"hero"}' ;; # a player casts Shadow Passage; the greyed Spells group opens (10.57)
    n132) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # no turn stops after a cast: taps, camera, slow frames, hidden page, the freeze safety net (1.129)
    n133) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: the clash GIF loops for the whole clash (20.1)
    n134) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: the clash takes the stage (20.2)
    n135) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: living poses and the tug of war (20.3, 20.4)
    n136) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: every beat lands (20.5)
    n137) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: tells, honest by play style, bluffs (20.6)
    n138) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # Clash 2.0: signature finishers in slow motion (20.7)
    n139) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: Assist, the double strike, the AI assists (20.8)
    n140) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash 2.0: the drum rhythm and the heartbeat (20.9)
    n141) echo "FABIEN_MAP=cavern FABIEN_BENCH=" ;; # Clash timing: the closing ring and the Perfect bonus (20.10)
    n125) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_BENCH=" ;; # the Thief's Steal (19.11)
    n122) echo "FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1" ;; # Gadara the tank, Shadow Step and Shadow Passage (10.53)
    n119|n120) echo "FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_KINGS=1 FABIEN_BENCH=" ;; # part 0 bugs 26 Nov: Sudeen walks after each skill, everyone back in his stance
  esac
}

# run_test <name>: runs one test and writes "PASS|FAIL name seconds" to
# $RESULTS/<name>, with its FAIL lines in $RESULTS/<name>.why
run_test() {
  local name=$1 t0 out word
  t0=$(date +%s)
  # env -u clears the cavern settings so plain tests always get the old map
  # shellcheck disable=SC2046
  local set; set=$(settings_for "$name")
  # CAVERN=classic runs every Hidden Cavern test on "Hidden Cavern: Classic" instead of Layered (11.13)
  if [ -n "$CAVERN" ]; then set=${set//FABIEN_MAP=cavern/FABIEN_MAP=$CAVERN}; fi
  out=$(env -u FABIEN_MAP -u FABIEN_BENCH $set timeout 300 node "$name.cjs" 2>&1)
  if echo "$out" | grep -q "ALL PASSED"; then word=PASS; else word=FAIL; fi
  echo "$word $name $(($(date +%s) - t0))" > "$RESULTS/$name"
  echo "$out" | grep "FAIL" | head -3 > "$RESULTS/$name.why"
}
export -f run_test settings_for
export RESULTS CAVERN

# sort -u: nov6b, notes27 and notes27b match n*.cjs too, and used to run twice
NAMES=$( (for f in n*.cjs; do echo "${f%.cjs}"; done; for n in $EXTRA; do echo "$n"; done) | sort -u)
echo "$NAMES" | xargs -P "$JOBS" -I{} bash -c 'run_test {}'

# Second chance, alone, for anything that failed (tells shaky from broken)
shaky=""
for name in $NAMES; do
  if grep -q "^FAIL" "$RESULTS/$name"; then
    cp "$RESULTS/$name.why" "$RESULTS/$name.why1"
    run_test "$name"
    if grep -q "^PASS" "$RESULTS/$name"; then
      shaky="$shaky $name"
      echo "SHAKY $name (failed beside other tests, passed alone)"
      head -3 "$RESULTS/$name.why1"
    fi
  fi
done

# The browser check (15 Nov): plays real turns by real clicks and taps on desktop and phone
# (dev/browser/turn_clicks.cjs). The unit tests above call the game's code directly, so they
# passed while no mouse click on the menu did anything. It builds the game and starts its own
# preview on port 4174 (so a preview you have open on 4173 is left alone).
browser_test() {
  local t0 out word
  t0=$(date +%s)
  if ! (cd ../.. && npx vite build >/dev/null 2>&1); then
    echo "FAIL turn_clicks 0" > "$RESULTS/turn_clicks"; echo "FAIL the game did not build (npx vite build)" > "$RESULTS/turn_clicks.why"; return
  fi
  (cd ../.. && npx vite preview --port 4174 --strictPort >/dev/null 2>&1) &
  local PREVIEW=$!
  disown $PREVIEW # no "Terminated" line when it is stopped
  sleep 3
  out=$(cd ../.. && PORT=4174 timeout 400 node dev/browser/turn_clicks.cjs both 2>&1)
  pkill -f "vite preview --port 4174" 2>/dev/null; kill $PREVIEW 2>/dev/null
  if echo "$out" | grep -q "ALL PASSED"; then word=PASS; else word=FAIL; fi
  echo "$word turn_clicks $(($(date +%s) - t0))" > "$RESULTS/turn_clicks"
  echo "$out" | grep "FAIL" | head -3 > "$RESULTS/turn_clicks.why"
}
browser_test
NAMES=$(printf '%s\nturn_clicks' "$NAMES")

pass=0
fail=0
: > "$LOG"
for name in $(echo "$NAMES" | sort); do
  cat "$RESULTS/$name" >> "$LOG"
  if grep -q "^PASS" "$RESULTS/$name"; then
    pass=$((pass + 1))
  else
    fail=$((fail + 1))
    echo "FAIL $name"
    cat "$RESULTS/$name.why"
  fi
done
for name in $shaky; do echo "SHAKY $name" >> "$LOG"; done

echo "Passed $pass of $((pass + fail)) tests, $fail failed, in $(($(date +%s) - START)) seconds"
[ "$fail" -eq 0 ]
