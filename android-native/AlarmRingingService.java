package com.amiproject.smartnotes;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import androidx.core.app.NotificationCompat;

public class AlarmRingingService extends Service {
  public static final String CHANNEL_ID = "smart_notes_alarm_channel_v2";
  public static final int NOTIFICATION_ID = 9001;
  private static final long AUTO_STOP_TIMEOUT_MS = 3 * 60 * 1000L;

  public static volatile String activeNoteId = null;

  private MediaPlayer mediaPlayer;
  private Vibrator vibrator;
  private PowerManager.WakeLock wakeLock;
  private Handler timeoutHandler;
  private Runnable timeoutRunnable;

  @Override
  public IBinder onBind(Intent intent) {
    return null;
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    String noteId = intent != null ? intent.getStringExtra(ReminderAlarmReceiver.EXTRA_NOTE_ID) : "";
    String title = intent != null ? intent.getStringExtra(ReminderAlarmReceiver.EXTRA_TITLE) : "Reminder";
    String content = intent != null ? intent.getStringExtra(ReminderAlarmReceiver.EXTRA_CONTENT) : "";

    if (title == null || title.trim().isEmpty()) {
      title = "Reminder Alarm";
    }
    if (content == null || content.trim().isEmpty()) {
      content = "Scheduled note reminder";
    }

    ensureNotificationChannel();
    Notification notification = buildAlarmNotification(noteId, title, content);

    if (Build.VERSION.SDK_INT >= 34) {
      // ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK == 2
      startForeground(NOTIFICATION_ID, notification, 2);
    } else {
      startForeground(NOTIFICATION_ID, notification);
    }

    boolean alreadyPlayingSame =
        noteId != null
            && !noteId.isEmpty()
            && noteId.equals(activeNoteId)
            && mediaPlayer != null
            && isPlayerPlayingSafe();

    activeNoteId = noteId;
    if (!alreadyPlayingSame) {
      acquireWakeLock();
      startAlarmAudio();
      startAlarmVibration();
      scheduleAutoStopSafetyTimeout();
    }

    return START_NOT_STICKY;
  }

  private boolean isPlayerPlayingSafe() {
    try {
      return mediaPlayer != null && mediaPlayer.isPlaying();
    } catch (IllegalStateException e) {
      return false;
    }
  }

  private void ensureNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;

