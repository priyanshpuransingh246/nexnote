import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { NoteItem } from './notesStorage';
import {
  applyPendingNativeActions,
  exportFileNative,
  parsePendingNativeActions,
  resolveYouTubeChromeTarget,
  serializeRemindersForNative,
  uint8ArrayToBase64,
  YOUTUBE_WEB_URL,
} from './androidBridge';
import { configureAndroidProject } from '../../scripts/setup-android-native.mjs';

test('resolveYouTubeChromeTarget selects native Chrome bridge inside APK and Chrome intent on Android web', () => {
  const nativeTarget = resolveYouTubeChromeTarget(
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36',
    true,
  );
  assert.equal(nativeTarget.mode, 'native');
  assert.equal(nativeTarget.url, YOUTUBE_WEB_URL);

  const androidWebTarget = resolveYouTubeChromeTarget(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0 Mobile Safari/537.36',
    false,
  );
  assert.equal(androidWebTarget.mode, 'android-intent');
  assert.ok(androidWebTarget.url.includes('package=com.android.chrome'));

  const desktopTarget = resolveYouTubeChromeTarget(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0 Safari/537.36',
    false,
  );
  assert.equal(desktopTarget.mode, 'web');
  assert.equal(desktopTarget.url, YOUTUBE_WEB_URL);
});

test('serializeRemindersForNative exports only active untriggered reminder alarms', () => {
  const futureIso = '2026-12-25T10:30:00.000Z';
  const notes: NoteItem[] = [
    {
      id: 'r-active',
      title: 'Medicine',
      content: 'After lunch',
      tag: 'reminders',
      date: '2026-12-16T10:00:00.000Z',
      reminderAt: futureIso,
      reminderTriggered: false,
    },
    {
      id: 'r-done',
      title: 'Completed',
      content: 'Done',
      tag: 'reminders',
      date: '2026-12-16T10:00:00.000Z',
      reminderAt: futureIso,
      reminderTriggered: true,
    },
    {
      id: 'plain',
      title: 'Idea',
      content: 'No alarm',
      tag: 'ideas',
      date: '2026-12-16T10:00:00.000Z',
    },
  ];

  const serialized = serializeRemindersForNative(notes);
  assert.equal(serialized.length, 1);
  assert.equal(serialized[0].id, 'r-active');
  assert.equal(serialized[0].triggerAtMs, new Date(futureIso).getTime());
});

test('applyPendingNativeActions syncs notification Dismiss and Snooze back to notes state', () => {
  const snoozeTargetMs = Date.UTC(2026, 11, 25, 11, 0, 0);
  const notes: NoteItem[] = [
    {
      id: 'n1',
      title: 'Call',
      content: 'Ring',
      tag: 'reminders',
      date: '2026-12-16T10:00:00.000Z',
      reminderAt: '2026-12-25T10:00:00.000Z',
      reminderTriggered: false,
    },
    {
      id: 'n2',
      title: 'Standup',
      content: 'Team',
      tag: 'reminders',
      date: '2026-12-16T10:00:00.000Z',
      reminderAt: '2026-12-25T10:30:00.000Z',
      reminderTriggered: false,
    },
  ];

  const parsed = parsePendingNativeActions(
    JSON.stringify([
      { noteId: 'n1', action: 'dismiss' },
      { noteId: 'n2', action: 'snooze', snoozeUntilMs: snoozeTargetMs },
    ]),
  );
  assert.equal(parsed.length, 2);

  const { nextNotes, changed } = applyPendingNativeActions(notes, parsed);
  assert.equal(changed, true);
  assert.equal(nextNotes[0].reminderTriggered, true);
  assert.equal(nextNotes[1].reminderTriggered, false);
  assert.equal(nextNotes[1].reminderAt, new Date(snoozeTargetMs).toISOString());
});

