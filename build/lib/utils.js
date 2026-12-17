"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogLevel = exports.Status = void 0;
exports.roundToX = roundToX;
exports.fnv1Hash = fnv1Hash;
exports.legacyEntityKey = legacyEntityKey;
exports.resolveEntity = resolveEntity;
exports.Status = {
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
};
exports.LogLevel = {
    0: 'NONE',
    1: 'ERROR',
    2: 'WARN',
    3: 'INFO',
    4: 'CONFIG',
    5: 'DEBUG',
    6: 'VERBOSE',
    7: 'VERY_VERBOSE'
};
function roundToX(num, X) {
    return Number(Math.round(Number(`${num}e+${X}`)) + `e-${X}`);
}
function fnv1Hash(str) {
    let h = 2166136261 >>> 0;
    for (const b of Buffer.from(str, 'utf8')) {
        h = Math.imul(h, 16777619) >>> 0;
        h = (h ^ b) >>> 0;
    }
    return h;
}
function legacyEntityKey(entity) {
    var _a;
    const objectId = ((_a = entity === null || entity === void 0 ? void 0 : entity.config) === null || _a === void 0 ? void 0 : _a.objectId) ||
        String((entity === null || entity === void 0 ? void 0 : entity.name) || '')
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '_');
    return fnv1Hash(objectId);
}
function resolveEntity(entities, configuredKey) {
    const exact = entities.find((e) => e.key == configuredKey);
    if (typeof exact !== 'undefined') {
        return { entity: exact, migrated: false, ambiguous: false };
    }
    const keyStr = String(configuredKey);
    const matches = entities.filter((e) => e.type !== 'Systems' && String(legacyEntityKey(e)) === keyStr);
    if (matches.length === 1) {
        return { entity: matches[0], migrated: true, ambiguous: false };
    }
    return { entity: undefined, migrated: false, ambiguous: matches.length > 1 };
}
//# sourceMappingURL=utils.js.map