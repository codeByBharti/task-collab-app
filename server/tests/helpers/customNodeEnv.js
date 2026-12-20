const NodeEnvironment = require('jest-environment-node').TestEnvironment;

/**
 * Custom Jest Node environment that shares standard binary globals
 * from the host realm so MongoDB's BSON serializer works cleanly
 * with MongoDB 8.x inside Jest 30 on Node 24.
 */
class CustomNodeEnvironment extends NodeEnvironment {
  constructor(config, context) {
    super(config, context);
    this.global.Map = Map;
    this.global.Set = Set;
    this.global.Uint8Array = Uint8Array;
    this.global.ArrayBuffer = ArrayBuffer;
    this.global.DataView = DataView;
    this.global.TextEncoder = TextEncoder;
    this.global.TextDecoder = TextDecoder;
  }
}

module.exports = CustomNodeEnvironment;
