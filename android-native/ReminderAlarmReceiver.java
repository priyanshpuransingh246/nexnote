package com.amiproject.smartnotes;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;

public class ReminderAlarmReceiver extends BroadcastReceiver {
  public static final String ACTION_ALARM_TRIGGER = "com.amiproject.smartnotes.ACTION_ALARM_TRIGGER";
  public static final String ACTION_DISMISS = "com.amiproject.smartnotes.ACTION_DISMISS";
  public static final String ACTION_SNOOZE = "com.amiproject.smartnotes.ACTION_SNOOZE";

  public static final String EXTRA_NOTE_ID = "noteId";
  public static final String EXTRA_TITLE = "title";
  public static final String EXTRA_CONTENT = "content";

  @Override
  public void onReceive(Context context, Intent intent) {
    if (intent == null || intent.getAction() == null) return;
    String action = intent.getAction();
    String noteId = intent.getStringExtra(EXTRA_NOTE_ID);
    String title = intent.getStringExtra(EXTRA_TITLE);
    String content = intent.getStringExtra(EXTRA_CONTENT);

    if (ACTION_ALARM_TRIGGER.equals(action)) {
      Intent serviceIntent = new Intent(context, AlarmRingingService.class);
      serviceIntent.putExtra(EXTRA_NOTE_ID, noteId);
      serviceIntent.putExtra(EXTRA_TITLE, title);
      serviceIntent.putExtra(EXTRA_CONTENT, content);
      ContextCompat.startForegroundService(context, serviceIntent);
      return;
    }

    if (ACTION_DISMISS.equals(action)) {
      stopRingingAndNotification(context);
      if (noteId != null && !noteId.isEmpty()) {
        ReminderStore.removeReminder(context, noteId);
        ReminderStore.addPendingAction(context, noteId, "dismiss", 0L);
      }
      return;
    }

    if (ACTION_SNOOZE.equals(action)) {
      stopRingingAndNotification(context);
      if (noteId != null && !noteId.isEmpty()) {
        long snoozeUntilMs = System.currentTimeMillis() + 5L * 60L * 1000L;
        ReminderStore.ScheduledReminder snoozed =
            new ReminderStore.ScheduledReminder(
                noteId,
                title != null ? title : "Reminder",
                content != null ? content : "",
                snoozeUntilMs);
        ReminderStore.upsertReminder(context, snoozed);
        ReminderAlarmScheduler.scheduleSingle(context, snoozed);
        ReminderStore.addPendingAction(context, noteId, "snooze", snoozeUntilMs);
      }
    }
  }

  public static void stopRingingAndNotification(Context context) {
    context.stopService(new Intent(context, AlarmRingingService.class));
    NotificationManager nm =
        (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) {
      nm.cancel(AlarmRingingService.NOTIFICATION_ID);
    }
  }
}