test('configureAndroidProject injects Chrome queries, alarm permissions, service, receivers, Java classes, and Nexnote icons', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'smartnotes-apk-test-'));
  try {
    const nativeDir = path.join(tmpRoot, 'android-native');
    fs.mkdirSync(path.join(nativeDir, 'icons'), { recursive: true });
    for (const file of fs.readdirSync(path.join(process.cwd(), 'android-native'))) {
      const srcPath = path.join(process.cwd(), 'android-native', file);
      if (fs.statSync(srcPath).isFile()) {
        fs.copyFileSync(srcPath, path.join(nativeDir, file));
      }
    }
    for (const iconFile of fs.readdirSync(path.join(process.cwd(), 'android-native/icons'))) {
      fs.copyFileSync(
        path.join(process.cwd(), 'android-native/icons', iconFile),
        path.join(nativeDir, 'icons', iconFile),
      );
    }

    const resMain = path.join(tmpRoot, 'android/app/src/main');
    const valuesDir = path.join(resMain, 'res/values');
    fs.mkdirSync(valuesDir, { recursive: true });
    fs.writeFileSync(
      path.join(valuesDir, 'strings.xml'),
      `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Placeholder</string>
    <string name="title_activity_main">Placeholder</string>
</resources>
`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(resMain, 'AndroidManifest.xml'),
      `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="@string/app_name">
        <activity android:name=".MainActivity">
        </activity>
    </application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
`,
      'utf8',
    );

    const res = configureAndroidProject(tmpRoot);
    assert.equal(res.copiedFiles.length, 6);
    assert.ok(res.installedIconCount >= 11);

    const updatedManifest = fs.readFileSync(res.manifestPath, 'utf8');
    assert.ok(updatedManifest.includes('com.android.chrome'));
    assert.ok(updatedManifest.includes('android.permission.USE_EXACT_ALARM'));
    assert.ok(updatedManifest.includes('android.permission.SCHEDULE_EXACT_ALARM'));
    assert.ok(updatedManifest.includes('android.permission.POST_NOTIFICATIONS'));
    assert.ok(updatedManifest.includes('android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK'));
    assert.ok(updatedManifest.includes('.AlarmRingingService'));
    assert.ok(updatedManifest.includes('.ReminderAlarmReceiver'));
    assert.ok(updatedManifest.includes('.ReminderBootReceiver'));
    assert.ok(updatedManifest.includes('vnd.fbook'));

    const updatedStrings = fs.readFileSync(path.join(valuesDir, 'strings.xml'), 'utf8');
    assert.ok(updatedStrings.includes('<string name="app_name">Nexnote</string>'));
    assert.ok(updatedStrings.includes('<string name="title_activity_main">Nexnote</string>'));

    assert.ok(fs.existsSync(path.join(resMain, 'res/mipmap-xxxhdpi/ic_launcher.png')));
    assert.ok(fs.existsSync(path.join(resMain, 'res/mipmap-xxxhdpi/ic_launcher_foreground.png')));
    assert.ok(fs.existsSync(path.join(resMain, 'res/mipmap-anydpi-v26/ic_launcher.xml')));

    const targetJavaDir = path.join(tmpRoot, 'android/app/src/main/java/com/amiproject/smartnotes');
    assert.ok(fs.existsSync(path.join(targetJavaDir, 'MainActivity.java')));
    assert.ok(fs.existsSync(path.join(targetJavaDir, 'AlarmRingingService.java')));

    const mainJava = fs.readFileSync(path.join(targetJavaDir, 'MainActivity.java'), 'utf8');
    assert.ok(mainJava.includes('exportFileBase64'));
    assert.ok(mainJava.includes('MediaStore.Downloads'));
    assert.ok(mainJava.includes('FileProvider.getUriForFile'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('uint8ArrayToBase64 and exportFileNative safely encode multi-chunk binary payloads for Android WebView', () => {
  const largeBytes = new Uint8Array(20000);
  for (let i = 0; i < largeBytes.length; i++) {
    largeBytes[i] = i % 251;
  }
  const encoded = uint8ArrayToBase64(largeBytes);
  const decoded = Buffer.from(encoded, 'base64');
  assert.equal(decoded.length, largeBytes.length);
  assert.equal(decoded[0], largeBytes[0]);
  assert.equal(decoded[19999], largeBytes[19999]);

  const g = globalThis as unknown as { window?: { SmartNotesAndroid?: Record<string, unknown> } };
  const prevWindow = g.window;
  let capturedFilename = '';
  let capturedMime = '';
  let capturedBase64 = '';
  g.window = {
    SmartNotesAndroid: {
      exportFileBase64: (filename: string, mime: string, base64: string) => {
        capturedFilename = filename;
        capturedMime = mime;
        capturedBase64 = base64;
        return 'saved_and_shared';
      },
    },
  };
  try {
    const result = exportFileNative(largeBytes, 'My_Note.pdf', 'application/pdf', 'My Note');
    assert.equal(result, 'saved_and_shared');
    assert.equal(capturedFilename, 'My_Note.pdf');
    assert.equal(capturedMime, 'application/pdf');
    assert.equal(capturedBase64, encoded);
  } finally {
    g.window = prevWindow;
  }
});
