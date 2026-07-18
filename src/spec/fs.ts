/**
 * File-system helpers via the CocoaScript ObjC bridge (NSFileManager /
 * NSString). No extra npm deps and stable across Sketch versions.
 * Only used by the spec exporter, always inside a user-picked directory.
 */

export function writeTextFile(path: string, content: string): boolean {
  try {
    // 4 = NSUTF8StringEncoding
    const ns = NSString.stringWithString(content);
    return !!ns.writeToFile_atomically_encoding_error(path, true, 4, null);
  } catch (e) {
    return false;
  }
}

export function readTextFile(path: string): string | null {
  try {
    const ns = NSString.stringWithContentsOfFile_encoding_error(path, 4, null);
    return ns ? String(ns) : null;
  } catch (e) {
    return null;
  }
}

export function mkdirp(path: string): boolean {
  try {
    return !!NSFileManager.defaultManager().createDirectoryAtPath_withIntermediateDirectories_attributes_error(
      path,
      true,
      null,
      null
    );
  } catch (e) {
    return false;
  }
}

export function exists(path: string): boolean {
  try {
    return !!NSFileManager.defaultManager().fileExistsAtPath(path);
  } catch (e) {
    return false;
  }
}

export function removeItem(path: string): boolean {
  try {
    return !!NSFileManager.defaultManager().removeItemAtPath_error(path, null);
  } catch (e) {
    return false;
  }
}

export function copyItem(src: string, dst: string): boolean {
  try {
    return !!NSFileManager.defaultManager().copyItemAtPath_toPath_error(
      src,
      dst,
      null
    );
  } catch (e) {
    return false;
  }
}

function parentDir(path: string): string {
  const i = path.lastIndexOf('/');
  return i > 0 ? path.slice(0, i) : path;
}

export function moveFile(src: string, dst: string): boolean {
  try {
    mkdirp(parentDir(dst));
    if (exists(dst)) removeItem(dst);
    return !!NSFileManager.defaultManager().moveItemAtPath_toPath_error(
      src,
      dst,
      null
    );
  } catch (e) {
    return false;
  }
}

/** Copy directory contents of `srcDir` into `dstDir` (created if missing). */
export function copyDirContents(srcDir: string, dstDir: string): boolean {
  try {
    mkdirp(dstDir);
    const fm = NSFileManager.defaultManager();
    const items = fm.contentsOfDirectoryAtPath_error(srcDir, null);
    if (!items) return false;
    for (let i = 0; i < items.count(); i++) {
      const name = String(items.objectAtIndex(i));
      const from = `${srcDir}/${name}`;
      const to = `${dstDir}/${name}`;
      if (exists(to)) removeItem(to);
      fm.copyItemAtPath_toPath_error(from, to, null);
    }
    return true;
  } catch (e) {
    return false;
  }
}

export function openInFinder(path: string): void {
  try {
    NSWorkspace.sharedWorkspace().activateFileViewerSelectingURLs([
      NSURL.fileURLWithPath(path),
    ]);
  } catch (e) {
    // non-fatal
  }
}
