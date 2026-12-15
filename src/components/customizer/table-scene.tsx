"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { Tag } from "./measure";

/** Real-world sizes, cm. Kept here so labels and meshes agree. */
export const tableSizes = {
  tableWidth: 200,
  tableDepth: 100,
  tableHeight: 75,
  plateDiameter: 27,
  glassHeight: 12,
  forkLength: 19,
  knifeLength: 21.5,
};

/**
 * Photo textures (CC0, Poly Haven): `spanCm` is how many cm one copy of the
 * image covers on the table.
 */
const photos = {
  wood: { url: "/customizer/masa-ahsap.jpg", spanCm: 120 },
  linen: { url: "/customizer/keten.jpg", spanCm: 16 },
};

const top = 3.5;

const photoCache = new Map<string, THREE.Texture>();

/** Loads a repeating photo texture once per page; null until it arrives. */
function usePhoto(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(
    () => photoCache.get(url) ?? null,
  );
  useEffect(() => {
    if (texture) {
      return;
    }
    let live = true;
    new THREE.TextureLoader().load(url, (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.wrapS = THREE.RepeatWrapping;
      loaded.wrapT = THREE.RepeatWrapping;
      loaded.anisotropy = 8;
      photoCache.set(url, loaded);
      if (live) {
        setTexture(loaded);
      }
    });
    return () => {
      live = false;
    };
  }, [url, texture]);
  return texture;
}

/** A copy of `base` tiled over `width` × `depth` cm, grain along x. */
function useTiled(
  base: THREE.Texture | null,
  width: number,
  depth: number,
  spanCm: number,
  rotate = false,
) {
  const texture = useMemo(() => {
    if (!base) {
      return null;
    }
    const copy = base.clone();
    copy.repeat.set(width / spanCm, depth / spanCm);
    if (rotate) {
      copy.center.set(0.5, 0.5);
      copy.rotation = Math.PI / 2;
      copy.repeat.set(depth / spanCm, width / spanCm);
    }
    copy.needsUpdate = true;
    return copy;
  }, [base, width, depth, spanCm, rotate]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

function lathe(points: [number, number][], segments = 64) {
  return new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );
}

/** Flat cutlery piece from an outline (x across, y along), lying on y = 0. */
function flatPiece(outline: [number, number][], thickness: number) {
  const shape = new THREE.Shape(
    outline.map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 12,
  });
  // Shape plane → table plane, length running towards the viewer (+z).
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, thickness + 0.06, 0);
  geometry.center();
  geometry.translate(0, thickness / 2 + 0.06, 0);
  return geometry;
}

function forkOutline(): [number, number][] {
  const L = tableSizes.forkLength;
  const tines = 4;
  const headW = 2.4;
  const tineW = 0.36;
  const gap = (headW - tines * tineW) / (tines - 1);
  const points: [number, number][] = [
    [-0.45, 0],
    [-0.7, 1.2],
    [-0.62, 8],
    [-0.3, 10.8],
    [-headW / 2, 13.6],
  ];
  for (let i = 0; i < tines; i += 1) {
    const left = -headW / 2 + i * (tineW + gap);
    points.push([left, L], [left + tineW, L]);
    if (i < tines - 1) {
      points.push([left + tineW, 14.6], [left + tineW + gap, 14.6]);
    }
  }
  points.push([headW / 2, 13.6], [0.3, 10.8], [0.62, 8], [0.7, 1.2], [0.45, 0]);
  return points;
}

function knifeOutline(): [number, number][] {
  const L = tableSizes.knifeLength;
  return [
    [-0.55, 0],
    [-0.75, 1.4],
    [-0.7, 9.5],
    [-0.5, 10.2],
    [-0.5, 18.5],
    [-0.1, L],
    [0.5, L - 1.2],
    [0.9, 16],
    [0.9, 10.2],
    [0.7, 9.5],
    [0.75, 1.4],
    [0.55, 0],
  ];
}

