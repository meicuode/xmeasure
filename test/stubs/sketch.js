/**
 * Jest stub for 'sketch', 'sketch/*' and 'sketch-module-web-view*'.
 * Pure-logic tests import modules whose import graph touches these runtime
 * modules; the stub keeps resolution working. Any actual runtime behavior
 * is exercised on the Mac inside Sketch, not here.
 */
const stub = {
  settingForKey() {},
  setSettingForKey() {},
  layerSettingForKey() {},
  setLayerSettingForKey() {},
  documentSettingForKey() {},
  setDocumentSettingForKey() {},
  sessionVariable() {},
  setSessionVariable() {},
  message() {},
  alert() {},
  getInputFromUser() {},
  INPUT_TYPE: { string: 'string', selection: 'selection' },
  getSelectedDocument() {
    return null;
  },
  export() {},
  createFiber() {
    return { cleanup() {} };
  },
  isWebviewPresent() {
    return false;
  },
  sendToWebview() {},
  getWebview() {
    return null;
  },
};

module.exports = stub;
module.exports.default = stub;
