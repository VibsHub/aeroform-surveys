import { COMPANY_IDS, COMPANY_LABELS, COMPANY_MARKERS, CompanyId } from '../game/constants';
import type { EntranceInfo } from '../game/World';

const WORLD_EXTENT = 118;

/** Classic bottom-right minimap: player dot, distinct company logo markers, discovered clues. Hidden inside/cutscene. */
export class Minimap {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private size = 160;
  private entrances: EntranceInfo[] = [];
  private discoveredClues = new Set<string>();
  private clues: { id: string; x: number; z: number }[] = [];

  constructor(private root: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'minimap-canvas';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.size * dpr;
    this.canvas.height = this.size * dpr;
    this.canvas.style.width = `${this.size}px`;
    this.canvas.style.height = `${this.size}px`;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.scale(dpr, dpr);
    root.appendChild(this.canvas);
    root.setAttribute('aria-hidden', 'false');
  }

  setEntrances(entrances: EntranceInfo[]) {
    this.entrances = entrances;
  }

  setClues(clues: { id: string; x: number; z: number }[]) {
    this.clues = clues;
  }

  discoverClue(id: string) {
    this.discoveredClues.add(id);
  }

  private worldToMap(x: number, z: number) {
    const s = this.size / (WORLD_EXTENT * 2);
    return { mx: this.size / 2 + x * s, my: this.size / 2 + z * s };
  }

  render(playerX: number, playerZ: number, playerHeading: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.size, this.size);

    // Background
    ctx.fillStyle = 'rgba(15, 26, 21, 0.9)';
    ctx.beginPath();
    ctx.arc(this.size / 2, this.size / 2, this.size / 2, 0, Math.PI * 2);
    ctx.fill();

    // Clip to circle for road lines etc.
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.size / 2, this.size / 2, this.size / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    // Roads (hub to each entrance)
    const hub = this.worldToMap(0, 0);
    ctx.strokeStyle = 'rgba(139, 131, 120, 0.7)';
    ctx.lineWidth = 3;
    for (const id of COMPANY_IDS) {
      const e = this.entrances.find((en) => en.companyId === id);
      if (!e) continue;
      const p = this.worldToMap(e.position.x, e.position.z);
      ctx.beginPath();
      ctx.moveTo(hub.mx, hub.my);
      ctx.lineTo(p.mx, p.my);
      ctx.stroke();
    }

    // Company markers
    for (const e of this.entrances) {
      const p = this.worldToMap(e.position.x, e.position.z);
      this.drawCompanyMarker(p.mx, p.my, e.companyId);
    }

    // Clues
    for (const clue of this.clues) {
      const p = this.worldToMap(clue.x, clue.z);
      ctx.beginPath();
      ctx.arc(p.mx, p.my, 3, 0, Math.PI * 2);
      ctx.fillStyle = this.discoveredClues.has(clue.id) ? '#d4af37' : 'rgba(212,175,55,0.35)';
      ctx.fill();
    }

    ctx.restore();

    // Player marker (always on top, with heading wedge)
    const pp = this.worldToMap(playerX, playerZ);
    ctx.save();
    ctx.translate(pp.mx, pp.my);
    ctx.rotate(playerHeading);
    ctx.fillStyle = '#29c99a';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ring border
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.size / 2, this.size / 2, this.size / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawCompanyMarker(x: number, y: number, id: CompanyId) {
    const ctx = this.ctx;
    const colors: Record<CompanyId, string> = { mcg: '#c8102e', ppg: '#0033a0', solenis: '#0e7c9c', celanese: '#1f5c5c' };
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = colors[id];
    ctx.fill();
    ctx.strokeStyle = '#f4efe2';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f4efe2';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(COMPANY_MARKERS[id], x, y + 0.5);
  }

  setVisible(visible: boolean) {
    this.root.style.display = visible ? 'block' : 'none';
  }
}
