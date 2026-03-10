# Agent Guide: Voice Alarm ⏰

> How to use the `voice-alarm` skill effectively.

## 🎯 Purpose
The `voice-alarm` skill allows you to control the local Mac mini voice system. Use it to:
1. Announce scheduled reminders (hourly or interval-based).
2. Speak immediate messages (notifications, alerts).
3. Manage quiet hours to avoid disturbing the user.

## 🗣️ Common Tasks

### 1. Speak Immediately
When you need to announce something right now (e.g., after a task completes or an alert):

**Pattern:**
```bash
voice-alarm speak "<text>"
```

**Example:**
> User: "Tell me when the download is done."
> Agent (after task): `voice-alarm speak "Download complete, Commander."`

### 2. Set Periodic Reminder
When the user wants a recurring reminder (e.g., drink water, stretch, check email):

**Pattern:**
1. Set the message: `voice-alarm set message "<text>"`
2. Set the mode: `voice-alarm set mode interval` (or `hourly`)
3. Set the interval (if mode is interval): `voice-alarm set every <minutes>`
4. Ensure it's running: `voice-alarm start` (idempotent)

**Example:**
> User: "Remind me to drink water every 30 minutes."
> Agent:
> 1. `voice-alarm set message "Time to hydrate."`
> 2. `voice-alarm set mode interval`
> 3. `voice-alarm set every 30`
> 4. `voice-alarm start`

### 3. Check Status
To see what the alarm is currently configured to do:

**Pattern:**
```bash
voice-alarm status
```

**Output Example:**
```
enabled: true
mode:    hourly
every:   60 minutes
times:   []
quiet:   23:00 → 08:00
message: Time to hydrate.
```

### 4. Manage Quiet Hours
To respect the user's sleep schedule:

**Pattern:**
```bash
voice-alarm quiet set <start_time> <end_time>
```

**Example:**
> User: "Don't disturb me between 10 PM and 7 AM."
> Agent: `voice-alarm quiet set 22:00 07:00`

## ⚙️ Configuration File
All settings are stored in `~/.openclaw/voice-alarm.json`. You can edit this file directly if complex changes are needed, but using the CLI commands is safer and preferred.

## ⚠️ Best Practices
- **Keep it short**: Voice messages should be concise.
- **Check status first**: Before overwriting a reminder, check `status` to see if an important one is already active.
- **Respect quiet hours**: The system handles this automatically, but be aware that `speak` commands might still be audible if forced (system design choice: `speak` is immediate).
