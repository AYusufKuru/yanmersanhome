"use client";

import { Line } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

type Point = [number, number, number];

/** Screen-sized label drawn into a sprite (always on top, no DOM). */
function Label({
  position,
  text,
  dark,
}: {
  position: Point;
  text: string;
  dark: boolean;
}) {
  const { texture, aspect } = useMemo(() => {
    const scale = 3;
    const fontSize = 13 * scale;
    const canvas = document.createElement("canvas");
    const measure = canvas.getContext("2d");
    const font = `500 ${fontSize}px system-ui, sans-serif`;
    let width = 120;
    if (measure) {
      measure.font = font;
      width = Math.ceil(measure.measureText(text).width) + 20 * scale;
    }
    const height = 24 * scale;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = dark ? "#4a3426" : "rgba(255, 252, 248, 0.96)";
      ctx.strokeStyle = dark ? "#4a3426" : "#e7d7c6";
      ctx.lineWidth = scale;
      ctx.beginPath();
      ctx.roundRect(
        scale / 2,
        scale / 2,
        width - scale,
        height - scale,
        height / 2,
      );
      ctx.fill();
      ctx.stroke();
      ctx.font = font;
      ctx.fillStyle = dark ? "#fbf6ef" : "#4a3426";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, width / 2, height / 2 + scale);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return { texture: map, aspect: width / height };
  }, [text, dark]);
  useEffect(() => () => texture.dispose(), [texture]);
  const h = 0.024;
  return (
    <sprite position={position} scale={[h * aspect, h, 1]} renderOrder={10}>
      <spriteMaterial
        map={texture}
        sizeAttenuation={false}
        depthTest={false}
        transparent
      />
    </sprite>
  );
}

/** Dimension line with end ticks and a centred label, all in cm. */
export function Measure({
  from,
  to,
  label,
  tick = [0, 0, 1],
}: {
  from: Point;
  to: Point;
  label: string;
  /** Direction of the end ticks. */
  tick?: Point;
}) {
  const t = (p: Point, s: number): Point => [
    p[0] + tick[0] * s,
    p[1] + tick[1] * s,
    p[2] + tick[2] * s,
  ];
  const mid: Point = [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2,
    (from[2] + to[2]) / 2,
  ];
  return (
    <group>
      <Line points={[from, to]} color="#4a3426" lineWidth={1.4} />
      <Line
        points={[t(from, -1), t(from, 1)]}
        color="#4a3426"
        lineWidth={1.4}
      />
      <Line points={[t(to, -1), t(to, 1)]} color="#4a3426" lineWidth={1.4} />
      <Label position={mid} text={label} dark />
    </group>
  );
}

export function Tag({ position, label }: { position: Point; label: string }) {
  return <Label position={position} text={label} dark={false} />;
}
