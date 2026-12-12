import React, { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { animate, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { applyTurn, isInTurn, solveByLayers } from "./mirror-solver.js";

function UnavailableStudio({ onReady }) {
  useEffect(() => { onReady(false); }, [onReady]);
  return null;
}

const MirrorScene = lazy(() => import("./mirror-scene.jsx").catch(() => ({ default: UnavailableStudio })));

const middleLayer = 24;
const layers = [
  [10, middleLayer, 38],
  [40, middleLayer, 8],
  [14, middleLayer, 34],
];
const faces = [
  ["front", 2, 2], ["back", 2, 0],
  ["right", 0, 2], ["left", 0, 0],
  ["bottom", 1, 2], ["top", 1, 0],
];
const basis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const solvedPieces = layers[0].flatMap((_, x) =>
  layers[1].flatMap((_, y) =>
    layers[2].map((_, z) => {
      const slot = [x, y, z];
      const size = slot.map((layer, axis) => layers[axis][layer]);
      // The cuts around the core are equally spaced; only the outer depths vary.
      const center = slot.map((layer, axis) => (layer - 1) * (middleLayer + size[axis]) / 2);
      return {
        id: slot.join(""),
        size,
        center,
        slot: slot.map((layer) => layer - 1),
        orientation: basis,
        exterior: faces.filter(([, axis, layer]) => slot[axis] === layer).map(([side]) => side),
      };
    })
  )
).filter((piece) => piece.exterior.length);

const scramblePattern = [
  [0, 1], [1, -1], [2, 1], [0, -1],
  [1, 1], [2, -1], [0, 1], [2, 1],
  [1, -1], [0, -1], [1, 1],
];
const initialHistory = scramblePattern.map(([axis, layer]) => ({ axis, layer, direction: 1 }));
const rotationKeys = ["rotateX", "rotateY", "rotateZ"];

const initialPuzzle = {
  pieces: initialHistory.reduce(applyTurn, solvedPieces),
  solved: false,
  playback: null,
};

function mirrorPieceStyle({ size, center, orientation }) {
  const [x, y, z] = size.map((length) => `${length - 1.1}px`);
  const matrix = [...orientation.flatMap((axis) => [...axis, 0]), ...center, 1];
  return {
    "--piece-x": x,
    "--piece-y": y,
    "--piece-z": z,
    transform: `matrix3d(${matrix.join(",")})`,
  };
}

function MirrorPiece({ piece }) {
  return (
    <div className="mirror-piece" style={mirrorPieceStyle(piece)}>
      {faces.map(([side]) => (
        <span
          className={`mirror-face mirror-face--${side}${piece.exterior.includes(side) ? " has-sticker" : ""}`}
          key={side}
        />
      ))}
    </div>
  );
}

// The virtual softbox stays above and to the right of the camera.
const cameraDistance = 390;
const keyLight = [0.55, -0.62, 0.56];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const reflect = (vector, normal, projection) =>
  normal.map((component, index) => 2 * projection * component - vector[index]);
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

function stickerGeometry(node, layer) {
  const style = getComputedStyle(node);
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  const face = new DOMMatrix(style.transform);
  face.m41 += width / 2;
  face.m42 += height / 2;

  return {
    node,
    width,
    height,
    local: new DOMMatrix(node.parentElement.style.transform).multiply(face),
    moving: node.parentElement.parentElement === layer,
  };
}

function paintStickers(stickers, camera, movingCamera) {
  for (const { node, local, moving, width, height } of stickers) {
    const world = (moving ? movingCamera : camera).multiply(local);
    const normal = [world.m31, world.m32, world.m33];
    const toCamera = [-world.m41, -world.m42, cameraDistance - world.m43];
    const distance = Math.hypot(...toCamera);
    const view = toCamera.map((component) => component / distance);
    const facing = dot(view, normal);

    // Sample the environment in the reflected view direction for the base silver tone.
    const reflection = reflect(view, normal, facing);
    const sky = clamp((0.25 - reflection[1]) / 0.85, 0, 1);
    const daylight = Math.max(0, dot(reflection, keyLight)) ** 3;
    const tone = Math.round(104 + 50 * sky + 44 * daylight);

    // Intersect the reflected softbox ray with this face to locate the moving glint.
    const incidence = dot(keyLight, normal);
    const glintDirection = reflect(keyLight, normal, incidence);
    const rayLength = dot(toCamera, normal) / Math.max(0.12, incidence);
    const offset = toCamera.map((component, axis) => component - rayLength * glintDirection[axis]);
    const glintX = 50 + 100 * dot(offset, [world.m11, world.m12, world.m13]) / width;
    const glintY = 50 + 100 * dot(offset, [world.m21, world.m22, world.m23]) / height;
    const strength = 0.57 * clamp((incidence - 0.12) / 0.40, 0, 1) * clamp(facing * 3, 0, 1);

    // A broad overhead reflection remains visible outside the narrow key-light glint.
    const reflectionAngle = Math.atan2(
      dot([world.m11, world.m12, world.m13], keyLight),
      -dot([world.m21, world.m22, world.m23], keyLight),
    ) * 180 / Math.PI;
    node.style.setProperty("--mirror-band-angle", `${reflectionAngle.toFixed(1)}deg`);
    node.style.setProperty("--mirror-band-position", `${(22 + 53 * sky).toFixed(1)}%`);
    node.style.setProperty("--mirror-band-strength", (0.26 + 0.22 * sky).toFixed(3));
    node.style.setProperty("--mirror-tone", `rgb(${tone} ${tone + 4} ${tone + 10})`);
    node.style.setProperty("--mirror-glint", strength.toFixed(3));
    node.style.setProperty("--mirror-glint-x", `${clamp(glintX, -1600, 1700).toFixed(1)}%`);
    node.style.setProperty("--mirror-glint-y", `${clamp(glintY, -1600, 1700).toFixed(1)}%`);
  }
}

function subscribeToLanguage(onChange) {
  document.addEventListener("portfolio:language", onChange);
  return () => document.removeEventListener("portfolio:language", onChange);
}

function PuzzleCube() {
  const language = useSyncExternalStore(subscribeToLanguage, () => document.documentElement.lang);
  const english = language === "en";
  const reduceMotion = useReducedMotion();
  const rotateX = useMotionValue(-29);
  const rotateY = useMotionValue(-40);
  const [puzzle, setPuzzle] = useState(initialPuzzle);
  const [method, setMethod] = useState("beginner");
  const [planning, setPlanning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [studioRequested, setStudioRequested] = useState(false);
  const [webglReady, setWebglReady] = useState(null);
  const loadingStudio = webglReady === null;
  const { pieces, solved, playback } = puzzle;
  const activeTurn = playback?.turns[playback.step];
  const isTurning = (piece) => activeTurn && isInTurn(piece, activeTurn);
  const solving = playback?.action === "solve";
  const busy = loadingStudio || planning || Boolean(playback);
  const status = failed
    ? (english ? "Unable to calculate a solution" : "Chưa tính được lời giải")
    : planning
      ? (english ? "Calculating solution" : "Đang tính lời giải")
      : playback
    ? (solving ? (english ? "Solving" : "Đang giải") : (english ? "Scrambling" : "Đang xáo"))
    : (solved ? (english ? "Solved" : "Đã giải") : (english ? "Scrambled" : "Đã xáo"));

  const stageRef = useRef(null);
  const cubeRef = useRef(null);
  const layerRef = useRef(null);
  const lighting = useRef({});
  const stageVisible = useInView(stageRef, { amount: 0.25 });
  const idle = useRef({ pointer: null, lastActivity: performance.now(), lastFrame: 0 });

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setStudioRequested(true);
    }, { rootMargin: "80px" });
    observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function release(event) {
      if (event.type !== "blur" && event.pointerId !== idle.current.pointer) return;
      idle.current.pointer = null;
      idle.current.lastActivity = performance.now();
    }

    for (const event of ["pointerup", "pointercancel", "blur"]) window.addEventListener(event, release);
    return () => {
      for (const event of ["pointerup", "pointercancel", "blur"]) window.removeEventListener(event, release);
    };
  }, []);

  useAnimationFrame(() => {
    const state = idle.current;
    const now = performance.now();
    if (busy || state.pointer !== null || !stageVisible || document.hidden) {
      state.lastActivity = now;
      state.lastFrame = now;
      return;
    }

    if (now - state.lastActivity < 2100) return;
    const elapsed = now - state.lastFrame;
    if (elapsed < 33) return;

    state.lastFrame = now;
    rotateY.set(rotateY.get() + Math.min(elapsed, 50) * 0.018);
  });

  useAnimationFrame(() => {
    const cube = cubeRef.current;
    if (!cube || webglReady !== false) return;

    const cache = lighting.current;
    const turnChanged = cache.pieces !== pieces || cache.activeTurn !== activeTurn;
    const x = rotateX.get();
    const y = rotateY.get();
    const layer = layerRef.current;
    const layerTransform = layer ? getComputedStyle(layer).transform : "none";

    if (!turnChanged && cache.x === x && cache.y === y && cache.layerTransform === layerTransform) return;

    if (turnChanged) {
      // Cache each face's local axes until the layout changes at the end of a turn.
      cache.stickers = [...cube.querySelectorAll(".has-sticker")].map((node) => stickerGeometry(node, layer));
    }

    const camera = new DOMMatrix().rotateAxisAngle(1, 0, 0, x).rotateAxisAngle(0, 1, 0, y);
    const movingCamera = layerTransform === "none" ? camera : camera.multiply(new DOMMatrix(layerTransform));
    paintStickers(cache.stickers, camera, movingCamera);
    Object.assign(cache, { pieces, activeTurn, x, y, layerTransform });
  });

  async function play(action) {
    if (busy || (action === "solve" && solved)) return;
    setFailed(false);

    try {
      let turns;
      if (action === "scramble") {
        turns = scramblePattern.map(([axis, layer]) => ({
          axis,
          layer,
          direction: Math.random() < 0.5 ? 1 : -1,
        }));
      } else if (method === "cfop") {
        setPlanning(true);
        const { solveWithCfop } = await import("./cfop-solver.js");
        turns = solveWithCfop(pieces);
      } else {
        turns = solveByLayers(pieces);
      }

      setPuzzle(turns.length
        ? { ...puzzle, playback: { action, turns, step: 0 } }
        : { ...puzzle, solved: true });
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      setPlanning(false);
    }
  }

  function finishTurn(completedPlayback) {
    setPuzzle((current) => {
      if (current.playback !== completedPlayback) return current;
      const { turns, step, action } = completedPlayback;
      const nextPieces = applyTurn(current.pieces, turns[step]);

      return step + 1 === turns.length
        ? { pieces: nextPieces, solved: action === "solve", playback: null }
        : { ...current, pieces: nextPieces, playback: { ...completedPlayback, step: step + 1 } };
    });
  }

  function rotate(x, y) {
    idle.current.lastActivity = performance.now();
    for (const [axis, target] of [[rotateX, x], [rotateY, y]]) {
      if (reduceMotion) axis.set(target);
      else animate(axis, target, { type: "spring", stiffness: 170, damping: 21 });
    }
  }

  function moveCube(_, { delta }) {
    if (loadingStudio) return;
    rotateX.set(rotateX.get() - delta.y * 0.72);
    rotateY.set(rotateY.get() + delta.x * 0.72);
  }

  function settleCube(_, { velocity }) {
    if (loadingStudio || reduceMotion) return;
    const momentum = (speed) => Math.max(-65, Math.min(65, speed * 0.055));
    rotate(rotateX.get() - momentum(velocity.y), rotateY.get() + momentum(velocity.x));
  }

  function handleRotationKeys(event) {
    const offset = {
      ArrowUp: [-15, 0],
      ArrowDown: [15, 0],
      ArrowLeft: [0, -15],
      ArrowRight: [0, 15],
    }[event.key];
    if (!offset || loadingStudio) return;
    event.preventDefault();
    rotate(rotateX.get() + offset[0], rotateY.get() + offset[1]);
  }

  return (
    <div className="puzzle-play">
      <div className="puzzle-copy">
        <div className="puzzle-title">
          <strong>{english ? "My Favorite Twisty Puzzle" : "Khối Rubik yêu thích của mình"}</strong>
          <span lang="en">Silver Mirror Cube 3x3</span>
        </div>
        <span>{english ? "Drag to explore" : "Kéo để xoay khối"}</span>
        <label className="puzzle-method">
          {english ? "Solve method" : "Cách giải"}
          <select value={method} disabled={busy} onChange={(event) => setMethod(event.target.value)}>
            <option value="beginner">{english ? "Beginner Method" : "Cơ bản"}</option>
            <option value="cfop">CFOP</option>
          </select>
        </label>
        <div className="puzzle-controls">
          <button type="button" aria-disabled={busy || solved} onClick={() => play("solve")}>
            {english ? "Solve" : "Giải khối"}
          </button>
          <button type="button" aria-disabled={busy} onClick={() => play("scramble")}>
            {english ? "Scramble" : "Xáo khối"}
          </button>
        </div>
        <div className="puzzle-status">
          <span role="status">{status}</span>
          {playback && (
            <span aria-hidden="true"> · {playback.step + 1}/{playback.turns.length}</span>
          )}
          {activeTurn?.stage && <span className="puzzle-phase">{activeTurn.stage[language]}</span>}
        </div>
      </div>
      <motion.div
        className="puzzle-stage"
        ref={stageRef}
        data-renderer={loadingStudio ? "loading" : webglReady ? "webgl" : "css"}
        aria-busy={loadingStudio}
        role="group"
        aria-label={english ? "Silver Mirror Cube 3x3 model. Use arrow keys to rotate." : "Mô hình Silver Mirror Cube 3x3. Dùng phím mũi tên để xoay."}
        tabIndex={0}
        onKeyDown={handleRotationKeys}
        onPointerDown={(event) => {
          idle.current.pointer = event.pointerId;
          idle.current.lastActivity = performance.now();
        }}
        onPanStart={() => {
          rotateX.stop();
          rotateY.stop();
        }}
        onPan={moveCube}
        onPanEnd={settleCube}
      >
        {studioRequested && (
          <Suspense fallback={null}>
            <MirrorScene
              pieces={pieces}
              activeTurn={activeTurn}
              rotateX={rotateX}
              rotateY={rotateY}
              layerRef={layerRef}
              onReady={setWebglReady}
            />
          </Suspense>
        )}
        {loadingStudio && (
          <span className="puzzle-loading" role="status">
            {english ? "Loading 3D model" : "Đang tải mô hình 3D"}
          </span>
        )}
        <div className="puzzle-shadow" />
        <motion.div className="puzzle-cube" aria-hidden="true" ref={cubeRef} style={{ rotateX, rotateY }}>
          {pieces.filter((piece) => !isTurning(piece)).map((piece) => (
            <MirrorPiece piece={piece} key={piece.id} />
          ))}
          {activeTurn && (
            <motion.div
              className="mirror-layer"
              ref={layerRef}
              key={playback.step}
              initial={{ [rotationKeys[activeTurn.axis]]: 0 }}
              animate={{ [rotationKeys[activeTurn.axis]]: activeTurn.direction * 90 }}
              transition={{ delay: 0.24, duration: 0.58, ease: [0.35, 0, 0.25, 1] }}
              onAnimationComplete={() => finishTurn(playback)}
            >
              {pieces.filter(isTurning).map((piece) => <MirrorPiece piece={piece} key={piece.id} />)}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

createRoot(document.querySelector("[data-puzzle-root]")).render(<PuzzleCube />);
