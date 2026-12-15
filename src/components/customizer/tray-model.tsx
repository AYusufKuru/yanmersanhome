"use client";

import { Line } from "@react-three/drei";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { HandleId, MarbleId } from "@/lib/customizer/demo-product";
import { fitTextBox, type TextItem } from "@/lib/customizer/design";
import { Handles } from "./handles";
import {
  drawEngraving,
  marbleCanvas,
  marblePhotos,
  type EngravingFont,
} from "./textures";

/** Texture covers this many cm, so veins keep their real size. */
const marbleSpanCm = 72;
const bevel = 0.18;
const lift = 0.03;

export type TrayProps = {
  width: number;
  depth: number;
  thickness: number;
  marble: MarbleId;
  handle: HandleId;
  texts: TextItem[];
  font: EngravingFont;
  fontsVersion: number;
  selectedText: string | null;
  /** Texts can be picked, dragged and rotated on the stone. */
  editable: boolean;
  onSelectText?: (id: string | null) => void;
  onMoveText?: (id: string, x: number, y: number) => void;
  onRotateText?: (id: string, degrees: number) => void;
};

const photoCache = new Map<string, THREE.Texture>();

function fitMarble(map: THREE.Texture, spanCm: number) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.MirroredRepeatWrapping;
  map.wrapT = THREE.MirroredRepeatWrapping;
  map.repeat.set(1 / spanCm, 1 / spanCm);
  map.offset.set(0.5, 0.5);
  map.anisotropy = 8;
  return map;
}

/** Photo texture when the marble has one (null while loading), else drawn. */
function useMarbleTexture(marble: MarbleId) {
  const photo = marblePhotos[marble];
  const url = photo?.url;
  const spanCm = photo?.spanCm ?? marbleSpanCm;
  const [, setLoaded] = useState(0);
  useEffect(() => {
    if (!url || photoCache.has(url)) {
      return;
    }
    let alive = true;
    new THREE.TextureLoader().load(url, (map) => {
      photoCache.set(url, fitMarble(map, spanCm));
      if (alive) {
        setLoaded((n) => n + 1);
      }
    });
    return () => {
      alive = false;
    };
  }, [url, spanCm]);
  const drawn = useMemo(
    () =>
      url
        ? null
        : fitMarble(
            new THREE.CanvasTexture(marbleCanvas(marble, 1024)),
            marbleSpanCm,
          ),
    [marble, url],
  );
  useEffect(() => () => drawn?.dispose(), [drawn]);
  return url ? (photoCache.get(url) ?? null) : drawn;
}

function slabGeometry(width: number, depth: number, thickness: number) {
  const w = width / 2 - bevel;
  const d = depth / 2 - bevel;
  const r = Math.min(1.6, w, d);
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d - r);
  shape.quadraticCurveTo(w, d, w - r, d);
  shape.lineTo(-w + r, d);
  shape.quadraticCurveTo(-w, d, -w, d - r);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.translate(0, 0, bevel);
  // Lay it flat: extrusion becomes height, shape y becomes depth (+ = front).
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

type Point = [number, number, number];

function Outline({ w, h }: { w: number; h: number }) {
  const points: Point[] = [
    [-w, -h, 0],
    [w, -h, 0],
    [w, h, 0],
    [-w, h, 0],
    [-w, -h, 0],
  ];
  return (
    <Line
      points={points}
      color="#c08a3e"
      lineWidth={2}
      dashed
      dashSize={0.6}
      gapSize={0.4}
    />
  );
}

type Drag =
  { mode: "move"; dx: number; dz: number } | { mode: "rotate"; corner: number };

