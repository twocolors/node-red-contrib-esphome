export const Status: {[key: string]: any} = {
  error: {
    fill: 'red',
    shape: 'dot',
    text: 'error'
  },
  disconnected: {
    fill: 'red',
    shape: 'ring',
    text: 'disconnected'
  },
  connecting: {
    fill: 'yellow',
    shape: 'ring',
    text: 'connecting'
  },
  connected: {
    fill: 'green',
    shape: 'dot',
    text: 'connected'
  }
} as const;

export const LogLevel: {[key: number]: string} = {
  0: 'NONE',
  1: 'ERROR',
  2: 'WARN',
  3: 'INFO',
  4: 'CONFIG',
  5: 'DEBUG',
  6: 'VERBOSE',
  7: 'VERY_VERBOSE'
} as const;

export function roundToX(num: number, X: number): number {
  return Number(Math.round(Number(`${num}e+${X}`)) + `e-${X}`);
}

export function fnv1Hash(str: string): number {
  let h = 2166136261 >>> 0;
  for (const b of Buffer.from(str, 'utf8')) {
    h = Math.imul(h, 16777619) >>> 0;
    h = (h ^ b) >>> 0;
  }
  return h;
}

export function legacyEntityKey(entity: any): number {
  const objectId =
    entity?.config?.objectId ||
    String(entity?.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_');
  return fnv1Hash(objectId);
}

export interface ResolvedEntity {
  entity: any;
  migrated: boolean;
  ambiguous: boolean;
}

export function resolveEntity(entities: any[], configuredKey: any): ResolvedEntity {
  const exact = entities.find((e: any) => e.key == configuredKey);
  if (typeof exact !== 'undefined') {
    return {entity: exact, migrated: false, ambiguous: false};
  }

  const keyStr = String(configuredKey);
  const matches = entities.filter((e: any) => e.type !== 'Systems' && String(legacyEntityKey(e)) === keyStr);
  if (matches.length === 1) {
    return {entity: matches[0], migrated: true, ambiguous: false};
  }

  return {entity: undefined, migrated: false, ambiguous: matches.length > 1};
}