function useSceneGeometry() {
  const geometry = useMemo(() => {
    const r = tableSizes.plateDiameter / 2;
    const h = tableSizes.glassHeight;
    return {
      plate: lathe([
        [0, 0],
        [8.6, 0],
        [8.9, 0.45],
        [r - 2.6, 1.45],
        [r - 0.2, 2.15],
        [r, 2.35],
        [r - 0.15, 2.5],
        [r - 2.7, 1.8],
        [9.0, 0.95],
        [0, 0.95],
      ]),
      glass: lathe(
        [
          [0, 0],
          [3.5, 0],
          [3.62, 0.15],
          [4.15, h - 0.1],
          [4.12, h],
          [3.95, h],
          [3.4, 1.3],
          [0, 1.15],
        ],
        48,
      ),
      water: lathe(
        [
          [0, 1.2],
          [3.4, 1.3],
          [3.72, 7.5],
          [0, 7.5],
        ],
        48,
      ),
      fork: flatPiece(forkOutline(), 0.2),
      knife: flatPiece(knifeOutline(), 0.22),
    };
  }, []);
  useEffect(
    () => () => Object.values(geometry).forEach((g) => g.dispose()),
    [geometry],
  );
  return geometry;
}

type Geometry = ReturnType<typeof useSceneGeometry>;

const steel = (
  <meshStandardMaterial color="#d9dbde" metalness={1} roughness={0.22} />
);

