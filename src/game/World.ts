import * as THREE from 'three';
import { COMPANIES } from '../data/companies';
import type { CompanyData } from '../data/types';
import { CollisionSystem } from './CollisionSystem';
import { CAMPUS_RADIUS, ENTRANCE_TRIGGER_RADIUS, WORLD_SIZE } from './constants';

export interface EntranceInfo {
  companyId: CompanyData['id'];
  companyName: string;
  position: THREE.Vector3;
  doorPosition: THREE.Vector3;
}

/**
 * Builds and owns the overworld 3D scene: ground, roads, water, trees, the
 * four company campuses (visually distinct), and the central Learning Clinic.
 * Also registers all solid + entrance-trigger colliders with the
 * CollisionSystem so entry detection never relies on "distance from centre".
 */
export class World {
  readonly scene: THREE.Scene;
  readonly entrances: EntranceInfo[] = [];
  readonly clueMarkers: { id: string; position: THREE.Vector3; discovered: boolean }[] = [];
  private campusGroups = new Map<CompanyData['id'], THREE.Group>();

  constructor(private collisions: CollisionSystem) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#bcd7c8');
    this.scene.fog = new THREE.Fog('#bcd7c8', 140, 260);
    this.buildLighting();
    this.buildGround();
    this.buildRoads();
    this.buildWater();
    this.buildTrees();
    this.buildHub();
    for (const company of COMPANIES) this.buildCampus(company);
  }

  private buildLighting() {
    const hemi = new THREE.HemisphereLight('#eaf6ff', '#3a4a3f', 0.85);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff3d6', 1.15);
    sun.position.set(60, 90, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -140;
    sun.shadow.camera.right = 140;
    sun.shadow.camera.top = 140;
    sun.shadow.camera.bottom = -140;
    sun.shadow.camera.far = 260;
    this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight('#ffffff', 0.25));
  }

  private buildGround() {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: '#6fa06f', roughness: 1 });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Subtle ground grid texture via a second slightly-inset plane grid helper.
    const grid = new THREE.GridHelper(WORLD_SIZE, 48, '#5c8a5c', '#5c8a5c');
    (grid.material as THREE.Material).opacity = 0.12;
    (grid.material as THREE.Material).transparent = true;
    grid.position.y = 0.01;
    this.scene.add(grid);
  }

  private buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({ color: '#8b8378', roughness: 0.95 });
    const targets: [number, number][] = [
      [-70, -70],
      [70, -70],
      [-70, 70],
      [70, 70],
    ];
    for (const [tx, tz] of targets) {
      const length = Math.hypot(tx, tz);
      const geo = new THREE.PlaneGeometry(4.5, length);
      geo.rotateX(-Math.PI / 2);
      const road = new THREE.Mesh(geo, roadMat);
      road.position.set(tx / 2, 0.02, tz / 2);
      road.rotation.y = Math.atan2(tx, tz);
      road.receiveShadow = true;
      this.scene.add(road);
    }
  }

  private buildWater() {
    const geo = new THREE.CircleGeometry(16, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: '#3f7fa6', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.88 });
    const pond = new THREE.Mesh(geo, mat);
    pond.position.set(0, 0.03, -34);
    this.scene.add(pond);
    this.collisions.addSolid({ id: 'pond', x: 0, z: -34, radius: 16 });
  }

  private buildTrees() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4632' });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#3f7a4a' });
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 90; i++) {
      const angle = rand() * Math.PI * 2;
      const r = 20 + rand() * 95;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      // Skip trees too close to roads/campuses/hub.
      if (Math.hypot(x, z) < 18) continue;
      if (this.isNearAnyCampus(x, z, CAMPUS_RADIUS + 6)) continue;
      const group = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6), trunkMat);
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 8), leafMat);
      leaves.position.y = 3.2;
      leaves.castShadow = true;
      group.add(trunk, leaves);
      group.position.set(x, 0, z);
      this.scene.add(group);
      this.collisions.addSolid({ id: `tree-${i}`, x, z, radius: 0.9 });
    }
  }

  private isNearAnyCampus(x: number, z: number, threshold: number) {
    const spots: [number, number][] = [
      [-70, -70],
      [70, -70],
      [-70, 70],
      [70, 70],
      [0, 0],
    ];
    return spots.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < threshold);
  }

  private buildHub() {
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: '#e9e2d0', roughness: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.5, 1.2, 24), baseMat);
    base.position.y = 0.6;
    base.receiveShadow = true;
    group.add(base);

    const pavilion = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.5, 4, 16),
      new THREE.MeshStandardMaterial({ color: '#f4efe2', roughness: 0.6 }),
    );
    pavilion.position.y = 3.2;
    pavilion.castShadow = true;
    group.add(pavilion);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.4, 16), new THREE.MeshStandardMaterial({ color: '#2f6b52' }));
    roof.position.y = 6.9;
    roof.castShadow = true;
    group.add(roof);

    // Four glowing "book" pylons pointing toward each campus — the Learning Clinic.
    const pylonMat = new THREE.MeshStandardMaterial({ color: '#3a6fa0', emissive: '#3a6fa0', emissiveIntensity: 0.35 });
    const dirs: [number, number][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (const [dx, dz] of dirs) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 0.9), pylonMat);
      pylon.position.set(dx * 5.5, 1.2, dz * 5.5);
      pylon.lookAt(dx * 40, 1.2, dz * 40);
      group.add(pylon);
    }

    this.scene.add(group);
    this.collisions.addSolid({ id: 'hub', x: 0, z: 0, radius: 7.2 });
  }

  private buildCampus(company: CompanyData) {
    const { x, z } = company.worldPosition;
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const groundMat = new THREE.MeshStandardMaterial({ color: company.theme.ground, roughness: 1 });
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(CAMPUS_RADIUS, 32), groundMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.015;
    plaza.receiveShadow = true;
    group.add(plaza);

    switch (company.id) {
      case 'mcg':
        this.buildMitsubishiCampus(group, company);
        break;
      case 'ppg':
        this.buildPPGCampus(group, company);
        break;
      case 'solenis':
        this.buildSolenisCampus(group, company);
        break;
      case 'celanese':
        this.buildCelaneseCampus(group, company);
        break;
    }

    // Signage
    const sign = this.buildSign(company);
    sign.position.set(0, 4, CAMPUS_RADIUS - 3);
    group.add(sign);

    this.scene.add(group);
    this.campusGroups.set(company.id, group);

    // Building footprint collider (blocks movement).
    this.collisions.addSolid({ id: `${company.id}-building`, x, z, radius: 8.5 });

    // Explicit entrance trigger volume — offset toward the plaza edge (the "door"), not the building centre.
    const doorLocalOffset = new THREE.Vector3(0, 0, CAMPUS_RADIUS - 10);
    const doorWorld = doorLocalOffset.clone().add(new THREE.Vector3(x, 0, z));
    this.collisions.addTrigger({ id: `${company.id}-entrance`, x: doorWorld.x, z: doorWorld.z, radius: ENTRANCE_TRIGGER_RADIUS });

    // Visible entrance marker (glowing ring on the ground).
    const ringGeo = new THREE.RingGeometry(ENTRANCE_TRIGGER_RADIUS - 0.3, ENTRANCE_TRIGGER_RADIUS, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: company.theme.accent, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(doorLocalOffset.x, 0.05, doorLocalOffset.z);
    group.add(ring);

    this.entrances.push({
      companyId: company.id,
      companyName: company.shortName,
      position: new THREE.Vector3(x, 0, z),
      doorPosition: doorWorld,
    });

    // A discoverable "clue" marker near each campus for the minimap/evidence teaser.
    const cluePos = new THREE.Vector3(x + 6, 0, z - 6);
    this.clueMarkers.push({ id: `${company.id}-clue`, position: cluePos, discovered: false });
  }

  private buildSign(company: CompanyData): THREE.Group {
    const group = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4, 8), new THREE.MeshStandardMaterial({ color: '#333' }));
    post.position.y = -2;
    group.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 0.3), new THREE.MeshStandardMaterial({ color: company.theme.primary }));
    group.add(board);
    return group;
  }

  private buildMitsubishiCampus(group: THREE.Group, company: CompanyData) {
    const t = company.theme;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(11, 6, 8),
      new THREE.MeshStandardMaterial({ color: t.buildingColor, roughness: 0.7 }),
    );
    building.position.y = 3;
    building.castShadow = true;
    group.add(building);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.6, 9.2), new THREE.MeshStandardMaterial({ color: t.roofColor }));
    roof.position.y = 6.3;
    roof.castShadow = true;
    group.add(roof);

    // Three-diamond emblem, simplified as three rotated red squares on the facade.
    const diamondMat = new THREE.MeshStandardMaterial({ color: t.primary, emissive: t.primary, emissiveIntensity: 0.15 });
    for (let i = -1; i <= 1; i++) {
      const diamond = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.15), diamondMat);
      diamond.rotation.z = Math.PI / 4;
      diamond.position.set(i * 1.6, 4.2, 4.05);
      group.add(diamond);
    }

    // Torii-inspired entrance gate accent (not a real torii — original stylization).
    const gateMat = new THREE.MeshStandardMaterial({ color: t.primary });
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 8), gateMat);
    legL.position.set(-3, 2, CAMPUS_RADIUS - 10);
    const legR = legL.clone();
    legR.position.x = 3;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7, 0.4, 0.4), gateMat);
    beam.position.set(0, 4, CAMPUS_RADIUS - 10);
    group.add(legL, legR, beam);

    // Raked gravel garden accents (small stone circles).
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#d8d3c4' });
    for (let i = 0; i < 5; i++) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.25, 10), stoneMat);
      stone.position.set(-8 + i * 1.6, 0.15, -6);
      group.add(stone);
    }
  }

  private buildPPGCampus(group: THREE.Group, company: CompanyData) {
    const t = company.theme;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(10, 7, 9),
      new THREE.MeshStandardMaterial({ color: t.buildingColor, roughness: 0.4, metalness: 0.1 }),
    );
    building.position.y = 3.5;
    building.castShadow = true;
    group.add(building);

    // Color-swatch facade stripes — PPG's coatings/color identity.
    const swatchColors = ['#0033a0', '#c8501b', '#f5c542', '#1f8a4c', '#8a1f6b'];
    swatchColors.forEach((c, i) => {
      const swatch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.4, 0.2), new THREE.MeshStandardMaterial({ color: c }));
      swatch.position.set(-4 + i * 2, 3.4, 4.55);
      group.add(swatch);
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.5, 10.2), new THREE.MeshStandardMaterial({ color: t.roofColor }));
    roof.position.y = 7.25;
    group.add(roof);

    // Glass atrium tower accent.
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(2, 2, 9, 12),
      new THREE.MeshStandardMaterial({ color: '#bcdcf0', transparent: true, opacity: 0.6, metalness: 0.4, roughness: 0.1 }),
    );
    tower.position.set(6, 4.5, -2);
    tower.castShadow = true;
    group.add(tower);
  }

  private buildSolenisCampus(group: THREE.Group, company: CompanyData) {
    const t = company.theme;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(10, 5.5, 8),
      new THREE.MeshStandardMaterial({ color: t.buildingColor, roughness: 0.5 }),
    );
    building.position.y = 2.75;
    building.castShadow = true;
    group.add(building);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.5, 9.2), new THREE.MeshStandardMaterial({ color: t.roofColor }));
    roof.position.y = 5.75;
    group.add(roof);

    // Water tower with droplet cap — Solenis' visual signature.
    const towerMat = new THREE.MeshStandardMaterial({ color: t.primary, metalness: 0.3, roughness: 0.4 });
    const towerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 8), new THREE.MeshStandardMaterial({ color: '#8a8a8a' }));
    towerLeg.position.set(6.5, 3, -3);
    group.add(towerLeg);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3, 16), towerMat);
    tank.position.set(6.5, 7.5, -3);
    tank.castShadow = true;
    group.add(tank);
    const droplet = new THREE.Mesh(new THREE.ConeGeometry(1, 1.6, 12), new THREE.MeshStandardMaterial({ color: t.accent, emissive: t.accent, emissiveIntensity: 0.3 }));
    droplet.rotation.x = Math.PI;
    droplet.position.set(6.5, 9.8, -3);
    group.add(droplet);

    // Small reflecting channel suggesting flowing/treated water.
    const channelGeo = new THREE.PlaneGeometry(2.2, 12);
    channelGeo.rotateX(-Math.PI / 2);
    const channel = new THREE.Mesh(channelGeo, new THREE.MeshStandardMaterial({ color: '#4fb8d8', transparent: true, opacity: 0.75 }));
    channel.position.set(-7, 0.05, 0);
    group.add(channel);
  }

  private buildCelaneseCampus(group: THREE.Group, company: CompanyData) {
    const t = company.theme;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 6.5, 8.5),
      new THREE.MeshStandardMaterial({ color: t.buildingColor, roughness: 0.6 }),
    );
    building.position.y = 3.25;
    building.castShadow = true;
    group.add(building);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.5, 9.5), new THREE.MeshStandardMaterial({ color: t.roofColor }));
    roof.position.y = 6.75;
    group.add(roof);

    // Hexagonal acetyl-chain silo cluster — Celanese's visual signature.
    const siloMat = new THREE.MeshStandardMaterial({ color: t.primary, metalness: 0.35, roughness: 0.35 });
    for (let i = 0; i < 3; i++) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 5 + i * 0.6, 6), siloMat);
      silo.position.set(6.5 - i * 2.2, 2.5 + i * 0.3, -3.5);
      silo.castShadow = true;
      group.add(silo);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.8, 6), new THREE.MeshStandardMaterial({ color: t.accent }));
      cap.position.set(silo.position.x, silo.position.y + (5 + i * 0.6) / 2 + 0.4, silo.position.z);
      group.add(cap);
    }
    // Connecting pipe.
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 5.2, 8), new THREE.MeshStandardMaterial({ color: '#555' }));
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(4.4, 3.4, -3.5);
    group.add(pipe);
  }

  getCampusGroup(id: CompanyData['id']) {
    return this.campusGroups.get(id)!;
  }
}
