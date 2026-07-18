/**
 * Minimal ambient typings for the Sketch JS API surface xmeasure uses.
 *
 * Deliberately loose (heavy `any`): the real API is only checkable inside
 * Sketch on macOS. Our own domain logic is fully typed in src/spec/schema.ts
 * and the core modules; this file just keeps `tsc --noEmit` green on any OS.
 */

declare module 'sketch' {
  const sketch: any;
  export = sketch;
}

declare module 'sketch/dom' {
  const dom: any;
  export = dom;
}

declare module 'sketch/ui' {
  const ui: {
    message(text: string, document?: any): void;
    alert(title: string, text: string): void;
    getInputFromUser(
      message: string,
      options: {
        description?: string;
        type?: any;
        initialValue?: any;
        possibleValues?: string[];
        numberOfLines?: number;
      },
      callback: (err: any, value?: any) => void
    ): void;
    INPUT_TYPE: { string: any; selection: any; slider?: any };
  };
  export = ui;
}

declare module 'sketch/settings' {
  const settings: {
    settingForKey(key: string): any;
    setSettingForKey(key: string, value: any): void;
    layerSettingForKey(layer: any, key: string): any;
    setLayerSettingForKey(layer: any, key: string, value: any): void;
    documentSettingForKey(document: any, key: string): any;
    setDocumentSettingForKey(document: any, key: string, value: any): void;
    sessionVariable(key: string): any;
    setSessionVariable(key: string, value: any): void;
  };
  export = settings;
}

declare module 'sketch/async' {
  const async: {
    createFiber(): { cleanup(): void };
  };
  export = async;
}

declare module 'sketch-module-web-view' {
  const BrowserWindow: any;
  export = BrowserWindow;
}

declare module 'sketch-module-web-view/remote' {
  export function isWebviewPresent(identifier: string): boolean;
  export function sendToWebview(identifier: string, evalString: string): void;
  export function getWebview(identifier: string): any;
}

/** html-loader + @skpm/extract-loader turn .html requires into resource URLs */
declare module '*.html' {
  const url: string;
  export = url;
}
