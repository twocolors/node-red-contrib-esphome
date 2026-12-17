"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const utils_1 = require("../lib/utils");
module.exports = (RED) => {
    RED.nodes.registerType('esphome-in', function (config) {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        const self = this;
        self.config = config;
        RED.nodes.createNode(this, config);
        // system
        self.text_status = undefined;
        let warnedMigration = false;
        let warnedAmbiguous = false;
        let cachedEntitiesRef;
        let cachedEntitiesLen = -1;
        let cachedResolution;
        const getResolvedEntity = () => {
            const entities = self.deviceNode.entities;
            if (entities !== cachedEntitiesRef || entities.length !== cachedEntitiesLen) {
                cachedEntitiesRef = entities;
                cachedEntitiesLen = entities.length;
                cachedResolution = (0, utils_1.resolveEntity)(entities, config.entity);
            }
            return cachedResolution;
        };
        try {
            self.deviceNode = RED.nodes.getNode(config.device);
        }
        catch (_) {
            /* empty */
        }
        if (!self.deviceNode || !config.entity) {
            return;
        }
        const clearStatus = (timeout = 0) => {
            const current_status = self.deviceNode.current_status;
            setTimeout(() => {
                if (current_status) {
                    if (current_status != 'connected' || self.text_status == 'connected') {
                        self.status(utils_1.Status[current_status]);
                    }
                }
                else {
                    self.status({});
                }
            }, timeout);
        };
        const setStatus = (status, timeout = 0) => {
            self.status(status);
            if (timeout) {
                clearStatus(timeout);
            }
        };
        const onState = (state) => {
            var _a, _b;
            const payload = Object.assign({}, state);
            const topic = config.topic === undefined ? '' : config.topic;
            // All Entities
            let stateEntity = config.entity;
            let entity;
            if (config.entity === 'all-entities') {
                const system = self.deviceNode.entities.find((e) => e.key == payload.key);
                if (system && system.type !== 'Systems') {
                    stateEntity = payload.key;
                    entity = system;
                }
            }
            else {
                const resolved = getResolvedEntity();
                if (resolved.entity) {
                    stateEntity = resolved.entity.key;
                    entity = resolved.entity;
                    if (resolved.migrated && !warnedMigration) {
                        warnedMigration = true;
                        self.warn(`Entity key (${config.entity}) matched legacy ESPHome key for "${entity.name}" (${entity.key}); re-save this node to update its stored key`);
                    }
                }
                else if (resolved.ambiguous && !warnedAmbiguous) {
                    warnedAmbiguous = true;
                    self.warn(`Entity key (${config.entity}) matched multiple legacy ESPHome entities; open this node and select the entity again`);
                }
            }
            if (payload.key != stateEntity) {
                return;
            }
            delete payload.key;
            if (typeof entity === 'undefined') {
                entity = self.deviceNode.entities.find((e) => e.key == stateEntity);
            }
            let text = '';
            if (typeof payload.state !== 'undefined') {
                if (typeof payload.state === 'object') {
                    text = 'json';
                }
                else {
                    if ((entity === null || entity === void 0 ? void 0 : entity.config) && ((_a = entity === null || entity === void 0 ? void 0 : entity.config) === null || _a === void 0 ? void 0 : _a.accuracyDecimals) >= 0) {
                        text = String((0, utils_1.roundToX)(payload.state, entity.config.accuracyDecimals));
                    }
                    else {
                        text = String(payload.state);
                    }
                }
                if (text && text.length > 32) {
                    text = `${text.substring(0, 32)}...`;
                }
                if (text && (entity === null || entity === void 0 ? void 0 : entity.config) && ((_b = entity === null || entity === void 0 ? void 0 : entity.config) === null || _b === void 0 ? void 0 : _b.unitOfMeasurement)) {
                    text = `${text} ${entity.config.unitOfMeasurement}`;
                }
            }
            text = config.entity === 'all-entities' ? 'All Entities' : text;
            setStatus({ fill: 'yellow', shape: 'dot', text: text }, 3000);
            self.send({
                topic: topic,
                payload: payload,
                device: self.deviceNode.device,
                entity: entity
            });
        };
        const onBle = (data) => {
            const address = config.bleaddress;
            if (!address) {
                return;
            }
            const payload = Object.assign({}, data);
            const macs = new Set(address.split(/\s|;|,/).map((mac) => mac.toLowerCase().replace(/[^a-f0-9]/g, '')));
            payload.address = payload.address.toString(16);
            if (!macs.has(payload.address)) {
                return;
            }
            delete payload.key;
            setStatus({ fill: 'blue', shape: 'dot', text: 'BLE' }, 3000);
            const entity = self.deviceNode.entities.find((e) => e.key == config.entity);
            self.send({
                payload: payload,
                device: self.deviceNode.device,
                entity: entity
            });
        };
        const onStatus = (status) => {
            setStatus(utils_1.Status[status]);
        };
        self.onState = (state) => onState(state);
        self.deviceNode.on('onState', self.onState);
        self.onBle = (data) => onBle(data);
        self.deviceNode.on('onBle', self.onBle);
        self.onStatus = (status) => onStatus(status);
        self.deviceNode.on('onStatus', self.onStatus);
        self.on('close', (_, done) => {
            self.deviceNode.removeListener('onState', self.onState);
            self.deviceNode.removeListener('onBle', self.onBle);
            self.deviceNode.removeListener('onStatus', self.onStatus);
            done();
        });
    });
};
//# sourceMappingURL=in.js.map