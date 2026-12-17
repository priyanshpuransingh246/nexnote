package com.amiproject.smartnotes;

import android.Manifest;
import android.app.AlarmManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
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
  }
}
