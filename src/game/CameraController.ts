import * as THREE from 'three';
import { CAMERA_HEIGHT, CAMERA_LERP } from './constants';

/**
 * Fixed-angle aerial camera (Dota/strategy-game style). Orthographic so scale
 * stays consistent across the visible field. Follows the player's position
 * smoothly but NEVER rotates with the player's heading — this is what keeps
 * the view stable while V's bicycle turns freely underneath it.
 */
export class CameraController {
  readonly camera: THREE.OrthographicCamera;
  private target = new THREE.Vector3();
  private current = new THREE.Vector3();
  private zoom = 1;

  constructor(aspect: number) {
    const viewSize = 26;
    this.camera = new THREE.OrthographicCamera(
      (-viewSize * aspect) / 2,
      (viewSize * aspect) / 2,
      viewSize / 2,
      -viewSize / 2,
      0.1,
      400,
    );
    this.camera.position.set(0, CAMERA_HEIGHT, CAMERA_HEIGHT * 0.62);
    this.camera.lookAt(0, 0, 0);
  }

  setAspect(aspect: number, viewSize = 26) {
    this.camera.left = (-viewSize * aspect * this.zoom) / 2;
    this.camera.right = (viewSize * aspect * this.zoom) / 2;
    this.camera.top = (viewSize * this.zoom) / 2;
    this.camera.bottom = (-viewSize * this.zoom) / 2;
    this.camera.updateProjectionMatrix();
  }

  follow(x: number, z: number, dt: number) {
    this.target.set(x, 0, z);
    const t = 1 - Math.exp(-CAMERA_LERP * dt);
    this.current.lerp(this.target, t);
    this.camera.position.set(this.current.x, CAMERA_HEIGHT, this.current.z + CAMERA_HEIGHT * 0.62);
    this.camera.lookAt(this.current.x, 0, this.current.z);
  }

  snapTo(x: number, z: number) {
    this.current.set(x, 0, z);
    this.camera.position.set(x, CAMERA_HEIGHT, z + CAMERA_HEIGHT * 0.62);
    this.camera.lookAt(x, 0, z);
  }
}
