package com.amiproject.smartnotes;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.util.ArrayList;
import java.util.List;

public final class ReminderAlarmScheduler {
  private ReminderAlarmScheduler() {}

  public static int requestCodeForId(String noteId) {
    if (noteId == null) return 1001;
    return ((noteId.hashCode() & 0x7fffffff) % 900000) + 1000;
  }

  private static PendingIntent buildTriggerPendingIntent(
      Context context, String noteId, String title, String content) {
    Intent intent = new Intent(context, ReminderAlarmReceiver.class);
    intent.setAction(ReminderAlarmReceiver.ACTION_ALARM_TRIGGER);
    intent.putExtra(ReminderAlarmReceiver.EXTRA_NOTE_ID, noteId);
    intent.putExtra(ReminderAlarmReceiver.EXTRA_TITLE, title != null ? title : "Reminder");
    intent.putExtra(ReminderAlarmReceiver.EXTRA_CONTENT, content != null ? content : "");

    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      flags |= PendingIntent.FLAG_IMMUTABLE;
    }
    return PendingIntent.getBroadcast(context, requestCodeForId(noteId), intent, flags);
  }

  public static void cancelSingle(Context context, String noteId) {
    if (noteId == null || noteId.isEmpty()) return;
    AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (alarmManager == null) return;
    PendingIntent pi = buildTriggerPendingIntent(context, noteId, "", "");
    alarmManager.cancel(pi);
    pi.cancel();
  }

  public static void scheduleSingle(Context context, ReminderStore.ScheduledReminder reminder) {
    if (reminder == null || reminder.id == null || reminder.id.isEmpty()) return;
    AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (alarmManager == null) return;

    long now = System.currentTimeMillis();
    if (reminder.triggerAtMs <= now - 10_000L) {
      return;
    }
    long targetMs = Math.max(reminder.triggerAtMs, now + 500L);

    PendingIntent alarmPendingIntent =
        buildTriggerPendingIntent(context, reminder.id, reminder.title, reminder.content);

    Intent launchIntent = new Intent(context, MainActivity.class);
    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    int showFlags = PendingIntent.FLAG_UPDATE_CURRENT;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      showFlags |= PendingIntent.FLAG_IMMUTABLE;
    }
    PendingIntent showIntent = PendingIntent.getActivity(context, 0, launchIntent, showFlags);

    boolean canExact = true;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      canExact = alarmManager.canScheduleExactAlarms();
    }

    try {
      if (canExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
        AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(targetMs, showIntent);
        alarmManager.setAlarmClock(info, alarmPendingIntent);
        return;
      }
      if (canExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        alarmManager.setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP, targetMs, alarmPendingIntent);
        return;
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, targetMs, alarmPendingIntent);
      } else {
        alarmManager.set(AlarmManager.RTC_WAKEUP, targetMs, alarmPendingIntent);
      }
    } catch (SecurityException ignored) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, targetMs, alarmPendingIntent);
      } else {
        alarmManager.set(AlarmManager.RTC_WAKEUP, targetMs, alarmPendingIntent);
      }
    }
  }

  public static void replaceAll(
      Context context, List<ReminderStore.ScheduledReminder> nextReminders) {
    List<ReminderStore.ScheduledReminder> previous = ReminderStore.getScheduledReminders(context);
    for (ReminderStore.ScheduledReminder oldItem : previous) {
      cancelSingle(context, oldItem.id);
    }

    long cutoff = System.currentTimeMillis() - 10_000L;
    List<ReminderStore.ScheduledReminder> upcoming = new ArrayList<>();
    for (ReminderStore.ScheduledReminder item : nextReminders) {
      if (item.triggerAtMs > cutoff) {
        upcoming.add(item);
      }
    }

    ReminderStore.saveScheduledReminders(context, upcoming);
    for (ReminderStore.ScheduledReminder item : upcoming) {
      scheduleSingle(context, item);
    }
  }
}
