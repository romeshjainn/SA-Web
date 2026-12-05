/** Browser permission helpers (camera, notifications, clipboard). Never request until user intent. */
export type BrowserPermission = "camera" | "notifications" | "clipboard-write";
export type PermissionStatus = "granted" | "denied" | "prompt" | "unsupported";

export interface PermissionsService {
  query(permission: BrowserPermission): Promise<PermissionStatus>;
  /** Must be called from a user gesture. */
  request(permission: BrowserPermission): Promise<PermissionStatus>;
}
