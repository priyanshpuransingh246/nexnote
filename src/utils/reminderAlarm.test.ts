import test from 'node:test';
import assert from 'node:assert/strict';
import type { NoteItem } from './notesStorage';
import {
  combineLocalDateAndTime,
  computeSnoozeIso,
  findDueReminders,
  splitIsoToLocalDateAndTime,
} from './reminderAlarm';

test('combineLocalDateAndTime and splitIsoToLocalDateAndTime round-trip cleanly', () => {
  const iso = combineLocalDateAndTime('2026-12-20', '09:45');
  assert.ok(iso);
  const split = splitIsoToLocalDateAndTime(iso);
  assert.equal(split.date, '2026-12-20');
  assert.equal(split.time, '09:45');
  assert.equal(combineLocalDateAndTime('', '09:45'), undefined);
});

test('findDueReminders returns only untriggered reminders whose time has arrived', () => {
  const baseNow = Date.UTC(2026, 11, 20, 10, 0, 0);
  const notes: NoteItem[] = [
    {
      id: 'due-1',
      title: 'Take medicine',
      content: 'Water + tablet',
      tag: 'reminders',
      date: new Date(baseNow - 3600_000).toISOString(),
      reminderAt: new Date(baseNow - 5_000).toISOString(),
      reminderTriggered: false,
    },
    {
      id: 'dismissed-2',
      title: 'Old alarm',
      content: 'Done',
      tag: 'reminders',
      date: new Date(baseNow - 7200_000).toISOString(),
      reminderAt: new Date(baseNow - 60_000).toISOString(),
      reminderTriggered: true,
    },
    {
      id: 'future-3',
      title: 'Evening meeting',
      content: 'Zoom call',
      tag: 'reminders',
      date: new Date(baseNow).toISOString(),
      reminderAt: new Date(baseNow + 600_000).toISOString(),
      reminderTriggered: false,
    },
  ];

  const due = findDueReminders(notes, baseNow);
  assert.equal(due.length, 1);
  assert.equal(due[0].id, 'due-1');
});

test('computeSnoozeIso shifts reminder forward by snooze minutes', () => {
  const baseNow = Date.UTC(2026, 11, 20, 10, 0, 0);
  const snoozed = computeSnoozeIso(baseNow, 5);
  assert.equal(new Date(snoozed).getTime(), baseNow + 300_000);
});
