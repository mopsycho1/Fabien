import { isInsideGrid, stepUp, stepCost } from './grid.js';
import terrain from './data/terrain.json';

// Works out every tile a unit can walk to.
//
// startCol, startRow : where the unit is now
// moveRange          : how many steps it can take (one step = one tile up,
//                      down, left or right, no diagonals)
// isBlocked          : a function we are given. isBlocked(col, row) says true
//                      if a tile cannot be walked on (another unit stands there).
// rules (optional)   : { climb, fly } from status.js moveRules(unit):
//                      climb = how many levels it can step up from one tile to
//                      the next (terrain.json "climbLimit"; stepping down is
//                      always fine); fly = it may pass over a blocked tile
//                      (but not stop on it). Layra under Swiftness flies.
//
// Slopes (roadmap 12.1, 12.2): the climb of a step is measured where the two tiles meet
// (grid.js stepUp), so walking up a ramp is no climb. On a map with "jumpCost" (the layered
// cavern) a step that jumps up a whole level costs that many steps; a half step or a ramp
// costs 1. A flier pays 1 for every step.
//
// It returns a list like [{ col: 3, row: 5 }, { col: 2, row: 6 }, ...]
// It does NOT include the tile the unit is already standing on.
export function getReachableTiles(startCol, startRow, moveRange, isBlocked, rules = {}) {
  const { cost } = walkCosts(startCol, startRow, moveRange, isBlocked, rules);
  const reachable = [];
  for (const key of cost.keys()) {
    if (key === startCol + ',' + startRow) continue;
    const [col, row] = key.split(',').map(Number);
    if (!isBlocked(col, row)) reachable.push({ col, row }); // a flier passes over, but can't stop there
  }
  return reachable;
}

// What a walk to every tile in reach costs, the cheapest way (a small Dijkstra search: the
// cheapest tile found so far is looked at next). Returns { cost, cameFrom } maps keyed "col,row".
function walkCosts(startCol, startRow, moveRange, isBlocked, rules, dest = null) {
  const climb = rules.climb ?? terrain.climbLimit ?? Infinity;
  const startKey = startCol + ',' + startRow;
  const cost = new Map([[startKey, 0]]);
  const cameFrom = new Map([[startKey, null]]);
  const open = [{ col: startCol, row: startRow, c: 0 }];
  const done = new Set();
  while (open.length > 0) {
    // the cheapest open tile (ties: the one found first, so straight paths stay as before)
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].c < open[bi].c) bi = i;
    const tile = open.splice(bi, 1)[0];
    const tkey = tile.col + ',' + tile.row;
    if (done.has(tkey)) continue;
    done.add(tkey);
    // a flier may cross a blocked tile, but a walk never goes on from the tile it ends on
    if (tkey !== startKey && isBlocked(tile.col, tile.row) && !rules.fly) continue;
    for (const [dCol, dRow] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const col = tile.col + dCol;
      const row = tile.row + dRow;
      const key = col + ',' + row;
      if (!isInsideGrid(col, row) || done.has(key)) continue;
      if (stepUp(tile, { col, row }) > climb + 1e-6) continue; // too high a step up
      const isDest = dest === key;
      // something is in the way (a flier passes over units, never lands on one)
      if (isBlocked(col, row) && (!rules.fly || isDest)) continue;
      const c = tile.c + (rules.fly ? 1 : stepCost(tile, { col, row }));
      if (c > moveRange) continue;
      if (cost.has(key) && cost.get(key) <= c) continue;
      cost.set(key, c);
      cameFrom.set(key, tkey);
      open.push({ col, row, c });
    }
  }
  return { cost, cameFrom };
}

// The steps a unit takes to reach a tile, one tile at a time, using the same
// rules as getReachableTiles. Returns a list of tiles from the first step to
// the destination, or [] if it cannot get there within moveRange.
export function getPath(startCol, startRow, destCol, destRow, moveRange, isBlocked, rules = {}) {
  const startKey = startCol + ',' + startRow;
  const destKey = destCol + ',' + destRow;
  const { cameFrom } = walkCosts(startCol, startRow, moveRange, isBlocked, rules, destKey);
  if (!cameFrom.has(destKey) || destKey === startKey) return [];

  // Walk back from the destination to the start, then turn the list around
  const path = [];
  let key = destKey;
  while (key !== startKey) {
    const [col, row] = key.split(',').map(Number);
    path.unshift({ col, row });
    key = cameFrom.get(key);
  }
  return path;
}

// How many steps a path costs (12.2): 1 a tile, a jump up a whole level costs the map's
// jumpCost. start: the tile the walk leaves. A flier pays 1 a tile.
export function pathCost(start, path, rules = {}) {
  let total = 0;
  let prev = start;
  for (const t of path) {
    total += rules.fly ? 1 : stepCost(prev, t);
    prev = t;
  }
  return total;
}
