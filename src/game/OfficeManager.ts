import * as THREE from 'three';
import type { CompanyData, Department } from '../data/types';
import { CollisionSystem } from './CollisionSystem';
import { InteractionSystem } from './InteractionSystem';
import { PlayerController } from './PlayerController';
import { SaveManager } from './SaveManager';

const ROOM_RADIUS = 24;
const STATION_RADIUS = 15;

export interface OfficeStationInfo {
  id: string;
  kind: 'department' | 'research' | 'exit' | 'tribunal';
  department?: Department;
}

/**
 * Builds and owns each company's office interior scene: a believable office
 * (not a courtroom) with 7-8 department stations, a Research Notes kiosk,
 * an exit, and a locked-until-ready Tribunal door for the final review.
 */
export class OfficeManager {
  private scenes = new Map<string, THREE.Scene>();
  private collisionsByCompany = new Map<string, CollisionSystem>();
  private stationsByCompany = new Map<string, OfficeStationInfo[]>();
  private tribunalMeshByCompany = new Map<string, THREE.Mesh>();

  getOrBuildScene(
    company: CompanyData,
    save: SaveManager,
    callbacks: {
      onDepartment: (dept: Department) => void;
      onResearch: () => void;
      onExit: () => void;
      onTribunal: () => void;
    },
  ): { scene: THREE.Scene; collisions: CollisionSystem; interactions: InteractionSystem } {
    if (!this.scenes.has(company.id)) {
      this.build(company);
    }
    const scene = this.scenes.get(company.id)!;
    const collisions = this.collisionsByCompany.get(company.id)!;
    const interactions = new InteractionSystem();
    this.registerInteractions(company, interactions, save, callbacks);
    return { scene, collisions, interactions };
  }

