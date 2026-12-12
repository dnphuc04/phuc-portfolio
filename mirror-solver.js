export const quarterTurns = [
  ([x, y, z]) => [x, -z, y],
  ([x, y, z]) => [z, y, -x],
  ([x, y, z]) => [-y, x, z],
];

function rotation({ axis, direction }) {
  const turn = quarterTurns[axis];
  return direction > 0 ? turn : (vector) => turn(turn(turn(vector)));
}

export function isInTurn(piece, move) {
  const layer = piece.slot[move.axis];
  return layer === move.layer || (move.wide && layer === 0);
}

export function applyTurn(pieces, move) {
  const turn = rotation(move);
  return pieces.map((piece) => !isInTurn(piece, move) ? piece : {
    ...piece,
    slot: turn(piece.slot),
    center: turn(piece.center),
    orientation: piece.orientation.map(turn),
  });
}

export const faceMoves = {
  R: [0, 1], L: [0, -1], D: [1, 1], U: [1, -1], F: [2, 1], B: [2, -1],
};

const sideFaces = "FRBL";
const inverse = (turns) => [...turns].reverse().map((move) => ({ ...move, direction: -move.direction }));

function notation(formula, offset = 0) {
  return formula.split(" ").flatMap(([face, modifier]) => {
    const sideIndex = sideFaces.indexOf(face);
    const [axis, layer] = faceMoves[sideIndex < 0 ? face : sideFaces[(sideIndex + offset) % 4]];
    const move = { axis, layer, direction: modifier === "'" ? -layer : layer };
    return modifier === "2" ? [move, move] : [move];
  });
}

const upperMoves = ["U", "U'", "U2"].map((formula) => notation(formula));

function upperAlgorithms(...formulas) {
  return [
    ...upperMoves,
    ...formulas.flatMap((formula) => Array.from({ length: 4 }, (_, offset) =>
      notation(formula, offset)
    ).flatMap((turns) => [turns, inverse(turns)])),
  ];
}

const stages = [
  {
    vi: "Dấu cộng tầng một", en: "First-layer cross", layer: "2", stickers: 2,
    algorithms: Object.keys(faceMoves).flatMap((face) =>
      ["", "'", "2"].map((suffix) => notation(face + suffix))),
  },
  {
    vi: "Góc tầng một", en: "First-layer corners", layer: "2", stickers: 3,
    algorithms: upperAlgorithms("R U R'"),
  },
  {
    vi: "Cạnh tầng giữa", en: "Middle-layer edges", layer: "1", stickers: 2,
    algorithms: upperAlgorithms("U R U' R' U' F' U F", "U' L' U L U F U' F'"),
  },
  {
    vi: "Dấu cộng tầng cuối", en: "Last-layer cross", layer: "0", stickers: 2,
    orient: true, algorithms: upperAlgorithms("F R U R' U' F'"),
  },
  {
    vi: "Hướng góc tầng cuối", en: "Orient last-layer corners", layer: "0", stickers: 3,
    orient: true, algorithms: upperAlgorithms("R U R' U R U2 R'"),
  },
  {
    vi: "Vị trí góc tầng cuối", en: "Place last-layer corners", layer: "0", stickers: 3,
    algorithms: upperAlgorithms("R U R' U' R' F R2 U' R' U' R U R' F'"),
  },
  {
    vi: "Vị trí cạnh tầng cuối", en: "Place last-layer edges", layer: "0", stickers: 2,
    algorithms: upperAlgorithms("R U' R U R U R U' R' U' R2").slice(upperMoves.length),
  },
];

const identity = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const orientations = [identity];
for (const orientation of orientations) {
  for (const rotate of quarterTurns) {
    const next = orientation.map(rotate);
    if (!orientations.some((existing) => String(existing) === String(next))) orientations.push(next);
  }
}

const orientationIndices = new Map(orientations.map((orientation, index) => [String(orientation), index]));

function encode(slot, orientation) {
  const [x, y, z] = slot;
  const index = orientationIndices.get(String(orientation));
  return ((x + 1) * 9 + (y + 1) * 3 + z + 1) * 24 + index;
}

function buildTransition(turns) {
  return Array.from({ length: 648 }, (_, code) => {
    const slotIndex = Math.floor(code / 24);
    let slot = [Math.floor(slotIndex / 9) - 1, Math.floor(slotIndex / 3) % 3 - 1, slotIndex % 3 - 1];
    let orientation = orientations[code % 24];
    for (const move of turns) {
      if (slot[move.axis] !== move.layer) continue;
      const turn = rotation(move);
      slot = turn(slot);
      orientation = orientation.map(turn);
    }
    return String.fromCharCode(encode(slot, orientation));
  });
}

const applyTransition = (state, transition) =>
  transition[state.charCodeAt(0)] + transition[state.charCodeAt(1)] +
  transition[state.charCodeAt(2)] + transition[state.charCodeAt(3)];

function findAlgorithms(initial, target, stage) {
  const matches = stage.orient
    ? (state) => Array.from(state).every((code) => orientations[code.charCodeAt(0) % 24][1][1] === 1)
    : (state) => state === target;
  if (matches(initial)) return [];

  stage.transitions ??= stage.algorithms.map(buildTransition);
  const queue = [initial];
  const parents = new Map([[initial, null]]);
  for (let head = 0; head < queue.length; head++) {
    const previous = queue[head];
    for (const [index, transition] of stage.transitions.entries()) {
      const next = applyTransition(previous, transition);
      if (parents.has(next)) continue;
      parents.set(next, [previous, index]);
      if (matches(next)) {
        const path = [];
        for (let state = next; parents.get(state);) {
          const [parent, algorithm] = parents.get(state);
          path.push(stage.algorithms[algorithm]);
          state = parent;
        }
        return path.reverse().flat();
      }
      queue.push(next);
    }
  }
  throw new Error(`No legal sequence found for ${stage.en}`);
}

export function solveByLayers(pieces) {
  const solution = [];
  for (const stage of stages) {
    const group = pieces.filter((piece) => piece.id[1] === stage.layer && piece.exterior.length === stage.stickers);
    const initial = String.fromCharCode(...group.map((piece) => encode(piece.slot, piece.orientation)));
    const target = String.fromCharCode(...group.map((piece) =>
      encode(Array.from(piece.id, (coordinate) => Number(coordinate) - 1), identity)));
    const turns = findAlgorithms(initial, target, stage);
    solution.push(...turns.map((turn) => ({ ...turn, stage: { vi: stage.vi, en: stage.en } })));
    pieces = turns.reduce(applyTurn, pieces);
  }
  return solution;
}