function Setting({
  x,
  geometry,
  linen,
  napkin,
  labels,
}: {
  x: number;
  geometry: Geometry;
  linen: THREE.Texture | null;
  napkin: THREE.Texture | null;
  labels: boolean;
}) {
  const side = Math.sign(x);
  const glassX = x + side * 14;
  const z = 4;
  return (
    <group>
      {/* Linen placemat */}
      <mesh position={[x, 0.08, z]} receiveShadow>
        <boxGeometry args={[46, 0.16, 34]} />
        <meshStandardMaterial
          key={linen?.uuid ?? "plain"}
          map={linen}
          color={linen ? "#efe6d8" : "#e4d8c6"}
          roughness={0.95}
        />
      </mesh>
      {/* Folded napkin under the fork */}
      <mesh
        position={[x - 19, 0.4, z + 1]}
        rotation={[0, 0.04, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[9, 0.5, 20]} />
        <meshStandardMaterial
          key={napkin?.uuid ?? "plain"}
          map={napkin}
          color={napkin ? "#c8b49b" : "#b9a58c"}
          roughness={0.95}
        />
      </mesh>
      <mesh
        geometry={geometry.plate}
        position={[x, 0.16, z]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#f8f6f1"
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        geometry={geometry.fork}
        position={[x - 19, 0.65, z + 1]}
        rotation={[0, Math.PI, 0]}
        castShadow
      >
        {steel}
      </mesh>
      <mesh
        geometry={geometry.knife}
        position={[x + 18.5, 0.16, z + 1]}
        rotation={[0, Math.PI, 0]}
        castShadow
      >
        {steel}
      </mesh>
      <group position={[glassX, 0.16, z - 20]}>
        <mesh geometry={geometry.glass} castShadow>
          <meshPhysicalMaterial
            color="#ffffff"
            transmission={1}
            thickness={0.35}
            roughness={0.03}
            ior={1.5}
            transparent
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={geometry.water}>
          <meshPhysicalMaterial
            color="#eef7f8"
            transmission={1}
            thickness={2}
            roughness={0.02}
            ior={1.33}
            transparent
          />
        </mesh>
      </group>
      {labels ? (
        <>
          <Tag
            position={[x, 4, z + tableSizes.plateDiameter / 2 + 3]}
            label={`Yemek tabağı · Ø ${tableSizes.plateDiameter} cm`}
          />
          <Tag
            position={[glassX, tableSizes.glassHeight + 3, z - 20]}
            label={`Su bardağı · ${tableSizes.glassHeight} cm`}
          />
        </>
      ) : null}
    </group>
  );
}

/**
 * Dining table at real scale; the product stands at the origin on the table
 * top (y = 0). `clearance` is the product's half width incl. handles.
 */
export function TableScene({
  clearance,
  labels,
}: {
  clearance: number;
  labels: boolean;
}) {
  const geometry = useSceneGeometry();
  const { tableWidth, tableDepth, tableHeight } = tableSizes;
  const woodPhoto = usePhoto(photos.wood.url);
  const linenPhoto = usePhoto(photos.linen.url);
  const wood = useTiled(
    woodPhoto,
    tableWidth,
    tableDepth,
    photos.wood.spanCm,
    true,
  );
  const leg = useTiled(woodPhoto, 8, tableHeight, photos.wood.spanCm);
  const linen = useTiled(linenPhoto, 46, 34, photos.linen.spanCm);
  const napkin = useTiled(linenPhoto, 9, 20, photos.linen.spanCm);
  const plateX = clearance + 30;
  const apronInset = 6;
  const apronHeight = 9;
  const legX = tableWidth / 2 - apronInset;
  const legZ = tableDepth / 2 - apronInset;
  const legGeometry = useMemo(() => {
    // Square leg tapering towards the floor.
    const g = new THREE.CylinderGeometry(4, 2.6, tableHeight - top, 4, 1);
    g.rotateY(Math.PI / 4);
    return g;
  }, [tableHeight]);
  useEffect(() => () => legGeometry.dispose(), [legGeometry]);
  return (
    <group>
      {/* Solid top: grain on the surface, end grain darker on the edges. */}
      <mesh position={[0, -top / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[tableWidth, top, tableDepth]} />
        <meshPhysicalMaterial
          key={wood?.uuid ?? "plain"}
          map={wood}
          color={wood ? "#ffffff" : "#7a4a2a"}
          roughness={0.48}
          clearcoat={0.25}
          clearcoatRoughness={0.35}
        />
      </mesh>
      {/* Apron under the top, set back from the edge. */}
      {[
        {
          size: [tableWidth - 2 * apronInset, apronHeight, 2.4],
          at: [0, legZ],
        },
        {
          size: [tableWidth - 2 * apronInset, apronHeight, 2.4],
          at: [0, -legZ],
        },
        {
          size: [2.4, apronHeight, tableDepth - 2 * apronInset],
          at: [legX, 0],
        },
        {
          size: [2.4, apronHeight, tableDepth - 2 * apronInset],
          at: [-legX, 0],
        },
      ].map(({ size, at }) => (
        <mesh
          key={`${at[0]}:${at[1]}`}
          position={[at[0], -top - apronHeight / 2, at[1]]}
          castShadow
        >
          <boxGeometry args={size as [number, number, number]} />
          <meshStandardMaterial
            key={leg?.uuid ?? "plain"}
            map={leg}
            color={leg ? "#e9d9cc" : "#6a3f25"}
            roughness={0.55}
          />
        </mesh>
      ))}
      {[
        [legX, legZ],
        [-legX, legZ],
        [legX, -legZ],
        [-legX, -legZ],
      ].map(([lx, lz]) => (
        <mesh
          key={`${lx}:${lz}`}
          geometry={legGeometry}
          position={[lx, -top - (tableHeight - top) / 2, lz]}
          castShadow
        >
          <meshStandardMaterial
            key={leg?.uuid ?? "plain"}
            map={leg}
            color={leg ? "#ffffff" : "#5a3320"}
            roughness={0.5}
          />
        </mesh>
      ))}
      {/* Floor that only shows the table's shadow over the plain backdrop. */}
      <mesh position={[0, -tableHeight, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[600, 600]} />
        <shadowMaterial opacity={0.25} />
      </mesh>
      <Setting
        x={-plateX}
        geometry={geometry}
        linen={linen}
        napkin={napkin}
        labels={labels}
      />
      <Setting
        x={plateX}
        geometry={geometry}
        linen={linen}
        napkin={napkin}
        labels={false}
      />
    </group>
  );
}
