import solve from "rubiks-cube-solver/lib/index.common.js";
import { faceMoves } from "./mirror-solver.js";

// Each face describes its normal and the right/down directions when viewed head-on.
const faceViews = {
  f: [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  r: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  u: [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  d: [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
  l: [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  b: [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
};
const pieceColors = {
  front: "f", right: "r", top: "u", bottom: "d", left: "l", back: "b",
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function cubeFacelets(pieces) {
  return Object.values(faceViews).map(([normal, right, down]) => {
    const stickers = [];
    for (const piece of pieces) {
      if (dot(normal, piece.slot) !== 1) continue;

      for (const sticker of piece.exterior) {
        const color = pieceColors[sticker];
        const [axis, sign] = faceMoves[color.toUpperCase()];
        if (dot(piece.orientation[axis], normal) * sign !== 1) continue;
        const row = 1 + dot(piece.slot, down);
        const column = 1 + dot(piece.slot, right);
        stickers[row * 3 + column] = color;
      }
    }

    if (stickers.length !== 9 || stickers.filter(Boolean).length !== 9) {
      throw new Error("Incomplete cube face");
    }
    return stickers.join("");
  }).join("");
}

const phases = {
  cross: { vi: "Cross · Tạo dấu cộng", en: "Cross" },
  f2l: { vi: "F2L · Ghép cặp hai tầng đầu", en: "F2L · First two layers" },
  oll: { vi: "OLL · Định hướng tầng cuối", en: "OLL · Orient last layer" },
  pll: { vi: "PLL · Hoán vị tầng cuối", en: "PLL · Permute last layer" },
};
const sliceMoves = { M: [0, -1], E: [1, 1], S: [2, 1] };

function parseMove(token, stage) {
  const [name, modifier] = [token[0], token.slice(1).toLowerCase()];
  const upper = name.toUpperCase();
  const face = faceMoves[upper];
  const [axis, sign] = face ?? sliceMoves[upper] ?? [];
  if (axis === undefined || !["", "prime", "2", "2prime", "prime2"].includes(modifier)) {
    throw new Error(`Unknown CFOP move: ${token}`);
  }
  const wide = name !== upper;
  const reverse = modifier.includes("prime");
  const direction = sign * (reverse ? -1 : 1);
  const move = { axis, layer: face ? sign : 0, direction, wide, stage };
  return modifier.includes("2") ? [move, move] : [move];
}

export function solveWithCfop(pieces) {
  const partitions = solve(cubeFacelets(pieces), { partitioned: true });
  return Object.entries(phases).flatMap(([phase, stage]) => [partitions[phase]].flat()
    .filter(Boolean)
    .flatMap((formula) => formula.trim().split(/\s+/).filter(Boolean).flatMap((token) => parseMove(token, stage))));
}
