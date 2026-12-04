import {
  GRID_SIZE,
  TILE_WIDTH,
  TILE_HEIGHT,
  LEVEL_HEIGHT,
  BASE_DEPTH,
  BOARD_CENTER_X,
  BOARD_TOP_Y,
} from './config.js';
import terrain from './data/terrain.json';

// This file is the only place that knows how tiles are laid out on screen.
// The battle rules only talk about columns and rows. Everything about how the
// board LOOKS (isometric diamonds, tile heights) is decided here.

// ---------- Tile heights ----------

// heights[row][col] is how high each tile is (0 is ground level).
let heights = [];

// Gives the grid its height map (from src/data/map.json).
export function setTileHeights(map) {
  heights = map;
}

// How high one tile is. Anything missing in the map counts as 0.
// Heights go in half steps (roadmap 12.2): 1.5 is a half-step block, or the middle of a ramp.
// A unit stands at this height (the middle of a ramp).
export function getHeight(col, row) {
  return (heights[row] && heights[row][col]) || 0;
}

// ---------- Ramps and half steps (roadmap 12.1, 12.2) ----------

// slopes[row] is a string with one letter per tile, like the terrain rows:
//   '.' flat, or 'N', 'E', 'S', 'W': the tile is a ramp that rises toward that side.
//   N is the row above (row - 1), S the row below, E the next column (col + 1), W col - 1.
// A ramp rises one whole level across its tile: its low edge is half a level under its
// height, its high edge half a level over. So a ramp of height 1.5 joins level 1 and level 2.
let slopes = [];
// What a full-level step up costs in steps (terrain.json slopes.jumpCost on a map with slopes,
// 1 elsewhere). Climbing
// a half step or walking up a ramp always costs 1: that is what they are for.
let jumpCost = 1;

const SLOPE_DIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

export function setTileSlopes(rows) {
  slopes = rows || [];
  jumpCost = rows ? terrain.slopes.jumpCost : 1;
}

// Tests and balance runs only: try another jump cost (terrain.json slopes.jumpCost is the game's).
export function setJumpCost(n) {
  jumpCost = n;
}

// True on a map with ramps (the layered cavern): the slope rules (jump cost, high ground's
// longer reach) are on there only, so Classic and the old test map play as before.
export function slopeMap() {
  return slopes.length > 0;
}

// The way a ramp rises, as [dCol, dRow], or null for a flat tile.
export function slopeOf(col, row) {
  const ch = slopes[row] && slopes[row][col];
  return SLOPE_DIR[ch] || null;
}

// How far over or under the tile's height the ground is at a spot inside the tile.
// fc, fr: the spot, from the tile's middle, in tiles (-0.5 to 0.5) along columns and rows.
export function slopeLift(col, row, fc, fr) {
  const s = slopeOf(col, row);
  return s ? s[0] * fc + s[1] * fr : 0;
}

// The height of the ground along the tile's edge that faces (dc, dr) (one of the 4 sides).
export function edgeHeight(col, row, dc, dr) {
  return getHeight(col, row) + slopeLift(col, row, dc * 0.5, dr * 0.5);
}

// How many levels a unit climbs stepping from tile a to the next tile b (below 0: it steps
// down). Measured where the two tiles meet, so walking up a ramp is no climb at all.
export function stepUp(a, b) {
  const dc = Math.sign(b.col - a.col), dr = Math.sign(b.row - a.row);
  return edgeHeight(b.col, b.row, -dc, -dr) - edgeHeight(a.col, a.row, dc, dr);
}

// What one step from a to b costs: 1, or the map's jumpCost when it climbs more than half
// a level (a jump up a whole level). Stepping down costs 1.
export function stepCost(a, b) {
  return stepUp(a, b) > 0.5 + 1e-6 ? jumpCost : 1;
}

// The four corners of a tile's top on screen (top, right, bottom, left), lying on its slope.
// hw, hh: half the diamond's width and height (smaller for a highlight with a gap round it).
// relative: true gives points round (0, 0), the tile's middle, for a Graphics placed there.
export function tileTopPoints(col, row, hw = TILE_WIDTH / 2, hh = TILE_HEIGHT / 2, relative = false) {
  const c = relative ? { x: 0, y: 0 } : tileToScreen(col, row);
  const kx = hw / (TILE_WIDTH / 2), ky = hh / (TILE_HEIGHT / 2);
  // each corner as [screen dx, screen dy, view column offset, view row offset]
  const corners = [
    [0, -hh, -ky / 2, -ky / 2],
    [hw, 0, kx / 2, -kx / 2],
    [0, hh, ky / 2, ky / 2],
    [-hw, 0, -kx / 2, kx / 2],
  ];
  const { vc, vr } = toView(col, row);
  const here = fromView(vc, vr);
  return corners.map(([dx, dy, dvc, dvr]) => {
    const m = fromView(vc + dvc, vr + dvr); // the corner in map columns and rows (fromView works with fractions)
    const lift = slopeLift(col, row, m.col - here.col, m.row - here.row);
    return { x: c.x + dx, y: c.y + dy - lift * LEVEL_HEIGHT };
  });
}

// ---------- Turning the camera ----------

// The camera can look at the board from four sides, a quarter turn apart.
// The battle rules never change: a tile keeps its column and row. Only where
// it is drawn changes. "View" columns and rows are the tile's place as seen
// from the current side (view column 0, view row 0 is the far corner).
let rotation = 0; // 0, 1, 2 or 3 quarter turns

