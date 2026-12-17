import {NodeAPI} from 'node-red';
import {ResolvedEntity, Status, resolveEntity, roundToX} from '../lib/utils';

module.exports = (RED: NodeAPI) => {
  RED.nodes.registerType('esphome-in', function (this: any, config: any) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    self.config = config;

    RED.nodes.createNode(this, config);

    // system
    self.text_status = undefined;
    let warnedMigration = false;
    let warnedAmbiguous = false;
    let cachedEntitiesRef: any[] | undefined;
    let cachedEntitiesLen = -1;
    let cachedResolution: ResolvedEntity | undefined;

    const getResolvedEntity = (): ResolvedEntity => {
      const entities = self.deviceNode.entities;
      if (entities !== cachedEntitiesRef || entities.length !== cachedEntitiesLen) {
        cachedEntitiesRef = entities;
        cachedEntitiesLen = entities.length;
        cachedResolution = resolveEntity(entities, config.entity);
      }
      return cachedResolution!;
    };

    try {
      self.deviceNode = RED.nodes.getNode(config.device);
    } catch (_) {
      /* empty */
    }

    if (!self.deviceNode || !config.entity) {
      return;
    }

    const clearStatus = (timeout = 0) => {
      const current_status: string = self.deviceNode.current_status;
      setTimeout(() => {
        if (current_status) {
          if (current_status != 'connected' || self.text_status == 'connected') {
            self.status(Status[current_status]);
          }
        } else {
          self.status({});
        }
      }, timeout);
    };

    const setStatus = (status: any, timeout = 0) => {
      self.status(status);
      if (timeout) {
        clearStatus(timeout);
      }
    };

    const onState = (state: any) => {
      const payload: any = {...state};
      const topic: any = config.topic === undefined ? '' : config.topic;

      // All Entities
      let stateEntity = config.entity;
      let entity: any;
      if (config.entity === 'all-entities') {
        const system: any = self.deviceNode.entities.find((e: any) => e.key == payload.key);
        if (system && system.type !== 'Systems') {
          stateEntity = payload.key;
          entity = system;
        }
      } else {
        const resolved = getResolvedEntity();
        if (resolved.entity) {
          stateEntity = resolved.entity.key;
          entity = resolved.entity;
          if (resolved.migrated && !warnedMigration) {
            warnedMigration = true;
            self.warn(
              `Entity key (${config.entity}) matched legacy ESPHome key for "${entity.name}" (${entity.key}); re-save this node to update its stored key`
            );
          }
        } else if (resolved.ambiguous && !warnedAmbiguous) {
          warnedAmbiguous = true;
          self.warn(
            `Entity key (${config.entity}) matched multiple legacy ESPHome entities; open this node and select the entity again`
          );
        }
      }

      if (payload.key != stateEntity) {
        return;
      }

      delete payload.key;

      if (typeof entity === 'undefined') {
        entity = self.deviceNode.entities.find((e: any) => e.key == stateEntity);
      }

      let text: string = '';
      if (typeof payload.state !== 'undefined') {
        if (typeof payload.state === 'object') {
          text = 'json';
        } else {
          if (entity?.config && entity?.config?.accuracyDecimals >= 0) {
            text = String(roundToX(payload.state, entity.config.accuracyDecimals));
          } else {
            text = String(payload.state);
          }
        }

        if (text && text.length > 32) {
          text = `${text.substring(0, 32)}...`;
        }
        if (text && entity?.config && entity?.config?.unitOfMeasurement) {
          text = `${text} ${entity.config.unitOfMeasurement}`;
        }
      }

      text = config.entity === 'all-entities' ? 'All Entities' : text;
      setStatus({fill: 'yellow', shape: 'dot', text: text}, 3000);

      self.send({
        topic: topic,
        payload: payload,
        device: self.deviceNode.device,
        entity: entity
      });
    };

    const onBle = (data: any) => {
      const address: string = config.bleaddress;
      if (!address) {
        return;
      }
      const payload: any = {...data};

      const macs: Set<string> = new Set(
        address.split(/\s|;|,/).map((mac: string) => mac.toLowerCase().replace(/[^a-f0-9]/g, ''))
      );
      payload.address = payload.address.toString(16);

      if (!macs.has(payload.address)) {
        return;
      }

      delete payload.key;

      setStatus({fill: 'blue', shape: 'dot', text: 'BLE'}, 3000);

      const entity: any = self.deviceNode.entities.find((e: any) => e.key == config.entity);

      self.send({
        payload: payload,
        device: self.deviceNode.device,
        entity: entity
      });
    };

    const onStatus = (status: string) => {
      setStatus(Status[status as string]);
    };

    self.onState = (state: any) => onState(state);
    self.deviceNode.on('onState', self.onState);

    self.onBle = (data: any) => onBle(data);
    self.deviceNode.on('onBle', self.onBle);

    self.onStatus = (status: string) => onStatus(status);
    self.deviceNode.on('onStatus', self.onStatus);

    self.on('close', (_: any, done: () => any) => {
      self.deviceNode.removeListener('onState', self.onState);
      self.deviceNode.removeListener('onBle', self.onBle);
      self.deviceNode.removeListener('onStatus', self.onStatus);
      done();
    });
  });
};
