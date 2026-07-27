import * as THREE from 'three';
import { COMPANIES, getCompany } from '../data/companies';
import type { CompanyData, Department } from '../data/types';
import { CameraController } from './CameraController';
import { CollisionSystem } from './CollisionSystem';
import { World } from './World';
import { PlayerController } from './PlayerController';
import { InputManager } from './InputManager';
import { InteractionSystem } from './InteractionSystem';
import { CutsceneManager } from './CutsceneManager';
import { OfficeManager } from './OfficeManager';
import { DialogueManager } from './DialogueManager';
import { QuizManager } from './QuizManager';
import { SaveManager } from './SaveManager';
import { AudioManager } from './AudioManager';
import { HUD } from '../ui/HUD';
import { Minimap } from '../ui/Minimap';
import { MenuUI } from '../ui/MenuUI';
import { DebugMenu } from '../ui/DebugMenu';
import { ResearchNotesUI } from '../ui/ResearchNotesUI';
import { EvidenceUI } from '../ui/EvidenceUI';
import type { GameState, CompanyId } from './constants';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;

  private overworldCollisions = new CollisionSystem();
  private world: World;
  private player: PlayerController;
  private camera: CameraController;
  private input = new InputManager();
  private overworldInteractions = new InteractionSystem();

  private officeManager = new OfficeManager();
  private officeCollisions: CollisionSystem | null = null;
  private officeInteractions: InteractionSystem | null = null;
  private officeScene: THREE.Scene | null = null;

  private cutsceneManager = new CutsceneManager();
  private dialogueManager = new DialogueManager();
  private quizManager = new QuizManager();
  private saveManager = new SaveManager();
  private audio = new AudioManager();

  private hud: HUD;
  private minimap: Minimap;
  private menuUi = new MenuUI();
  private debugMenu = new DebugMenu();
  private researchNotesUi = new ResearchNotesUI();
  private notebookUi = new EvidenceUI();

  private state: GameState = 'loading';
  private currentCompany: CompanyData | null = null;
  private debugColliderGroup: THREE.Group | null = null;
  private lastTime = performance.now();

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.world = new World(this.overworldCollisions);
    this.player = new PlayerController(this.overworldCollisions);
    this.world.scene.add(this.player.group);

    this.camera = new CameraController(window.innerWidth / window.innerHeight);

    this.hud = new HUD({
      onInteract: () => this.handleInteract(),
      onMenu: () => this.openMenu(),
      onMute: () => this.toggleMute(),
      onJoystickMove: (x, y) => this.input.setJoystickVector(x, y),
    });
    this.minimap = new Minimap(document.getElementById('minimap-root')!);
    this.minimap.setEntrances(this.world.entrances);
    this.minimap.setClues(this.world.clueMarkers.map((c) => ({ id: c.id, x: c.position.x, z: c.position.z })));

    this.registerOverworldEntrances();
    this.overworldInteractions.onChange((current) => this.hud.setInteractPrompt(current ? current.label : null));

    this.input.onInteract(() => this.handleInteract());
    this.input.onPause(() => this.openMenu());

    this.audio.setMuted(this.saveManager.get().settings.muted);
    document.getElementById('btn-mute')?.setAttribute('aria-pressed', String(this.saveManager.get().settings.muted));

    window.addEventListener('resize', () => this.onResize());
    this.onResize();

    this.restorePosition();
    this.boot();
  }

  private restorePosition() {
    const { x, z } = this.saveManager.get().lastPosition;
    this.player.setPosition(x, z);
    this.camera.snapTo(x, z);
  }

  private registerOverworldEntrances() {
    for (const entrance of this.world.entrances) {
      // Explicit closure over the entrance's own companyId — this is what makes it
      // structurally impossible for the wrong company's cutscene to open here.
      const companyId = entrance.companyId;
      const companyName = entrance.companyName;
      this.overworldInteractions.register({
        id: `entrance-${companyId}`,
        x: entrance.doorPosition.x,
        z: entrance.doorPosition.z,
        radius: 9,
        label: `Enter ${companyName}`,
        onInteract: () => this.openCutscene(companyId),
      });
    }
  }

  private async boot() {
    const fill = document.getElementById('loading-bar-fill')!;
    const text = document.getElementById('loading-text')!;
    const steps = ['Loading world…', 'Building campuses…', 'Warming up the bicycle…', 'Preparing offices…', 'Ready.'];
    for (let i = 0; i < steps.length; i++) {
      text.textContent = steps[i];
      fill.style.width = `${((i + 1) / steps.length) * 100}%`;
      await new Promise((r) => setTimeout(r, 160));
    }
    document.getElementById('loading-screen')!.classList.add('hidden');
    this.enterOverworld();
    this.hud.mountJoystick();
    requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'overworld') {
      const move = this.input.getMovementVector();
      this.player.update(dt, move, this.overworldCollisions);
      this.camera.follow(this.player.x, this.player.z, dt);
      this.overworldInteractions.update(this.player.x, this.player.z);
      this.minimap.render(this.player.x, this.player.z, this.player.heading);
      this.saveManager.savePosition(this.player.x, this.player.z);
      this.renderer.render(this.world.scene, this.camera.camera);
    } else if (this.state === 'cutscene') {
      this.cutsceneManager.update(dt, this.camera);
      this.renderer.render(this.world.scene, this.camera.camera);
    } else if (this.state === 'office' || this.state === 'dialogue' || this.state === 'quiz') {
      if (this.state === 'office' && this.officeCollisions && this.officeInteractions) {
        const move = this.input.getMovementVector();
        this.player.update(dt, move, this.officeCollisions);
        this.camera.follow(this.player.x, this.player.z, dt);
        this.officeInteractions.update(this.player.x, this.player.z);
      }
      if (this.officeScene) this.renderer.render(this.officeScene, this.camera.camera);
    }

    requestAnimationFrame(this.loop);
  };

  private handleInteract() {
    if (this.state === 'overworld') this.overworldInteractions.triggerCurrent();
    else if (this.state === 'office') this.officeInteractions?.triggerCurrent();
  }

  // ---------------- State transitions ----------------

  private enterOverworld() {
    this.state = 'overworld';
    this.player.setMode('bicycle');
    this.player.frozen = false;
    this.hud.setVisible(true);
    this.hud.setTouchControlsVisible(true);
    this.hud.mountJoystick();
    this.minimap.setVisible(true);
    this.audio.startAmbient('campus');
  }

  private openCutscene(companyId: CompanyId) {
    // Explicit id -> company data mapping (never inferred from filenames/assets).
    const company = getCompany(companyId);
    this.currentCompany = company;
    this.state = 'cutscene';
    this.player.frozen = true;
    this.hud.setVisible(false);
    this.hud.setTouchControlsVisible(false);
    this.minimap.setVisible(false);
    this.cutsceneManager.begin(company, this.camera, this.audio, (enterOffice) => {
      if (enterOffice) this.enterOffice(companyId);
      else this.exitCutsceneToOverworld();
    });
  }

  private exitCutsceneToOverworld() {
    this.enterOverworld();
    this.camera.snapTo(this.player.x, this.player.z);
  }

  private enterOffice(companyId: CompanyId) {
    const company = getCompany(companyId);
    this.currentCompany = company;
    const { scene, collisions, interactions } = this.officeManager.getOrBuildScene(company, this.saveManager, {
      onDepartment: (dept) => this.startDepartment(company, dept),
      onResearch: () => this.openResearchNotes(company),
      onExit: () => this.exitOfficeToOverworld(company),
      onTribunal: () => this.startFinalQuiz(company),
    });
    this.officeScene = scene;
    this.officeCollisions = collisions;
    this.officeInteractions = interactions;
    this.officeInteractions.onChange((current) => this.hud.setInteractPrompt(current ? current.label : null));

    this.state = 'office';
    this.officeManager.configurePlayerForOffice(this.player);
    this.player.frozen = false;
    const entry = this.officeManager.getEntryPosition();
    this.player.setPosition(entry.x, entry.z);
    this.camera.snapTo(entry.x, entry.z);

    this.hud.setVisible(true);
    this.hud.setTouchControlsVisible(true);
    this.hud.mountJoystick();
    this.minimap.setVisible(false); // Minimap hides inside offices, per spec.
    this.audio.startAmbient('office');
  }

  private exitOfficeToOverworld(company: CompanyData) {
    const entrance = this.world.entrances.find((e) => e.companyId === company.id)!;
    this.enterOverworld();
    this.player.setPosition(entrance.doorPosition.x, entrance.doorPosition.z + 4);
    this.camera.snapTo(this.player.x, this.player.z);
  }

  private startDepartment(company: CompanyData, dept: Department) {
    this.state = 'dialogue';
    this.player.frozen = true;
    this.hud.setInteractPrompt(null);
    this.dialogueManager.runDepartment(
      company.id,
      dept,
      this.saveManager,
      this.audio,
      this.saveManager.get().settings.reducedMotion,
      () => {
        this.officeManager.refreshTribunalGlow(company, this.saveManager);
        this.backToOfficeFromOverlay(company);
      },
      () => this.backToOfficeFromOverlay(company),
    );
  }

  private backToOfficeFromOverlay(company: CompanyData) {
    // Re-enter to refresh interaction labels (Talk -> Revisit) and tribunal lock state.
    this.enterOffice(company.id);
  }

  private openResearchNotes(company: CompanyData) {
    this.state = 'dialogue';
    this.player.frozen = true;
    this.researchNotesUi.open(company, () => {
      this.state = 'office';
      this.player.frozen = false;
    });
  }

  private startFinalQuiz(company: CompanyData) {
    const allDone = company.departments.every((d) => this.saveManager.get().completedDepartments[company.id].includes(d.id));
    if (!allDone) return;
    this.state = 'quiz';
    this.player.frozen = true;
    this.hud.setInteractPrompt(null);
    this.quizManager.runFinal(
      company.shortName,
      company.finalQuiz,
      this.audio,
      (results) => {
        const pct = Math.round((results.filter((r) => r.correct).length / results.length) * 100);
        this.saveManager.recordQuizScore(company.id, pct);
        if (pct >= 60) this.saveManager.markCompanyComplete(company.id);
        this.hud.setCompanyComplete(company.id);
      },
      () => {
        this.state = 'office';
        this.player.frozen = false;
      },
    );
  }

  // ---------------- Menu / debug / notebook ----------------

  private openMenu() {
    if (this.state === 'dialogue' || this.state === 'quiz') return;
    const wasState = this.state;
    this.state = 'paused';
    this.menuUi.open(this.saveManager.get().settings, {
      onToggleMute: (muted) => {
        this.saveManager.updateSettings({ muted });
        this.audio.setMuted(muted);
      },
      onToggleReducedMotion: (reduced) => this.saveManager.updateSettings({ reducedMotion: reduced }),
      onTextScale: (scale) => {
        this.saveManager.updateSettings({ textScale: scale });
        document.documentElement.style.fontSize = `${16 * scale}px`;
      },
      onResetProgress: () => {
        this.saveManager.reset();
        location.reload();
      },
      onOpenDebug: () => {
        this.menuUi.close();
        this.openDebugMenu();
      },
      onClose: () => {
        this.state = wasState;
      },
    });
  }

  private openDebugMenu() {
    this.debugMenu.open({
      teleport: (id) => {
        const c = getCompany(id);
        this.state = 'overworld';
        this.player.setMode('bicycle');
        this.player.frozen = false;
        this.player.setPosition(c.worldPosition.x, c.worldPosition.z + 16);
        this.camera.snapTo(this.player.x, this.player.z);
        this.enterOverworld();
        this.debugMenu.close();
      },
      openCutscene: (id) => {
        this.debugMenu.close();
        this.openCutscene(id);
      },
      enterOffice: (id) => {
        this.debugMenu.close();
        this.enterOffice(id);
      },
      markAllDepartmentsComplete: (id) => {
        const c = getCompany(id);
        c.departments.forEach((d) => this.saveManager.markDepartmentComplete(id, d.id));
        this.officeManager.refreshTribunalGlow(c, this.saveManager);
      },
      launchFinalQuiz: (id) => {
        this.debugMenu.close();
        const c = getCompany(id);
        c.departments.forEach((d) => this.saveManager.markDepartmentComplete(id, d.id));
        this.enterOffice(id);
        this.startFinalQuiz(c);
      },
      toggleColliderDebug: (enabled) => this.setColliderDebug(enabled),
      clearSave: () => {
        this.saveManager.reset();
        location.reload();
      },
      close: () => {
        this.state = 'overworld';
      },
    });
  }

  private setColliderDebug(enabled: boolean) {
    const scene = this.state === 'office' ? this.officeScene : this.world.scene;
    const collisions = this.state === 'office' ? this.officeCollisions : this.overworldCollisions;
    if (!scene || !collisions) return;
    if (this.debugColliderGroup) {
      scene.remove(this.debugColliderGroup);
      this.debugColliderGroup = null;
    }
    if (!enabled) return;
    const group = new THREE.Group();
    const solidMat = new THREE.LineBasicMaterial({ color: 0xff4444 });
    const triggerMat = new THREE.LineBasicMaterial({ color: 0x44ff88 });
    for (const s of collisions.getSolids()) {
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(this.circlePoints(s.radius)), solidMat);
      line.position.set(s.x, 0.1, s.z);
      group.add(line);
    }
    for (const t of collisions.getTriggers()) {
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(this.circlePoints(t.radius)), triggerMat);
      line.position.set(t.x, 0.15, t.z);
      group.add(line);
    }
    scene.add(group);
    this.debugColliderGroup = group;
  }

  private circlePoints(radius: number): THREE.Vector3[] {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return pts;
  }

  private toggleMute() {
    const muted = !this.audio.isMuted();
    this.audio.setMuted(muted);
    this.saveManager.updateSettings({ muted });
  }

  openNotebook() {
    const company = this.currentCompany ?? COMPANIES[0];
    const discovered = this.saveManager.get().discoveredEvidence[company.id];
    const cards = company.departments.map((d) => d.evidence).filter((e) => discovered.includes(e.id));
    this.notebookUi.open(cards, "V's Notebook", () => {});
  }

  private onResize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.camera.setAspect(aspect);
  }
}
