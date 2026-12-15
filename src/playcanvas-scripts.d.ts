declare module 'playcanvas/scripts/esm/camera-controls.mjs' {
  import type { Script, Vec3 } from 'playcanvas';
  export class CameraControls extends Script {
    enableFly: boolean;
    enableOrbit: boolean;
    moveSpeed: number;
    moveFastSpeed: number;
    focusPoint: Vec3;
    reset(focus: Vec3, position: Vec3): void;
  }
}
