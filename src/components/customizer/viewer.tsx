"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { BackSide, NeutralToneMapping, Vector3 } from "three";
import { Measure } from "./measure";
import { TableScene } from "./table-scene";
import { TrayModel, type TrayProps } from "./tray-model";

export type ViewMode = "urun" | "masa";

type ViewerProps = TrayProps & {
  mode: ViewMode;
  showMeasures: boolean;
};

/**
 * Frames the view so `span` cm fits the canvas. Runs when the view or the
 * canvas shape changes, not on every size edit, so growth stays visible.
 */
function CameraRig({ mode, span }: { mode: ViewMode; span: number }) {
  const camera = useThree((state) => state.camera);
  const aspect = useThree(
    (state) => Math.round((state.size.width / state.size.height) * 10) / 10,
  );
  const controls = useThree((state) => state.controls) as {
    target: { set: (x: number, y: number, z: number) => void };
    update: () => void;
  } | null;
  useEffect(() => {
    const vertical = ((camera as { fov?: number }).fov ?? 35) * (Math.PI / 180);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * aspect);
    const half = Math.tan(Math.min(vertical, horizontal) / 2);
    const distance = (span * (mode === "masa" ? 0.4 : 0.52)) / half;
    const dir =
      mode === "masa"
        ? new Vector3(0, 0.5, 0.87)
        : new Vector3(0.32, 0.72, 0.8);
    dir.normalize().multiplyScalar(distance);
    camera.position.copy(dir);
    camera.lookAt(0, 0, 0);
    controls?.target.set(0, 0, 0);
    controls?.update();
    // span is read only when the view or canvas shape changes, on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, aspect, camera, controls]);
  return null;
}

export default function Viewer(props: ViewerProps) {
  const { mode, showMeasures, width, depth, thickness } = props;
  const table = mode === "masa";
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: 35, near: 1, far: 3000, position: [30, 50, 60] }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        // Keeps whites white (ACES greys them out).
        gl.toneMapping = NeutralToneMapping;
      }}
      onPointerMissed={() => {
        document.body.style.cursor = "";
        if (props.editable) {
          props.onSelectText?.(null);
        }
      }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[40, 90, 50]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-bias={-0.0004}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 120, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[200, 200, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[-160, 40, 60]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[120, 60, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#ffe9cf"
          position={[160, 30, -40]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[120, 60, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.6}
          position={[0, 50, 180]}
          scale={40}
        />
        {/* Warm room around the product so metal and gloss reflect light, not black. */}
        <mesh>
          <sphereGeometry
            args={[400, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]}
          />
          <meshBasicMaterial color="#cfc3b3" side={BackSide} />
        </mesh>
        <mesh>
          <sphereGeometry
            args={[400, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]}
          />
          <meshBasicMaterial color="#8f8170" side={BackSide} />
        </mesh>
      </Environment>

      <TrayModel {...props} />

      {table ? (
        <TableScene clearance={width / 2} labels={showMeasures} />
      ) : null}

      {showMeasures ? (
        <>
          <Measure
            from={[-width / 2, 0.05, depth / 2 + 5]}
            to={[width / 2, 0.05, depth / 2 + 5]}
            label={`${width} cm`}
          />
          <Measure
            from={[width / 2 + 5, 0.05, -depth / 2]}
            to={[width / 2 + 5, 0.05, depth / 2]}
            label={`${depth} cm`}
            tick={[1, 0, 0]}
          />
          {table ? null : (
            <Measure
              from={[-width / 2 - 5, 0, depth / 2]}
              to={[-width / 2 - 5, thickness, depth / 2]}
              label={`${thickness} cm`}
              tick={[1, 0, 0]}
            />
          )}
        </>
      ) : null}

      <ContactShadows
        position={[0, 0.01, 0]}
        scale={table ? 220 : 160}
        far={table ? 30 : 20}
        blur={2.4}
        opacity={table ? 0.45 : 0.55}
        resolution={1024}
      />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        minDistance={20}
        maxDistance={table ? 420 : 220}
        maxPolarAngle={Math.PI / 2.1}
      />
      <CameraRig
        mode={mode}
        span={table ? 2 * (width / 2 + 62) : Math.max(width + 22, depth * 1.3)}
      />
    </Canvas>
  );
}
