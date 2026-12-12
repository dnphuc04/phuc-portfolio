import React, { useEffect, useRef } from "react";
import { useAnimationFrame } from "motion/react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { isInTurn } from "./mirror-solver.js";

const flipY = new THREE.Matrix4().makeScale(1, -1, 1);
const stickerFaces = {
  front: [2, 1, 0, 1], back: [2, -1, 0, 1],
  right: [0, 1, 2, 1], left: [0, -1, 2, 1],
  top: [1, 1, 0, 2], bottom: [1, -1, 0, 2],
};

function createBackdrop() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  const glow = context.createRadialGradient(182, 56, 6, 150, 93, 235);
  glow.addColorStop(0, "#b8c9d2");
  glow.addColorStop(0.53, "#778f9e");
  glow.addColorStop(1, "#3c5464");
  context.fillStyle = glow;
  context.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStudio(container, onReady) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const pixelRatio = Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(pixelRatio);
  const canvas = renderer.domElement;
  container.append(canvas);

  const scene = new THREE.Scene();
  const backdrop = createBackdrop();
  scene.background = backdrop;
  const camera = new THREE.PerspectiveCamera(35, 1, 5, 1800);
  camera.position.set(0, 0, 222);

  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.02, 0.1, 100);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentRotation.y = 0.48;
  scene.environmentIntensity = 0.78;

  const plastic = new THREE.MeshPhysicalMaterial({
    color: "#0e1012", metalness: 0, roughness: 0.84, specularIntensity: 0.12,
  });
  const silver = new THREE.MeshPhysicalMaterial({
    color: "#a3aab3", metalness: 1, roughness: 0.18, clearcoat: 0.15, clearcoatRoughness: 0.2,
  });
  const floorMaterial = new THREE.ShadowMaterial({ color: "#152735", opacity: 0.43 });
  const floorGeometry = new THREE.PlaneGeometry(1800, 1800);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -59;
  floor.receiveShadow = true;
  scene.add(floor);

  const key = new THREE.DirectionalLight("#fff3df", 1.9);
  key.position.set(130, 176, 115);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, far: 490 });
  key.shadow.normalBias = 0.8;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 4;
  scene.add(key, new THREE.HemisphereLight("#dcecff", "#46606a", 0.6));

  const cube = new THREE.Group();
  const turningLayer = new THREE.Group();
  turningLayer.matrixAutoUpdate = false;
  cube.add(turningLayer);
  scene.add(cube);

  const geometryCache = new Map();
  const meshes = new Map();
  const pieceMatrix = new THREE.Matrix4();
  const layerMatrix = new THREE.Matrix4();
  const normal = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, 1);
  let previous;
  let dirty = true;
  let contextLost = false;
  let ready = false;
  let visible = false;

  function getGeometry(size, radius) {
    const key = size.join(",") + `|${radius}`;
    if (!geometryCache.has(key)) {
      geometryCache.set(key, new RoundedBoxGeometry(...size, 2, radius));
    }
    return geometryCache.get(key);
  }

  function makePiece(piece) {
    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    const size = piece.size.map((length) => length - 0.9);
    const shell = new THREE.Mesh(getGeometry(size, 1.2), plastic);
    shell.castShadow = true;
    shell.receiveShadow = true;
    group.add(shell);

    for (const side of piece.exterior) {
      const [axis, sign, width, height] = stickerFaces[side];
      const plate = new THREE.Mesh(getGeometry([size[width] - 2.8, size[height] - 2.8, 0.4], 0.26), silver);
      plate.position.setComponent(axis, sign * (size[axis] / 2 + 0.03));
      normal.set(0, 0, 0).setComponent(axis, sign);
      plate.quaternion.setFromUnitVectors(forward, normal);
      plate.receiveShadow = true;
      group.add(plate);
    }

    meshes.set(piece.id, group);
    return group;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;

    const aspect = width / height;
    camera.aspect = aspect;
    camera.fov = 35 * Math.max(1, 0.98 / aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    dirty = true;
  }

  function handleContextLoss(event) {
    event.preventDefault();
    contextLost = true;
    onReady(false);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  visibility.observe(container);
  canvas.addEventListener("webglcontextlost", handleContextLoss);
  resize();

  return {
    draw(pieces, activeTurn, x, y, layerTransform) {
      if (contextLost || !visible || !container.clientWidth || !container.clientHeight) return;
      if (!previous || previous.pieces !== pieces || previous.activeTurn !== activeTurn) {
        for (const piece of pieces) {
          const object = meshes.get(piece.id) ?? makePiece(piece);
          const parent = activeTurn && isInTurn(piece, activeTurn) ? turningLayer : cube;
          if (object.parent !== parent) parent.add(object);
          pieceMatrix.fromArray([...piece.orientation.flatMap((axis) => [...axis, 0]), ...piece.center, 1]);
          object.matrix.copy(flipY).multiply(pieceMatrix).multiply(flipY);
          object.matrixWorldNeedsUpdate = true;
        }
        dirty = true;
      }

      if (!dirty && previous.x === x && previous.y === y && previous.layerTransform === layerTransform) return;
      cube.rotation.set(THREE.MathUtils.degToRad(-x), THREE.MathUtils.degToRad(y), 0);
      layerMatrix.identity();
      if (layerTransform !== "none") layerMatrix.fromArray(new DOMMatrix(layerTransform).toFloat32Array());
      turningLayer.matrix.copy(flipY).multiply(layerMatrix).multiply(flipY);
      turningLayer.matrixWorldNeedsUpdate = true;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      previous = { pieces, activeTurn, x, y, layerTransform };
      dirty = false;

      if (!ready) {
        ready = true;
        onReady(true);
      }
    },

    dispose() {
      observer.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLoss);
      canvas.remove();
      for (const geometry of geometryCache.values()) geometry.dispose();
      floorGeometry.dispose();
      plastic.dispose();
      silver.dispose();
      floorMaterial.dispose();
      key.shadow.dispose();
      environment.dispose();
      backdrop.dispose();
      renderer.dispose();
    },
  };
}

export default function MirrorScene({ pieces, activeTurn, rotateX, rotateY, layerRef, onReady }) {
  const containerRef = useRef(null);
  const studioRef = useRef(null);

  useEffect(() => {
    let studio;
    try {
      studio = createStudio(containerRef.current, onReady);
    } catch {
      onReady(false);
      return;
    }
    studioRef.current = studio;
    if (!studio) onReady(false);
    return () => {
      studio?.dispose();
      studioRef.current = null;
    };
  }, [onReady]);

  useAnimationFrame(() => {
    const layer = layerRef.current;
    const layerTransform = layer ? getComputedStyle(layer).transform : "none";
    studioRef.current?.draw(pieces, activeTurn, rotateX.get(), rotateY.get(), layerTransform);
  });

  return <div className="puzzle-webgl" ref={containerRef} aria-hidden="true" />;
}