    NotificationChannel channel = nm.getNotificationChannel(CHANNEL_ID);
    if (channel == null) {
      channel =
          new NotificationChannel(
              CHANNEL_ID, "Reminder Alarms", NotificationManager.IMPORTANCE_HIGH);
      channel.setDescription("Alarm clock alerts for scheduled reminder notes");
      // Service handles looping alarm sound & vibration directly so Dismiss stops audio immediately
      channel.setSound(null, null);
      channel.enableVibration(false);
      channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
      channel.setBypassDnd(true);
      nm.createNotificationChannel(channel);
    }
  }

  private Notification buildAlarmNotification(String noteId, String title, String content) {
    int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      piFlags |= PendingIntent.FLAG_IMMUTABLE;
    }

    Intent openIntent = new Intent(this, MainActivity.class);
    openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    openIntent.putExtra(ReminderAlarmReceiver.EXTRA_NOTE_ID, noteId);
    PendingIntent openPendingIntent = PendingIntent.getActivity(this, 100, openIntent, piFlags);

    Intent dismissIntent = new Intent(this, ReminderAlarmReceiver.class);
    dismissIntent.setAction(ReminderAlarmReceiver.ACTION_DISMISS);
    dismissIntent.putExtra(ReminderAlarmReceiver.EXTRA_NOTE_ID, noteId);
    PendingIntent dismissPendingIntent =
        PendingIntent.getBroadcast(this, 101, dismissIntent, piFlags);

    Intent snoozeIntent = new Intent(this, ReminderAlarmReceiver.class);
    snoozeIntent.setAction(ReminderAlarmReceiver.ACTION_SNOOZE);
    snoozeIntent.putExtra(ReminderAlarmReceiver.EXTRA_NOTE_ID, noteId);
    snoozeIntent.putExtra(ReminderAlarmReceiver.EXTRA_TITLE, title);
    snoozeIntent.putExtra(ReminderAlarmReceiver.EXTRA_CONTENT, content);
    PendingIntent snoozePendingIntent =
        PendingIntent.getBroadcast(this, 102, snoozeIntent, piFlags);

    return new NotificationCompat.Builder(this, CHANNEL_ID)
        .setSmallIcon(getApplicationInfo().icon)
        .setContentTitle("Reminder: " + title)
        .setContentText(content)
        .setStyle(new NotificationCompat.BigTextStyle().bigText(content))
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setPriority(NotificationCompat.PRIORITY_MAX)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setOngoing(true)
        .setAutoCancel(false)
        .setContentIntent(openPendingIntent)
        .setFullScreenIntent(openPendingIntent, true)
        .addAction(0, "Snooze 5 min", snoozePendingIntent)
        .addAction(0, "Dismiss", dismissPendingIntent)
        .build();
  }

  private void acquireWakeLock() {
    if (wakeLock != null && wakeLock.isHeld()) return;
    PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
    if (pm != null) {
      wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SmartNotes:AlarmWakeLock");
      wakeLock.setReferenceCounted(false);
      wakeLock.acquire(AUTO_STOP_TIMEOUT_MS + 10_000L);
    }
  }

  private void startAlarmAudio() {
    stopAlarmAudio();

    Uri[] candidates =
        new Uri[] {
          RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
          RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
          RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
        };

    for (Uri uri : candidates) {
      if (uri == null) continue;
      MediaPlayer player = new MediaPlayer();
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
          player.setAudioAttributes(
              new AudioAttributes.Builder()
                  .setUsage(AudioAttributes.USAGE_ALARM)
                  .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                  .build());
        } else {
          player.setAudioStreamType(android.media.AudioManager.STREAM_ALARM);
        }
        player.setDataSource(this, uri);
        player.setLooping(true);
        player.prepare();
        player.start();
        mediaPlayer = player;
        return;
      } catch (Exception e) {
        try {
          player.release();
        } catch (Exception ignored) {
          // Ignore release errors
        }
      }
    }
  }

  private void stopAlarmAudio() {
    if (mediaPlayer != null) {
      try {
        if (mediaPlayer.isPlaying()) {
          mediaPlayer.stop();
        }
      } catch (Exception ignored) {
        // Ignore
      }
      try {
        mediaPlayer.release();
      } catch (Exception ignored) {
        // Ignore
      }
      mediaPlayer = null;
    }
  }

  @SuppressWarnings("deprecation")
  private void startAlarmVibration() {
    stopAlarmVibration();
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        VibratorManager vm =
            (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
        if (vm != null) {
          vibrator = vm.getDefaultVibrator();
        }
      } else {
        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
      }
      if (vibrator != null && vibrator.hasVibrator()) {
        long[] pattern = new long[] {0L, 550L, 450L};
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
        } else {
          vibrator.vibrate(pattern, 0);
        }
      }
    } catch (Exception ignored) {
      // Ignore vibration errors on devices without vibrator
    }
  }

  private void stopAlarmVibration() {
    if (vibrator != null) {
      try {
        vibrator.cancel();
      } catch (Exception ignored) {
        // Ignore
      }
      vibrator = null;
    }
  }

  private void scheduleAutoStopSafetyTimeout() {
    if (timeoutHandler == null) {
      timeoutHandler = new Handler(Looper.getMainLooper());
    }
    if (timeoutRunnable != null) {
      timeoutHandler.removeCallbacks(timeoutRunnable);
    }
    timeoutRunnable =
        new Runnable() {
          @Override
          public void run() {
            stopAlarmAudio();
            stopAlarmVibration();
          }
        };
    timeoutHandler.postDelayed(timeoutRunnable, AUTO_STOP_TIMEOUT_MS);
  }

  @Override
  public void onDestroy() {
    activeNoteId = null;
    if (timeoutHandler != null && timeoutRunnable != null) {
      timeoutHandler.removeCallbacks(timeoutRunnable);
    }
    stopAlarmAudio();
    stopAlarmVibration();
    if (wakeLock != null && wakeLock.isHeld()) {
      try {
        wakeLock.release();
      } catch (Exception ignored) {
        // Ignore
      }
      wakeLock = null;
    }
    super.onDestroy();
  }
}
