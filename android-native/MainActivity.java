package com.amiproject.smartnotes;

import android.Manifest;
import android.app.AlarmManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.List;

public class MainActivity extends BridgeActivity {
  private static final int REQ_POST_NOTIFICATIONS = 4101;
  private static final List<String> PREFERRED_BROWSER_PACKAGES =
      Arrays.asList(
          "com.android.chrome",
          "com.chrome.beta",
          "com.chrome.dev",
          "com.chrome.canary",
          "com.brave.browser",
          "com.microsoft.emmx",
          "com.sec.android.app.sbrowser",
          "org.mozilla.firefox");

  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    if (getBridge() != null && getBridge().getWebView() != null) {
      WebView webView = getBridge().getWebView();
      webView.addJavascriptInterface(new SmartNotesAndroidBridge(), "SmartNotesAndroid");
    }
  }

  private boolean launchUrlSpecificallyInChrome(String rawUrl) {
    if (rawUrl == null || rawUrl.trim().isEmpty()) return false;
    Uri uri = Uri.parse(rawUrl.trim());

    for (String pkg : PREFERRED_BROWSER_PACKAGES) {
      Intent intent = new Intent(Intent.ACTION_VIEW, uri);
      intent.setPackage(pkg);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      try {
        startActivity(intent);
        return true;
      } catch (ActivityNotFoundException ignored) {
        // Try next installed browser package
      }
    }

    // Fallback: query general web browsers and pick first non-YouTube browser
    PackageManager pm = getPackageManager();
    Intent probe = new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"));
    List<ResolveInfo> browsers = pm.queryIntentActivities(probe, 0);
    for (ResolveInfo info : browsers) {
      if (info.activityInfo == null) continue;
      String pkg = info.activityInfo.packageName;
      if (pkg == null || "com.google.android.youtube".equals(pkg)) continue;
      Intent intent = new Intent(Intent.ACTION_VIEW, uri);
      intent.setPackage(pkg);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      try {
        startActivity(intent);
        return true;
      } catch (ActivityNotFoundException ignored) {
        // Continue trying
      }
    }

    try {
      Intent fallback = new Intent(Intent.ACTION_VIEW, uri);
      fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      startActivity(fallback);
      return true;
    } catch (ActivityNotFoundException e) {
      return false;
    }
  }

  private void requestAlarmPermissionsOnUiThread() {
    if (Build.VERSION.SDK_INT >= 33) {
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
          != PackageManager.PERMISSION_GRANTED) {
        ActivityCompat.requestPermissions(
            this, new String[] {Manifest.permission.POST_NOTIFICATIONS}, REQ_POST_NOTIFICATIONS);
      }
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
      if (am != null && !am.canScheduleExactAlarms()) {
        try {
          Intent exactIntent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
          exactIntent.setData(Uri.parse("package:" + getPackageName()));
          startActivity(exactIntent);
        } catch (Exception ignored) {
          // Ignore on devices without exact alarm settings activity
        }
      }
    }
  }

  public class SmartNotesAndroidBridge {
    @JavascriptInterface
    public boolean openInChrome(final String url) {
      runOnUiThread(
          new Runnable() {
            @Override
            public void run() {
              launchUrlSpecificallyInChrome(url);
            }
          });
      return true;
    }

    @JavascriptInterface
    public void syncReminders(String remindersJson) {
      List<ReminderStore.ScheduledReminder> reminders =
          ReminderStore.parseRemindersJson(remindersJson);
      ReminderAlarmScheduler.replaceAll(getApplicationContext(), reminders);
    }

    @JavascriptInterface
    public void startRingingAlarm(String noteId, String title, String content) {
      Intent serviceIntent = new Intent(getApplicationContext(), AlarmRingingService.class);
      serviceIntent.putExtra(ReminderAlarmReceiver.EXTRA_NOTE_ID, noteId != null ? noteId : "");
      serviceIntent.putExtra(
          ReminderAlarmReceiver.EXTRA_TITLE, title != null ? title : "Reminder Alarm");
      serviceIntent.putExtra(ReminderAlarmReceiver.EXTRA_CONTENT, content != null ? content : "");
      ContextCompat.startForegroundService(getApplicationContext(), serviceIntent);
    }

    @JavascriptInterface
    public void stopRingingAlarm() {
      ReminderAlarmReceiver.stopRingingAndNotification(getApplicationContext());
    }

    @JavascriptInterface
    public void requestAlarmPermissions() {
      runOnUiThread(
          new Runnable() {
            @Override
            public void run() {
              requestAlarmPermissionsOnUiThread();
            }
          });
    }

    @JavascriptInterface
    public String consumePendingReminderActions() {
      return ReminderStore.consumePendingActionsJson(getApplicationContext());
    }

    @JavascriptInterface
    public void setImmersiveFullscreen(final boolean enabled) {
      runOnUiThread(
          new Runnable() {
            @Override
            public void run() {
              try {
                WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                if (controller == null) return;
                if (enabled) {
                  controller.setSystemBarsBehavior(
                      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                  controller.hide(WindowInsetsCompat.Type.systemBars());
                } else {
                  controller.show(WindowInsetsCompat.Type.systemBars());
                }
              } catch (Exception ignored) {
                // Ignore on unsupported devices
              }
            }
          });
    }

    @JavascriptInterface
    public String exportFileBase64(
        final String filename,
        final String mimeType,
        final String base64Data,
        final String shareTitle) {
      if (base64Data == null || base64Data.isEmpty()) {
        return "failed";
      }
      try {
        final byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
        final String safeFilename = sanitizeExportFilename(filename);
        final String safeMime =
            mimeType != null && !mimeType.trim().isEmpty()
                ? mimeType.trim()
                : "application/octet-stream";
        final String subject =
            shareTitle != null && !shareTitle.trim().isEmpty() ? shareTitle.trim() : safeFilename;

        final boolean savedDownloads = saveToDeviceDownloads(bytes, safeFilename, safeMime);

        File exportDir = new File(getCacheDir(), "exports");
        if (!exportDir.exists()) {
          exportDir.mkdirs();
        }
        File cacheFile = new File(exportDir, safeFilename);
        try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
          fos.write(bytes);
          fos.flush();
        }

        final Uri contentUri =
            FileProvider.getUriForFile(
                MainActivity.this, getPackageName() + ".fileprovider", cacheFile);

        runOnUiThread(
            new Runnable() {
              @Override
              public void run() {
                try {
                  Intent shareIntent = new Intent(Intent.ACTION_SEND);
                  shareIntent.setType(safeMime);
                  shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                  shareIntent.putExtra(Intent.EXTRA_SUBJECT, subject);
                  shareIntent.setClipData(ClipData.newRawUri("", contentUri));
                  shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                  Intent chooser = Intent.createChooser(shareIntent, "Send " + safeFilename);
                  chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                  startActivity(chooser);
                } catch (Exception ignored) {
                  // File is still saved in Downloads/Nexnote even if chooser fails
                }
              }
            });

        return savedDownloads ? "saved_and_shared" : "shared";
      } catch (Exception e) {
        return "failed";
      }
    }
  }

  private static String sanitizeExportFilename(String raw) {
    String name = raw != null ? raw.trim() : "";
    name = name.replaceAll("[/\\\\:*?\"<>|]+", "_").replaceAll("\\.\\.+", ".");
    if (name.isEmpty()) {
      return "Nexnote_Document.pdf";
    }
    return name;
  }

  @SuppressWarnings("deprecation")
  private boolean saveToDeviceDownloads(byte[] bytes, String safeFilename, String mimeType) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        ContentResolver resolver = getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.Downloads.DISPLAY_NAME, safeFilename);
        values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Nexnote");
        values.put(MediaStore.Downloads.IS_PENDING, 1);

        Uri itemUri = null;
        try {
          itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        } catch (IllegalArgumentException unsupportedMime) {
          values.put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
          itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        }

        if (itemUri == null) return false;
        try (OutputStream os = resolver.openOutputStream(itemUri)) {
          if (os == null) return false;
          os.write(bytes);
          os.flush();
        }
        ContentValues doneValues = new ContentValues();
        doneValues.put(MediaStore.Downloads.IS_PENDING, 0);
        resolver.update(itemUri, doneValues, null, null);
        return true;
      }

      if (ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE)
          == PackageManager.PERMISSION_GRANTED) {
        File downloadsRoot =
            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        File nexnoteDir = new File(downloadsRoot, "Nexnote");
        if (!nexnoteDir.exists() && !nexnoteDir.mkdirs()) {
          return false;
        }
        File destFile = new File(nexnoteDir, safeFilename);
        try (FileOutputStream fos = new FileOutputStream(destFile)) {
          fos.write(bytes);
          fos.flush();
        }
        return true;
      }
    } catch (Exception ignored) {
      return false;
    }
    return false;
  }
}
