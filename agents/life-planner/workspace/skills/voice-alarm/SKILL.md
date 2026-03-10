---
name: voice-alarm
description: Voice Alarm & Reminder for Mac mini. Configure scheduled voice announcements or trigger immediate speech.
metadata:
  openclaw:
    emoji: "⏰"
    requires:
      bins: ["say"]
---

# Voice Alarm & Reminder ⏰

A minimalist, local voice alarm system for Mac mini. It runs in the background and announces messages based on your schedule.

## Features

- **Scheduled Announcements**: Hourly chimes or interval-based reminders.
- **Immediate Speech**: Make the agent speak text instantly.
- **Quiet Hours**: Automatically suppresses announcements during sleep time (default 23:00-08:00).
- **Single Config**: All settings managed in `~/.openclaw/voice-alarm.json`.

## Quick Start

```bash
# Start the alarm daemon
voice-alarm start

# Check status & config
voice-alarm status

# Speak immediately (test)
voice-alarm speak "System online."
```

## Configuration

The configuration is stored in `~/.openclaw/voice-alarm.json`.

| Command | Description |
|---------|-------------|
| `voice-alarm set message <text>` | Set the text to announce periodically |
| `voice-alarm set mode hourly` | Announce at every hour (XX:00) |
| `voice-alarm set mode interval` | Announce every N minutes |
| `voice-alarm set every <min>` | Set interval minutes (for interval mode) |
| `voice-alarm enable / disable` | Turn the alarm on or off |
| `voice-alarm quiet set 23:00 08:00` | Set quiet hours (start end) |

## Examples

### 1. Hourly Chime
"Announce 'It is time' every hour."
```bash
voice-alarm set mode hourly
voice-alarm set message "It is time."
voice-alarm start
```

### 2. Pomodoro-like Reminder
"Remind me to stretch every 30 minutes."
```bash
voice-alarm set mode interval
voice-alarm set every 30
voice-alarm set message "Time to stretch and relax."
voice-alarm start
```

### 3. Immediate Announcement
"Say 'Welcome back' right now."
```bash
voice-alarm speak "Welcome back, Commander."
```

## Logs
Logs are written to `~/.openclaw/agents/life-planner/workspace/memory/reminder.log`.
Use `voice-alarm status` to see the current configuration.
