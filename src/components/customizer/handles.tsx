"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HandleId } from "@/lib/customizer/demo-product";

/**
 * Top-mounted bar handles modelled from the product photos, in cm. Each
 * handle stands on two posts, its bar running along the short edge.
 */
/** Hole centre to hole centre. */
const postSpacing = 9.6;
/** Overall handle length, end to end. */
const handleLength = 16;
/** Height above the stone, to the top of the bar. */
const handleHeight = 3;
/** Bar (grip) diameter. */
const barDiameter = 1;
const barRadius = barDiameter / 2;
/** Bar axis height. */
const barHeight = handleHeight - barRadius;
/** Post centre distance from the short edge. */
export const handleInset = 3;

type Profile = [number, number][];

/** Lathe around y. `alongZ` turns it to lie on the bar axis instead. */
function lathe(profile: Profile, alongZ = false, segments = 48) {
  const geometry = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  if (alongZ) {
    geometry.rotateX(Math.PI / 2);
  }
  return geometry;
}

function band(inner: number, outer: number, width: number) {
  const w = width / 2;
  const e = Math.min(0.04, w / 3);
  return lathe(
    [
      [inner, -w],
      [outer - e, -w],
      [outer, -w + e],
      [outer, w - e],
      [outer - e, w],
      [inner, w],
      [inner, -w],
    ],
    true,
  );
}

/** Straight bar of the given length and radius with eased ends. */
function bar(length: number, radius: number, segments = 48) {
  const l = length / 2;
  const e = Math.min(0.08, radius / 4);
  return lathe(
    [
      [0, -l],
      [radius - e, -l],
      [radius, -l + e],
      [radius, l - e],
      [radius - e, l],
      [0, l],
    ],
    true,
    segments,
  );
}

/** Plain straight post down to the stone (steel handle). */
const straightPost: Profile = [
  [0, 0],
  [0.34, 0],
  [0.34, barHeight],
  [0, barHeight],
];

/** Gold post: straight stem down to the stone, flared top under the bar. */
const goldPost: Profile = [
  [0, 0],
  [0.3, 0],
  [0.3, barHeight - 0.6],
  [0.4, barHeight - 0.2],
  [0.4, barHeight],
  [0, barHeight],
];

/** Gold spindle finial (length 1, max radius 1), scaled where used. */
const finial: Profile = [
  [0, 0],
  [1, 0],
  [1, 0.09],
  [0.68, 0.16],
  [0.68, 0.27],
  [0.97, 0.35],
  [0.68, 0.42],
  [0.48, 0.58],
  [0.61, 0.69],
  [0.42, 0.78],
  [0.48, 0.89],
  [0.26, 0.98],
  [0, 1],
];

/** Gold cup that holds the bead string next to each post (0.45 long). */
const collar: Profile = [
  [0, 0],
  [0.34, 0],
  [0.4, 0.1],
  [0.52, 0.34],
  [0.55, 0.45],
  [0, 0.45],
];

type Part = {
  geometry: THREE.BufferGeometry;
  material: "metal" | "bead" | "acrylic";
  position?: [number, number, number];
  rotation?: [number, number, number];
};

function steelParts(): Part[] {
  const half = postSpacing / 2;
  const post = lathe(straightPost);
  return [
    {
      geometry: bar(handleLength, barRadius),
      material: "metal",
      position: [0, barHeight, 0],
    },
    { geometry: post, material: "metal", position: [0, 0, -half] },
    { geometry: post, material: "metal", position: [0, 0, half] },
  ];
}

function goldPosts(): Part[] {
  const half = postSpacing / 2;
  const post = lathe(goldPost);
  // Finials run from just inside the post to the handle ends.
  const from = half - 0.3;
  const length = handleLength / 2 - from;
  const end = lathe(
    finial.map(([r, z]) => [r * 0.46, z * length]),
    true,
  );
  return [
    { geometry: post, material: "metal", position: [0, 0, -half] },
    { geometry: post, material: "metal", position: [0, 0, half] },
    { geometry: end, material: "metal", position: [0, barHeight, from] },
    {
      geometry: end,
      material: "metal",
      position: [0, barHeight, -from],
      rotation: [0, Math.PI, 0],
    },
  ];
}