/** One engraved text: drawn at its real size, draggable and rotatable. */
function TextLayer({
  item,
  stone,
  surface,
  font,
  marble,
  selected,
  editable,
  onSelect,
  onMove,
  onRotate,
}: {
  item: TextItem;
  stone: { width: number; depth: number };
  surface: number;
  font: EngravingFont;
  marble: MarbleId;
  selected: boolean;
  editable: boolean;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onRotate?: (id: string, degrees: number) => void;
}) {
  const text = item.text.trim() === "" ? "" : item.text;
  const drawn = useMemo(() => {
    if (!text) {
      return null;
    }
    const canvas = document.createElement("canvas");
    const size = drawEngraving(canvas, {
      text,
      font,
      sizeCm: item.size,
      marble,
    });
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { map, ...size };
  }, [text, font, item.size, marble]);
  useEffect(() => () => drawn?.map.dispose(), [drawn]);

  const getState = useThree((state) => state.get);
  // Turning the view off while a text is dragged.
  const setOrbit = (enabled: boolean) => {
    const orbit = getState().controls as { enabled: boolean } | null;
    if (orbit) {
      orbit.enabled = enabled;
    }
  };
  const drag = useRef<Drag | null>(null);
  const plane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -surface),
    [surface],
  );
  const hit = useMemo(() => new THREE.Vector3(), []);

  const halfW = (drawn?.widthCm ?? item.size * 4) / 2;
  const halfH = (drawn?.heightCm ?? item.size * 1.3) / 2;
  const box = { halfWidth: halfW, halfHeight: halfH, rotation: item.rotation };
  // Whole text on the stone; texts larger than the stone are shown smaller.
  const fit = fitTextBox(item.x, item.y, box, stone);
  const { x, scale } = fit;
  const z = fit.y;
  const w = halfW * scale;
  const h = halfH * scale;
  // Rotate knob past the top-right corner (text "up" is towards the back).
  const knob = { x: w + 0.9, y: h + 0.9 };
  const rad = (item.rotation * Math.PI) / 180;

  const start = (mode: Drag["mode"], event: ThreeEvent<PointerEvent>) => {
    if (!editable) {
      return;
    }
    event.stopPropagation();
    onSelect?.(item.id);
    if (!event.ray.intersectPlane(plane, hit)) {
      return;
    }
    drag.current =
      mode === "move"
        ? { mode, dx: hit.x - x, dz: hit.z - z }
        : { mode, corner: Math.atan2(knob.y, knob.x) };
    (event.target as unknown as Element).setPointerCapture(event.pointerId);
    setOrbit(false);
  };
  // The click that follows a press must not reach the stone behind the text
  // (a click on the bare stone clears the selection).
  const keepSelected = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
  };
  const startMove = (event: ThreeEvent<PointerEvent>) => start("move", event);
  const startRotate = (event: ThreeEvent<PointerEvent>) =>
    start("rotate", event);

  const move = (event: ThreeEvent<PointerEvent>) => {
    const current = drag.current;
    if (!current || !event.ray.intersectPlane(plane, hit)) {
      return;
    }
    event.stopPropagation();
    if (current.mode === "move") {
      const next = fitTextBox(
        hit.x - current.dx,
        hit.z - current.dz,
        box,
        stone,
      );
      onMove?.(item.id, next.x, next.y);
    } else {
      const angle = Math.atan2(-(hit.z - z), hit.x - x) - current.corner;
      onRotate?.(item.id, (angle * 180) / Math.PI);
    }
  };

  const end = (event: ThreeEvent<PointerEvent>) => {
    if (!drag.current) {
      return;
    }
    drag.current = null;
    (event.target as unknown as Element).releasePointerCapture(event.pointerId);
    setOrbit(true);
  };

  const cursor = (value: string) => () => {
    if (editable) {
      document.body.style.cursor = value;
    }
  };

  return (
    <group position={[x, surface, z]} rotation={[0, rad, 0]}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {drawn ? (
          <mesh renderOrder={2} scale={[scale, scale, 1]}>
            <planeGeometry args={[drawn.widthCm, drawn.heightCm]} />
            <meshStandardMaterial
              map={drawn.map}
              transparent
              depthWrite={false}
              roughness={0.95}
              polygonOffset
              polygonOffsetFactor={-4}
            />
          </mesh>
        ) : null}
        {editable && (drawn || selected) ? (
          <mesh
            onPointerDown={startMove}
            onClick={keepSelected}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onPointerOver={cursor("move")}
            onPointerOut={cursor("")}
          >
            <planeGeometry args={[Math.max(w * 2, 3), Math.max(h * 2, 2.4)]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        ) : null}
        {editable && selected ? (
          <>
            <Outline w={w} h={h} />
            <Line
              points={[
                [w, h, 0.01],
                [knob.x, knob.y, 0.01],
              ]}
              color="#c08a3e"
              lineWidth={1.5}
            />
            <group position={[knob.x, knob.y, 0.02]}>
              <mesh renderOrder={3}>
                <circleGeometry args={[0.75, 32]} />
                <meshBasicMaterial color="#8c6239" depthTest={false} />
              </mesh>
              <mesh renderOrder={4} position={[0, 0, 0.01]}>
                <ringGeometry args={[0.3, 0.42, 24, 1, 0.5, Math.PI * 1.6]} />
                <meshBasicMaterial color="#fffaf3" depthTest={false} />
              </mesh>
              <mesh
                onPointerDown={startRotate}
                onClick={keepSelected}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                onPointerOver={cursor("grab")}
                onPointerOut={cursor("")}
              >
                <circleGeometry args={[1.4, 24]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          </>
        ) : null}
      </group>
    </group>
  );
}

export function TrayModel(props: TrayProps) {
  const { width, depth, thickness, marble } = props;
  const geometry = useMemo(
    () => slabGeometry(width, depth, thickness),
    [width, depth, thickness],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const texture = useMarbleTexture(marble);
  const dark = marble === "siyah";

  return (
    <group>
      <mesh
        geometry={geometry}
        castShadow
        receiveShadow
        onClick={(event) => {
          // A plain click on the stone (not a turn of the view) deselects.
          if (props.editable && event.delta <= 4) {
            props.onSelectText?.(null);
          }
        }}
      >
        <meshPhysicalMaterial
          // New key when the photo arrives so the shader picks up the map.
          key={texture?.uuid ?? "plain"}
          map={texture ?? undefined}
          color={texture ? "#ffffff" : "#8f9090"}
          roughness={dark ? 0.22 : 0.12}
          clearcoat={1}
          clearcoatRoughness={dark ? 0.12 : 0.04}
        />
      </mesh>
      {props.texts.map((item) => {
        return (
          <TextLayer
            // Remount redraws the text once web fonts have loaded.
            key={`${item.id}:${props.fontsVersion}`}
            item={item}
            stone={{ width, depth }}
            surface={thickness + lift}
            font={props.font}
            marble={marble}
            selected={props.selectedText === item.id}
            editable={props.editable}
            onSelect={props.onSelectText}
            onMove={props.onMoveText}
            onRotate={props.onRotateText}
          />
        );
      })}
      <Handles handle={props.handle} width={width} thickness={thickness} />
    </group>
  );
}
