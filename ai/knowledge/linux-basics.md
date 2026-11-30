# Linux and Debian technical notes for Gamma AI

This is a compact reference index for common Linux support questions. It is not a substitute for the exact documentation of the user's installed distribution and version.

## Debian package management

- APT package indexes are refreshed with: sudo apt update
- Upgrade installed packages with: sudo apt upgrade
- Inspect package metadata with: apt show PACKAGE
- Search package names/descriptions with: apt search TERM
- Inspect installed package files with: dpkg -L PACKAGE
- Inspect package ownership of a file with: dpkg -S /path/to/file
- Simulate package removal before doing it with: sudo apt -s remove PACKAGE
- Check dependency state with: sudo apt-get check
- Do not recommend autoremove or purge blindly. Review the proposed package list first.
- Debian reference: https://www.debian.org/doc/manuals/debian-handbook/apt.en.html
- APT manual: https://manpages.debian.org/apt/apt.8.en.html

## systemd and services

- Inspect service state with: systemctl status SERVICE
- Inspect failed units with: systemctl --failed
- Read service logs with: journalctl -u SERVICE -b
- Inspect the current boot log with: journalctl -b
- Do not assume every Linux distribution uses systemd. Check the init system first.
- systemd documentation: https://www.freedesktop.org/software/systemd/man/

## Kernel and boot troubleshooting

- Kernel and machine messages: dmesg
- Current kernel: uname -a
- Boot mode checks may use: test -d /sys/firmware/efi && echo UEFI || echo BIOS
- For boot failures, collect exact boot parameters, kernel version, firmware mode and relevant logs before proposing changes.
- Avoid changing GRUB, EFI boot entries, partitions or initramfs without a backup and a clear diagnosis.
- Linux kernel documentation: https://docs.kernel.org/

## Networking

- Inspect interfaces and addresses with: ip address
- Inspect routes with: ip route
- Inspect DNS resolver status with: resolvectl status (when systemd-resolved is installed)
- NetworkManager systems can use: nmcli device status
- ConnMan systems can use: connmanctl state and connmanctl services
- Do not assume NetworkManager, ConnMan, systemd-networkd or resolvconf is installed. Identify the active network manager first.
- iproute2 manual: https://man7.org/linux/man-pages/man8/ip.8.html

## Audio

- ALSA device list: aplay -l
- Mixer controls: amixer scontrols
- PipeWire status: systemctl --user status pipewire (only if PipeWire is installed and systemd user services are in use)
- PulseAudio status: pactl info (only if PulseAudio is installed)
- Do not assume PulseAudio, PipeWire or a particular desktop audio app is present. Identify installed services and devices first.
- ALSA project: https://www.alsa-project.org/
- PipeWire documentation: https://docs.pipewire.org/

## Bluetooth

- Check adapter visibility with: bluetoothctl list
- Inspect controller state with: bluetoothctl show
- Bluetooth service status on systemd systems: systemctl status bluetooth
- BlueZ is the common Linux Bluetooth protocol stack, but its daemon and tools may not be installed or enabled.
- BlueZ documentation: https://www.bluez.org/

## Desktop environments and Moksha

- Desktop modules, configuration storage and first-run behavior vary by Enlightenment/Moksha version and distribution packaging.
- Do not assume a module is installed merely because the desktop supports it.
- Verify installed package names and available module files using the package manager and filesystem before recommending configuration changes.
- Enlightenment documentation: https://www.enlightenment.org/

## Safe diagnostic workflow

1. Identify the distribution and release: cat /etc/os-release
2. Identify architecture: dpkg --print-architecture (Debian-family systems)
3. Identify kernel: uname -r
4. Identify hardware: lscpu and free -h
5. Reproduce the issue and capture the exact error.
6. Prefer read-only inspection before modifying packages, services, boot entries or partitions.
7. Explain each proposed command and its possible effect.

Never ask a user to share passwords, API keys, private keys, recovery codes, or unredacted personal logs.
