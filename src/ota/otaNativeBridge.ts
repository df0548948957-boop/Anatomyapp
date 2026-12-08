import { Capacitor, registerPlugin } from '@capacitor/core';

export interface OtaNativeStatus {
  activeVersion: string;
  backupVersion: string;
  pendingHealth: boolean;
}

export interface OtaNativePluginInterface {
  getStatus(): Promise<OtaNativeStatus>;
  writeBundleFile(options: {
    version: string;
    relativePath: string;
    base64Data: string;
  }): Promise<void>;
  activateVersion(options: { version: string }): Promise<{ activated: string }>;
  confirmBootHealthy(): Promise<void>;
  rollback(): Promise<{ restoredVersion: string }>;
}

const OtaNative = registerPlugin<OtaNativePluginInterface>('OtaNative');

export function isCapacitorAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export { OtaNative };