function beadedParts(): Part[] {
  const half = postSpacing / 2;
  const radius = barRadius;
  const pitch = radius * 2.06;
  // As many beads as fit between the gold cups.
  const room = 2 * (half - 0.65);
  const count = Math.max(1, Math.floor(room / pitch));
  const bead = new THREE.SphereGeometry(radius, 32, 24);
  const ring = band(0.26, 0.36, 0.1);
  const cup = lathe(collar, true);
  const parts: Part[] = [
    ...goldPosts(),
    {
      geometry: bar(postSpacing, 0.26, 24),
      material: "metal",
      position: [0, barHeight, 0],
    },
    {
      geometry: cup,
      material: "metal",
      position: [0, barHeight, -half + 0.2],
    },
    {
      geometry: cup,
      material: "metal",
      position: [0, barHeight, half - 0.2],
      rotation: [0, Math.PI, 0],
    },
  ];
  for (let i = 0; i < count; i += 1) {
    const z = (i - (count - 1) / 2) * pitch;
    parts.push({
      geometry: bead,
      material: "bead",
      position: [0, barHeight, z],
    });
    if (i < count - 1) {
      parts.push({
        geometry: ring,
        material: "metal",
        position: [0, barHeight, z + pitch / 2],
      });
    }
  }
  return parts;
}

function acrylicParts(): Part[] {
  const half = postSpacing / 2;
  const thin = band(barRadius, barRadius + 0.15, 0.22);
  const wide = band(barRadius, barRadius + 0.18, 0.38);
  const post = lathe(goldPost);
  const parts: Part[] = [
    {
      geometry: bar(handleLength, barRadius, 40),
      material: "acrylic",
      position: [0, barHeight, 0],
    },
    { geometry: post, material: "metal", position: [0, 0, -half] },
    { geometry: post, material: "metal", position: [0, 0, half] },
  ];
  for (const side of [-1, 1]) {
    const at = side * half;
    parts.push(
      { geometry: wide, material: "metal", position: [0, barHeight, at] },
      {
        geometry: thin,
        material: "metal",
        position: [0, barHeight, at - side * 0.8],
      },
      {
        geometry: thin,
        material: "metal",
        position: [0, barHeight, at + side * 0.6],
      },
      {
        geometry: thin,
        material: "metal",
        position: [0, barHeight, at + side * 1.0],
      },
    );
  }
  return parts;
}

function buildParts(handle: HandleId): Part[] {
  switch (handle) {
    case "celik":
      return steelParts();
    case "boncuk":
      return beadedParts();
    case "akrilik":
      return acrylicParts();
    default:
      return [];
  }
}

function HandleMesh({ parts, handle }: { parts: Part[]; handle: HandleId }) {
  const steel = handle === "celik";
  return (
    <group>
      {parts.map((part, index) => (
        <mesh
          key={index}
          geometry={part.geometry}
          position={part.position}
          rotation={part.rotation}
          castShadow
        >
          {part.material === "metal" ? (
            steel ? (
              <meshPhysicalMaterial
                color="#a4a7ab"
                metalness={1}
                roughness={0.36}
                anisotropy={0.35}
                envMapIntensity={0.55}
              />
            ) : (
              <meshPhysicalMaterial
                color="#f0c35a"
                metalness={1}
                roughness={0.14}
                clearcoat={0.4}
              />
            )
          ) : part.material === "bead" ? (
            <meshPhysicalMaterial
              color="#fbfaf7"
              roughness={0.08}
              clearcoat={1}
              clearcoatRoughness={0.05}
            />
          ) : (
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={1}
              thickness={1.4}
              ior={1.49}
              roughness={0.03}
              attenuationColor="#eef7f6"
              attenuationDistance={6}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}

/** Both handles, placed on the top face along the short edges. */
export function Handles({
  handle,
  width,
  thickness,
}: {
  handle: HandleId;
  width: number;
  thickness: number;
}) {
  const parts = useMemo(() => buildParts(handle), [handle]);
  useEffect(
    () => () => {
      for (const geometry of new Set(parts.map((p) => p.geometry))) {
        geometry.dispose();
      }
    },
    [parts],
  );
  if (parts.length === 0) {
    return null;
  }
  const x = width / 2 - handleInset;
  return (
    <>
      <group position={[-x, thickness, 0]}>
        <HandleMesh parts={parts} handle={handle} />
      </group>
      <group position={[x, thickness, 0]}>
        <HandleMesh parts={parts} handle={handle} />
      </group>
    </>
  );
}