export function setRotation(quarterTurns) {
  rotation = ((quarterTurns % 4) + 4) % 4;
}
export function getRotation() {
  return rotation;
}

// A tile's place as seen from the current side. Works for spots off the
// board too (used for decorations around the edge).
export function toView(col, row) {
  const n = GRID_SIZE - 1;
  if (rotation === 1) return { vc: n - row, vr: col };
  if (rotation === 2) return { vc: n - col, vr: n - row };
  if (rotation === 3) return { vc: row, vr: n - col };
  return { vc: col, vr: row };
}

// The other way: the tile at a place in the view.
export function fromView(vc, vr) {
  const n = GRID_SIZE - 1;
  if (rotation === 1) return { col: vr, row: n - vc };
  if (rotation === 2) return { col: n - vc, row: n - vr };
  if (rotation === 3) return { col: n - vr, row: vc };
  return { col: vc, row: vr };
}

// Where a spot in the VIEW is on screen, for a given height (decorations).
export function viewToScreen(vc, vr, height = 0) {
  return {
    x: BOARD_CENTER_X + ((vc - vr) * TILE_WIDTH) / 2,
    y: BOARD_TOP_Y + ((vc + vr) * TILE_HEIGHT) / 2 - height * LEVEL_HEIGHT,
  };
}

// ---------- Tile to screen ----------

// Turns a tile position (column 3, row 6) into a screen position in pixels.
// It returns the CENTER of the tile's top surface, so a taller tile comes
// out higher up the screen.
//
// Moving one column to the right goes down and to the right on screen.
// Moving one row down goes down and to the left. That is what makes the board
// look like a diamond.
// (With the camera turned, "right" and "down" are the view's, not the map's.)
export function tileToScreen(col, row) {
  const { vc, vr } = toView(col, row);
  return viewToScreen(vc, vr, getHeight(col, row));
}

// How thick the block under a tile is, in pixels.
export function tileSideDepth(col, row) {
  return BASE_DEPTH + getHeight(col, row) * LEVEL_HEIGHT;
}

// Drawing order. Tiles nearer the bottom of the screen must be drawn on top
// of tiles behind them. A bigger number is drawn later, so on top.
export function depthFor(col, row) {
  const { vc, vr } = toView(col, row);
  return (vc + vr) * 2;
}

// ---------- Screen to tile ----------

// The outline of a whole tile block as seen on screen: the top diamond plus
// the sides below it. A list of points like [x1, y1, x2, y2, ...].
function blockOutline(col, row) {
  const { y } = tileToScreen(col, row);
  const d = tileSideDepth(col, row);
  // the top's corners lie on the slope of a ramp (12.1); the sides go down to the block's foot
  const [t, r, b, l] = tileTopPoints(col, row);
  return [
    t.x, t.y,          // top corner
    r.x, r.y,          // right corner
    r.x, y + d,        // right side, bottom
    b.x, y + TILE_HEIGHT / 2 + d, // bottom corner, bottom (the foot is flat)
    l.x, y + d,        // left side, bottom
    l.x, l.y,          // left corner
  ];
}

// True if the point (px, py) is inside the shape. (Standard "ray casting" test.)
function pointInShape(px, py, points) {
  let inside = false;
  const count = points.length / 2;
  for (let i = 0, j = count - 1; i < count; j = i++) {
    const xi = points[i * 2];
    const yi = points[i * 2 + 1];
    const xj = points[j * 2];
    const yj = points[j * 2 + 1];
    const crosses = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

// The opposite: turns a tap position in pixels into a tile (column and row).
// If the tap is not on the board, both come back as -1.
//
// Tiles overlap on screen (a tall tile in front hides part of the tile behind
// it), so we check the nearest tiles first and stop at the first one that
// contains the tap.
// A tile too tall to stand on (the layered cavern's two rocks, level 5; 11.10): nobody can walk
// onto it, and its rock is narrower than a full block, so a tap on the ground showing round or
// behind it picks that ground. It is picked only where no other tile is.
export const ROCK_LEVEL = 4;

export function screenToTile(x, y) {
  let rock = null;
  for (let sum = (GRID_SIZE - 1) * 2; sum >= 0; sum--) {
    for (let vc = 0; vc < GRID_SIZE; vc++) {
      const vr = sum - vc;
      if (vr < 0 || vr >= GRID_SIZE) continue;
      const { col, row } = fromView(vc, vr);
      if (pointInShape(x, y, blockOutline(col, row))) {
        if (getHeight(col, row) >= ROCK_LEVEL) { rock = rock || { col, row }; continue; }
        return { col, row };
      }
    }
  }
  return rock || { col: -1, row: -1 };
}

// True if this column and row is a real tile on the board.
export function isInsideGrid(col, row) {
  return col >= 0 && col < GRID_SIZE && row >= 0 && row < GRID_SIZE;
}

// True if the point (px, py) is on the top surface of this tile, even if part
// of that surface is hidden behind a taller block in front of it.
export function pointInTileTop(px, py, col, row) {
  // (on a ramp the top is tilted: test the four corners as they lie on the slope, 12.1)
  return pointInShape(px, py, tileTopPoints(col, row).flatMap((p) => [p.x, p.y]));
}
