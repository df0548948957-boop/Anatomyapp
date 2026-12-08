package il.medtech.anatomylab3d;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(name = "OtaNative")
public class OtaNativePlugin extends Plugin {
  private static final String PREFS_NAME = "anatomy_ota_prefs";
  private static final String KEY_ACTIVE_VERSION = "active_version";
  private static final String KEY_BACKUP_VERSION = "backup_version";
  private static final String KEY_PENDING_HEALTH = "pending_health";

  private SharedPreferences getPrefs() {
    return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
  }

  private File getOtaRoot() {
    File root = new File(getContext().getFilesDir(), "ota_bundles");
    if (!root.exists()) root.mkdirs();
    return root;
  }

  private void deleteRecursive(File target) {
    if (target.isDirectory()) {
      File[] children = target.listFiles();
      if (children != null) {
        for (File child : children) deleteRecursive(child);
      }
    }
    target.delete();
  }

  private void copyRecursive(File src, File dst) throws IOException {
    if (src.isDirectory()) {
      if (!dst.exists()) dst.mkdirs();
      File[] children = src.listFiles();
      if (children != null) {
        for (File child : children) {
          copyRecursive(child, new File(dst, child.getName()));
        }
      }
    } else {
      File parent = dst.getParentFile();
      if (parent != null && !parent.exists()) parent.mkdirs();
      try (java.io.FileInputStream in = new java.io.FileInputStream(src);
           FileOutputStream out = new FileOutputStream(dst)) {
        byte[] buf = new byte[8192];
        int len;
        while ((len = in.read(buf)) > 0) out.write(buf, 0, len);
      }
    }
  }

  @PluginMethod
  public void getStatus(PluginCall call) {
    SharedPreferences prefs = getPrefs();
    JSObject ret = new JSObject();
    ret.put("activeVersion", prefs.getString(KEY_ACTIVE_VERSION, ""));
    ret.put("backupVersion", prefs.getString(KEY_BACKUP_VERSION, ""));
    ret.put("pendingHealth", prefs.getBoolean(KEY_PENDING_HEALTH, false));
    call.resolve(ret);
  }

  @PluginMethod
  public void writeBundleFile(PluginCall call) {
    String version = call.getString("version");
    String relativePath = call.getString("relativePath");
    String base64Data = call.getString("base64Data");
    if (version == null || relativePath == null || base64Data == null) {
      call.reject("Missing parameters");
      return;
    }
    if (relativePath.contains("..")) {
      call.reject("Invalid path traversal");
      return;
    }

    try {
      File stagingDir = new File(getOtaRoot(), "staging_" + version);
      File targetFile = new File(stagingDir, relativePath);
      File parent = targetFile.getParentFile();
      if (parent != null && !parent.exists()) parent.mkdirs();

      byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
      try (FileOutputStream fos = new FileOutputStream(targetFile)) {
        fos.write(bytes);
      }
      call.resolve();
    } catch (Exception e) {
      call.reject("Failed to write OTA file: " + e.getMessage());
    }
  }

  @PluginMethod
  public void activateVersion(PluginCall call) {
    String version = call.getString("version");
    if (version == null || version.isEmpty()) {
      call.reject("Missing version");
      return;
    }

    try {
      File root = getOtaRoot();
      File stagingDir = new File(root, "staging_" + version);
      File activeDir = new File(root, "active");
      File backupDir = new File(root, "backup");

      if (!stagingDir.exists()) {
        call.reject("Staging bundle does not exist");
        return;
      }

      SharedPreferences prefs = getPrefs();
      String prevVersion = prefs.getString(KEY_ACTIVE_VERSION, "");

      if (activeDir.exists()) {
        if (backupDir.exists()) deleteRecursive(backupDir);
        copyRecursive(activeDir, backupDir);
        deleteRecursive(activeDir);
      }

      copyRecursive(stagingDir, activeDir);
      deleteRecursive(stagingDir);

      prefs.edit()
        .putString(KEY_BACKUP_VERSION, prevVersion)
        .putString(KEY_ACTIVE_VERSION, version)
        .putBoolean(KEY_PENDING_HEALTH, true)
        .apply();

      final String activePath = activeDir.getAbsolutePath();
      getActivity().runOnUiThread(() -> getBridge().setServerBasePath(activePath));

      JSObject ret = new JSObject();
      ret.put("activated", version);
      call.resolve(ret);
    } catch (Exception e) {
      call.reject("Activation failed: " + e.getMessage());
    }
  }

  @PluginMethod
  public void confirmBootHealthy(PluginCall call) {
    getPrefs().edit().putBoolean(KEY_PENDING_HEALTH, false).apply();
    call.resolve();
  }

  @PluginMethod
  public void rollback(PluginCall call) {
    try {
      File root = getOtaRoot();
      File activeDir = new File(root, "active");
      File backupDir = new File(root, "backup");
      SharedPreferences prefs = getPrefs();
      String backupVer = prefs.getString(KEY_BACKUP_VERSION, "");

      if (activeDir.exists()) deleteRecursive(activeDir);

      if (backupDir.exists() && !backupVer.isEmpty()) {
        copyRecursive(backupDir, activeDir);
        prefs.edit()
          .putString(KEY_ACTIVE_VERSION, backupVer)
          .putString(KEY_BACKUP_VERSION, "")
          .putBoolean(KEY_PENDING_HEALTH, false)
          .apply();
        final String activePath = activeDir.getAbsolutePath();
        getActivity().runOnUiThread(() -> getBridge().setServerBasePath(activePath));
      } else {
        prefs.edit()
          .putString(KEY_ACTIVE_VERSION, "")
          .putString(KEY_BACKUP_VERSION, "")
          .putBoolean(KEY_PENDING_HEALTH, false)
          .apply();
        getActivity().runOnUiThread(() -> getBridge().setServerBasePath("public"));
      }

      JSObject ret = new JSObject();
      ret.put("restoredVersion", backupVer);
      call.resolve(ret);
    } catch (Exception e) {
      call.reject("Rollback failed: " + e.getMessage());
    }
  }
}