  private build(company: CompanyData) {
    const t = company.theme;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(t.ground);
    const collisions = new CollisionSystem();

    const hemi = new THREE.HemisphereLight('#ffffff', t.ground, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#fff6e0', 1.0);
    key.position.set(30, 40, 20);
    key.castShadow = true;
    scene.add(key);
    scene.add(new THREE.AmbientLight('#ffffff', 0.35));

    // Floor
    const floorGeo = new THREE.CircleGeometry(ROOM_RADIUS, 40);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ color: t.buildingColor, roughness: 0.85 }));
    floor.receiveShadow = true;
    scene.add(floor);

    // Low perimeter wall for framing (aerial camera means we mostly see the top edge).
    const wallGeo = new THREE.CylinderGeometry(ROOM_RADIUS, ROOM_RADIUS, 3.2, 40, 1, true);
    const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ color: t.secondary, side: THREE.BackSide, roughness: 0.9 }));
    wall.position.y = 1.6;
    scene.add(wall);
    collisions.addSolid({ id: 'office-wall-n', x: 0, z: -ROOM_RADIUS - 1, radius: 3 });

    // Central "account map" table — decorative anchor, not an interactable.
    const table = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.6, 24), new THREE.MeshStandardMaterial({ color: t.primary, roughness: 0.5 }));
    table.position.y = 0.3;
    scene.add(table);
    collisions.addSolid({ id: 'center-table', x: 0, z: 0, radius: 3.4 });

    this.addCompanyDecor(scene, collisions, company);

    // Department desks arranged in a ring.
    const stations: OfficeStationInfo[] = [];
    const n = company.departments.length;
    company.departments.forEach((dept, i) => {
      const angle = (i / n) * Math.PI * 2;
      const x = Math.cos(angle) * STATION_RADIUS;
      const z = Math.sin(angle) * STATION_RADIUS;
      this.buildDeskMesh(scene, x, z, dept, t);
      stations.push({ id: dept.id, kind: 'department', department: dept });
    });

    // Research Notes kiosk near the entrance.
    this.buildKiosk(scene, 0, ROOM_RADIUS - 4, t.accent);
    stations.push({ id: 'research-notes', kind: 'research' });

    // Exit marker back to campus.
    this.buildExitMarker(scene, 0, ROOM_RADIUS - 1.5);
    stations.push({ id: 'exit', kind: 'exit' });

    // Tribunal door — dimmed until unlocked.
    const tribunalMesh = this.buildTribunalDoor(scene, -ROOM_RADIUS + 3, -ROOM_RADIUS + 3, t.primary);
    this.tribunalMeshByCompany.set(company.id, tribunalMesh);
    stations.push({ id: 'tribunal', kind: 'tribunal' });

    this.scenes.set(company.id, scene);
    this.collisionsByCompany.set(company.id, collisions);
    this.stationsByCompany.set(company.id, stations);
  }

  private buildDeskMesh(scene: THREE.Scene, x: number, z: number, dept: Department, theme: CompanyData['theme']) {
    const group = new THREE.Group();
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.3), new THREE.MeshStandardMaterial({ color: dept.deskColor, roughness: 0.5 }));
    desk.position.y = 0.45;
    desk.castShadow = true;
    group.add(desk);
    const marker = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 6), new THREE.MeshStandardMaterial({ color: theme.accent, emissive: theme.accent, emissiveIntensity: 0.4 }));
    marker.position.y = 1.9;
    group.add(marker);
    const guide = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 4, 8), new THREE.MeshStandardMaterial({ color: '#3a3a3a' }));
    guide.position.set(0, 0.95, 0.9);
    group.add(guide);
    group.position.set(x, 0, z);
    scene.add(group);
  }

  private buildKiosk(scene: THREE.Scene, x: number, z: number, accent: string) {
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.6), new THREE.MeshStandardMaterial({ color: '#2e2e2e' }));
    kiosk.position.set(x, 0.8, z);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.9), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.5 }));
    screen.position.set(x, 1.1, z + 0.32);
    scene.add(kiosk, screen);
  }

  private buildExitMarker(scene: THREE.Scene, x: number, z: number) {
    const geo = new THREE.RingGeometry(1.4, 1.8, 24);
    geo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f4efe2', transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
    ring.position.set(x, 0.05, z);
    scene.add(ring);
  }

  private buildTribunalDoor(scene: THREE.Scene, x: number, z: number, primary: string): THREE.Mesh {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 0.4), new THREE.MeshStandardMaterial({ color: '#2b2b33' }));
    frame.position.set(x, 1.7, z);
    scene.add(frame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 0.15), new THREE.MeshStandardMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.05 }));
    door.position.set(x, 1.6, z + 0.25);
    scene.add(door);
    return door;
  }

  private addCompanyDecor(scene: THREE.Scene, collisions: CollisionSystem, company: CompanyData) {
    const t = company.theme;
    switch (company.id) {
      case 'mcg': {
        const acrylic = new THREE.Mesh(new THREE.BoxGeometry(2, 2.4, 0.3), new THREE.MeshStandardMaterial({ color: '#dfe9f2', transparent: true, opacity: 0.55, roughness: 0.1 }));
        acrylic.position.set(-8, 1.2, -12);
        scene.add(acrylic);
        collisions.addSolid({ id: 'mcg-acrylic', x: -8, z: -12, radius: 1.2 });
        const carbonPanel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.2), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.4 }));
        carbonPanel.position.set(8, 0.9, -12);
        scene.add(carbonPanel);
        collisions.addSolid({ id: 'mcg-carbon', x: 8, z: -12, radius: 1.2 });
        break;
      }
      case 'ppg': {
        const swatchColors = ['#0033a0', '#c8501b', '#f5c542', '#1f8a4c'];
        swatchColors.forEach((c, i) => {
          const swatch = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 0.15), new THREE.MeshStandardMaterial({ color: c }));
          swatch.position.set(-9 + i * 1.2, 0.9, -13);
          scene.add(swatch);
        });
        collisions.addSolid({ id: 'ppg-swatch-wall', x: -7.2, z: -13, radius: 3 });
        break;
      }
      case 'solenis': {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 16), new THREE.MeshStandardMaterial({ color: t.primary, metalness: 0.3, roughness: 0.4 }));
        tank.position.set(-9, 1.5, -12);
        scene.add(tank);
        collisions.addSolid({ id: 'solenis-tank', x: -9, z: -12, radius: 1.6 });
        const monitorConsole = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.6), new THREE.MeshStandardMaterial({ color: '#1c2b33' }));
        monitorConsole.position.set(9, 0.55, -12);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshStandardMaterial({ color: t.accent, emissive: t.accent, emissiveIntensity: 0.5 }));
        screen.position.set(9, 0.8, -11.68);
        scene.add(monitorConsole, screen);
        collisions.addSolid({ id: 'solenis-console', x: 9, z: -12, radius: 1.2 });
        break;
      }
      case 'celanese': {
        // Simplified molecule model: acetyl-chain motif via spheres + cylinders.
        const molGroup = new THREE.Group();
        const atomMat = new THREE.MeshStandardMaterial({ color: t.accent });
        const bondMat = new THREE.MeshStandardMaterial({ color: '#888' });
        const positions: [number, number][] = [[0, 0], [1.1, 0.4], [2.2, 0], [3.3, 0.4]];
        positions.forEach(([px, pz], i) => {
          const atom = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), atomMat);
          atom.position.set(px, 1.4, pz);
          molGroup.add(atom);
          if (i > 0) {
            const [prevX, prevZ] = positions[i - 1];
            const midX = (prevX + px) / 2;
            const midZ = (prevZ + pz) / 2;
            const len = Math.hypot(px - prevX, pz - prevZ);
            const bond = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 6), bondMat);
            bond.position.set(midX, 1.4, midZ);
            bond.rotation.z = Math.PI / 2;
            bond.rotation.y = -Math.atan2(pz - prevZ, px - prevX);
            molGroup.add(bond);
          }
        });
        molGroup.position.set(-8, 0, -12);
        scene.add(molGroup);
        collisions.addSolid({ id: 'celanese-molecule', x: -8, z: -12, radius: 2 });
        break;
      }
    }
  }

  private registerInteractions(
    company: CompanyData,
    interactions: InteractionSystem,
    save: SaveManager,
    callbacks: { onDepartment: (dept: Department) => void; onResearch: () => void; onExit: () => void; onTribunal: () => void },
  ) {
    const stations = this.stationsByCompany.get(company.id)!;
    const n = company.departments.length;
    stations.forEach((station) => {
      if (station.kind === 'department' && station.department) {
        const dept = station.department;
        const i = company.departments.findIndex((d) => d.id === dept.id);
        const angle = (i / n) * Math.PI * 2;
        const x = Math.cos(angle) * STATION_RADIUS;
        const z = Math.sin(angle) * STATION_RADIUS;
        const completed = save.get().completedDepartments[company.id].includes(dept.id);
        interactions.register({
          id: `dept-${dept.id}`,
          x,
          z,
          radius: 3.2,
          label: `${completed ? 'Revisit' : 'Talk to'} ${dept.guideName}`,
          onInteract: () => callbacks.onDepartment(dept),
        });
      } else if (station.kind === 'research') {
        interactions.register({ id: 'research-notes', x: 0, z: ROOM_RADIUS - 4, radius: 3.2, label: 'Open Research Notes', onInteract: callbacks.onResearch });
      } else if (station.kind === 'exit') {
        interactions.register({ id: 'exit', x: 0, z: ROOM_RADIUS - 1.5, radius: 3.2, label: `Exit to Campus`, onInteract: callbacks.onExit });
      } else if (station.kind === 'tribunal') {
        const allDone = company.departments.every((d) => save.get().completedDepartments[company.id].includes(d.id));
        interactions.register({
          id: 'tribunal',
          x: -ROOM_RADIUS + 3,
          z: -ROOM_RADIUS + 3,
          radius: 3.2,
          label: allDone ? 'Enter the Final Review Room' : 'Final Review (complete all departments first)',
          locked: !allDone,
          onInteract: callbacks.onTribunal,
        });
      }
    });
  }

  getStations(companyId: CompanyData['id']) {
    return this.stationsByCompany.get(companyId) ?? [];
  }

  getEntryPosition(): { x: number; z: number } {
    return { x: 0, z: ROOM_RADIUS - 3 };
  }

  refreshTribunalGlow(company: CompanyData, save: SaveManager) {
    const mesh = this.tribunalMeshByCompany.get(company.id);
    if (!mesh) return;
    const allDone = company.departments.every((d) => save.get().completedDepartments[company.id].includes(d.id));
    (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = allDone ? 0.8 : 0.05;
  }

  configurePlayerForOffice(player: PlayerController) {
    player.setMode('walk');
  }
}
