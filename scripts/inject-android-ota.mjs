import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const javaPkgDir = path.join(
  rootDir,
  'android',
  'app',
  'src',
  'main',
  'java',
  'il',
  'medtech',
  'anatomylab3d'
);

if (!fs.existsSync(javaPkgDir)) {
  console.error('Android platform directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Copy OtaNativePlugin.java
const pluginSrc = path.join(rootDir, 'android-native', 'OtaNativePlugin.java');
const pluginDst = path.join(javaPkgDir, 'OtaNativePlugin.java');
fs.copyFileSync(pluginSrc, pluginDst);

// 2. Patch MainActivity.java to register OtaNativePlugin & auto-rollback on failed boot
const mainActivityPath = path.join(javaPkgDir, 'MainActivity.java');
const mainActivityContent = `package il.medtech.anatomylab3d;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(OtaNativePlugin.class);
    super.onCreate(savedInstanceState);

    SharedPreferences prefs = getSharedPreferences("anatomy_ota_prefs", Context.MODE_PRIVATE);
    boolean pendingHealth = prefs.getBoolean("pending_health", false);
    File root = new File(getFilesDir(), "ota_bundles");
    File activeDir = new File(root, "active");
    File backupDir = new File(root, "backup");

    if (pendingHealth) {
      // Previous OTA update crashed before confirming healthy boot -> automatic rollback
      if (activeDir.exists()) deleteDir(activeDir);
      if (backupDir.exists()) {
        backupDir.renameTo(activeDir);
        String backupVer = prefs.getString("backup_version", "");
        prefs.edit()
          .putString("active_version", backupVer)
          .putString("backup_version", "")
          .putBoolean("pending_health", false)
          .apply();
      } else {
        prefs.edit()
          .putString("active_version", "")
          .putBoolean("pending_health", false)
          .apply();
      }
    }

    if (activeDir.exists() && new File(activeDir, "index.html").exists()) {
      getBridge().setServerBasePath(activeDir.getAbsolutePath());
    }
  }

  private void deleteDir(File dir) {
    if (dir.isDirectory()) {
      File[] children = dir.listFiles();
      if (children != null) {
        for (File c : children) deleteDir(c);
      }
    }
    dir.delete();
  }
}
`;

fs.writeFileSync(mainActivityPath, mainActivityContent, 'utf8');
console.log('Injected OtaNativePlugin and auto-rollback MainActivity into Android project.');
