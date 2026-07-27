export const WORLD_SIZE = 240;
export const HUB_RADIUS = 14;
export const CAMPUS_RADIUS = 26;
export const ENTRANCE_TRIGGER_RADIUS = 9;
export const PLAYER_RADIUS = 0.9;
export const PLAYER_SPEED = 11.5; // world units / second, overworld (bicycle)
export const WALK_SPEED = 5.5; // world units / second, office interior (on foot)
export const CAMERA_HEIGHT = 34;
export const CAMERA_BACK = 20;
export const CAMERA_LERP = 4.2;
export const JOYSTICK_DEADZONE = 0.12;

export const COMPANY_IDS = ['mcg', 'ppg', 'solenis', 'celanese'] as const;
export type CompanyId = (typeof COMPANY_IDS)[number];

export const COMPANY_LABELS: Record<CompanyId, string> = {
  mcg: 'Mitsubishi Chemical',
  ppg: 'PPG',
  solenis: 'Solenis',
  celanese: 'Celanese',
};

export const COMPANY_MARKERS: Record<CompanyId, string> = {
  mcg: 'M',
  ppg: 'P',
  solenis: 'S',
  celanese: 'C',
};

export type GameState =
  | 'loading'
  | 'overworld'
  | 'cutscene'
  | 'office'
  | 'dialogue'
  | 'quiz'
  | 'paused';
