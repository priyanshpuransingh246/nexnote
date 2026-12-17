package com.amiproject.smartnotes;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.List;

public class ReminderBootReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    if (intent == null || intent.getAction() == null) return;
    List<ReminderStore.ScheduledReminder> saved = ReminderStore.getScheduledReminders(context);
    if (!saved.isEmpty()) {
      ReminderAlarmScheduler.replaceAll(context, saved);
    }
  }
}
