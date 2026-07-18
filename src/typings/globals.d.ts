/**
 * Globals available inside Sketch's plugin runtime:
 * - `context` is injected per command invocation by skpm's handler wrapper.
 * - Cocoa / AppKit classes reachable through the CocoaScript ObjC bridge.
 *   Only the handful xmeasure actually touches are declared.
 */

declare const context: any;
declare function require(id: string): any;

declare const NSOpenPanel: any;
declare const NSSavePanel: any;
declare const NSFileManager: any;
declare const NSWorkspace: any;
declare const NSURL: any;
declare const NSString: any;
declare const NSUTF8StringEncoding: any;
declare const NSApplication: any;
declare const coscript: any;
declare function log(message: any): void;
