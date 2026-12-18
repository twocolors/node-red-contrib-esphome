import {NodeAPI} from 'node-red';
import express from 'express';
import {legacyEntityKey} from '../lib/utils';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const {Discovery} = require('@2colors/esphome-native-api');

module.exports = (RED: NodeAPI) => {
  const NODE_PATH = '/esphome/';

  RED.httpAdmin.post(NODE_PATH + 'discovery', async (req: express.Request, res: express.Response) => {
    Discovery()
      .then((devices: Array<object>) => {
        res.json(devices);
      })
      .catch((e: Error) => {
        res.json(e);
      });
  });

  RED.httpAdmin.post(NODE_PATH + 'entities', async (req: express.Request, res: express.Response) => {
    const deviceNode = RED.nodes.getNode(req.body.deviceNode) as any;

    if (deviceNode) {
      res.json(deviceNode.entities.map((e: any) => (e.type === 'Systems' ? e : {...e, legacyKey: legacyEntityKey(e)})));
    } else {
      res.json([]);
    }
  });
};
