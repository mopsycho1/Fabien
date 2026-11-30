import {
  GRID_SIZE,
  TILE_WIDTH,
  TILE_HEIGHT,
  LEVEL_HEIGHT,
  BASE_DEPTH,
  BOARD_CENTER_X,
  BOARD_TOP_Y,
} from './config.js';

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
export function getHeight(col, row) {
  return (heights[row] && heights[row][col]) || 0;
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
  const { x, y } = tileToScreen(col, row);
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;
  const d = tileSideDepth(col, row);
  return [
    x, y - hh,        // top corner
    x + hw, y,        // right corner
    x + hw, y + d,    // right side, bottom
    x, y + hh + d,    // bottom corner, bottom
    x - hw, y + d,    // left side, bottom
    x - hw, y,        // left corner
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
  const { x, y } = tileToScreen(col, row);
  return Math.abs(px - x) / (TILE_WIDTH / 2) + Math.abs(py - y) / (TILE_HEIGHT / 2) <= 1;
}
