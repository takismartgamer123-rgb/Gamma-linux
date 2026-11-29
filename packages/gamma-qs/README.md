# Gamma QS — Warden (2.7.2)

Gamma QS is the planned native Moksha Gadcon quick-settings module for Gamma Linux.
It is intended to replace Gamma Control Center for day-to-day quick controls.

## Non-negotiable design

- Native Moksha module (C + EFL), not a web view or a standalone tray application.
- No always-running daemon. The module talks to the desktop/session services and invokes existing system tools only when a user requests an action.
- Reflect real system state. A tile must not claim that a change succeeded until the relevant backend confirms it.
- Optional hardware features must degrade independently. Missing Bluetooth, audio, or backlight hardware must not prevent the rest of the panel from loading.
- Support both Debian i386 and amd64.
- Keep the existing Gamma Control Center installed until feature parity and upgrade/rollback tests are complete.

## Planned controllers

| Controller | Preferred interface | Fallback |
|---|---|---|
| Network | ConnMan D-Bus | `connmanctl` |
| Bluetooth | BlueZ D-Bus | `bluetoothctl` |
| Audio | PulseAudio/PipeWire Pulse protocol | ALSA `amixer` |
| Brightness | Moksha `e_backlight_*` API | `brightnessctl` |
| Power | systemd/logind D-Bus | desktop power actions |
| Media | MPRIS over D-Bus | Hidden when no player is present |

`alsamixer` is an interactive diagnostic utility, not an audio-control backend.
`pulseaudio` is a sound server; `pactl` is its command-line control client.

## UI direction

Gamma Aurora: dark purple/black surfaces, restrained translucent layers, clear active/inactive states, compact and expanded layouts, keyboard accessibility, and no expensive blur dependency. Tile order and visibility will be user-configurable.

## Build and validation policy

The module must be built against the exact Moksha development headers/API used by the target Gamma ISO. CI must build Debian packages for i386 and amd64 and run package/module metadata checks. Runtime acceptance still requires tests on a real Gamma Legacy machine and a VM; CI success alone is not evidence that hardware controls work.

## Current status

This directory records the agreed architecture. Implementation is not yet declared complete: the exact Moksha package/API revision and the installed backend set must be confirmed from the current 2.7.2 ISO before freezing ABI assumptions or replacing Gamma Control Center.