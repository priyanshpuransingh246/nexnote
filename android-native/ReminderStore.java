package com.amiproject.smartnotes;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class ReminderStore {
  private static final String PREFS_NAME = "smart_notes_reminders";
  private static final String KEY_SCHEDULED = "scheduled_reminders";
  private static final String KEY_PENDING_ACTIONS = "pending_actions";
  private static final Object LOCK = new Object();

  public static final class ScheduledReminder {
    public final String id;
    public final String title;
    public final String content;
    public final long triggerAtMs;

    public ScheduledReminder(String id, String title, String content, long triggerAtMs) {
      this.id = id;
      this.title = title;
      this.content = content;
      this.triggerAtMs = triggerAtMs;
    }
  }

  private ReminderStore() {}

  private static SharedPreferences getPrefs(Context context) {
    return context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
  }

  public static List<ScheduledReminder> parseRemindersJson(String json) {
    List<ScheduledReminder> list = new ArrayList<>();
    if (json == null || json.trim().isEmpty()) return list;
    try {
      JSONArray arr = new JSONArray(json);
      for (int i = 0; i < arr.length(); i++) {
        JSONObject obj = arr.optJSONObject(i);
        if (obj == null) continue;
        String id = obj.optString("id", "").trim();
        long triggerAtMs = obj.optLong("triggerAtMs", 0L);
        if (id.isEmpty() || triggerAtMs <= 0L) continue;
        String title = obj.optString("title", "Reminder");
        String content = obj.optString("content", "");
        list.add(new ScheduledReminder(id, title, content, triggerAtMs));
      }
    } catch (JSONException ignored) {
      // Ignore malformed payload
    }
    return list;
  }

  public static void saveScheduledReminders(Context context, List<ScheduledReminder> reminders) {
    JSONArray arr = new JSONArray();
    for (ScheduledReminder r : reminders) {
      try {
        JSONObject obj = new JSONObject();
        obj.put("id", r.id);
        obj.put("title", r.title);
        obj.put("content", r.content);
        obj.put("triggerAtMs", r.triggerAtMs);
        arr.put(obj);
      } catch (JSONException ignored) {
        // Skip invalid entry
      }
    }
    synchronized (LOCK) {
      getPrefs(context).edit().putString(KEY_SCHEDULED, arr.toString()).apply();
    }
  }

  public static List<ScheduledReminder> getScheduledReminders(Context context) {
    String raw;
    synchronized (LOCK) {
      raw = getPrefs(context).getString(KEY_SCHEDULED, "[]");
    }
    return parseRemindersJson(raw);
  }

  public static void removeReminder(Context context, String noteId) {
    if (noteId == null || noteId.isEmpty()) return;
    synchronized (LOCK) {
      List<ScheduledReminder> current = getScheduledReminders(context);
      List<ScheduledReminder> next = new ArrayList<>();
      for (ScheduledReminder r : current) {
        if (!noteId.equals(r.id)) {
          next.add(r);
        }
      }
      saveScheduledReminders(context, next);
    }
  }

  public static void upsertReminder(Context context, ScheduledReminder reminder) {
    if (reminder == null || reminder.id == null || reminder.id.isEmpty()) return;
    synchronized (LOCK) {
      List<ScheduledReminder> current = getScheduledReminders(context);
      List<ScheduledReminder> next = new ArrayList<>();
      boolean replaced = false;
      for (ScheduledReminder r : current) {
        if (reminder.id.equals(r.id)) {
          next.add(reminder);
          replaced = true;
        } else {
          next.add(r);
        }
      }
      if (!replaced) {
        next.add(reminder);
      }
      saveScheduledReminders(context, next);
    }
  }

  public static void addPendingAction(
      Context context, String noteId, String action, long snoozeUntilMs) {
    if (noteId == null || noteId.isEmpty() || action == null || action.isEmpty()) return;
    synchronized (LOCK) {
      SharedPreferences prefs = getPrefs(context);
      String raw = prefs.getString(KEY_PENDING_ACTIONS, "[]");
      JSONArray arr;
      try {
        arr = new JSONArray(raw);
      } catch (JSONException e) {
        arr = new JSONArray();
      }
      try {
        JSONObject entry = new JSONObject();
        entry.put("noteId", noteId);
        entry.put("action", action);
        if (snoozeUntilMs > 0L) {
          entry.put("snoozeUntilMs", snoozeUntilMs);
        }
        arr.put(entry);
        prefs.edit().putString(KEY_PENDING_ACTIONS, arr.toString()).apply();
      } catch (JSONException ignored) {
        // Ignore
      }
    }
  }

  public static String consumePendingActionsJson(Context context) {
    synchronized (LOCK) {
      SharedPreferences prefs = getPrefs(context);
      String raw = prefs.getString(KEY_PENDING_ACTIONS, "[]");
      if (!"[]".equals(raw)) {
        prefs.edit().putString(KEY_PENDING_ACTIONS, "[]").apply();
      }
      return raw != null ? raw : "[]";
    }
  }
}
