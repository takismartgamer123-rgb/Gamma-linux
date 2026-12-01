# Debian system administration reference

Use this guide for general Debian-family troubleshooting. Confirm the installed release and init system before applying distribution-specific instructions.

## Identify the system
```bash
cat /etc/os-release
uname -r
dpkg --print-architecture
ps -p 1 -o comm=
```
The first command identifies the release, uname reports the running kernel, dpkg reports package architecture, and PID 1 helps identify the init system. Do not assume systemd.

## APT and dpkg
- Refresh package indexes: sudo apt update
- Upgrade packages: sudo apt upgrade
- Search: apt search TERM
- Package details: apt show PACKAGE
- Installed package files: dpkg -L PACKAGE
- Owning package: dpkg -S /path/to/file
- Package state: dpkg -l PACKAGE
- Dependency consistency: sudo apt-get check
- Simulate an operation: sudo apt -s install PACKAGE
- Inspect held packages: apt-mark showhold

APT update downloads repository metadata; it does not upgrade packages. Never recommend deleting apt or dpkg lock files while package tools may be running. Do not advise blind autoremove, purge, or forced dpkg operations. Read the proposed transaction first.

## Services and logs
On systemd systems:
```bash
systemctl --failed
systemctl status SERVICE
journalctl -u SERVICE -b --no-pager
journalctl -b -p warning --no-pager
```
On non-systemd systems, identify the init system and use its native service/logging tools. “Unit not found” may mean the service is absent, differently named, or the system does not use systemd.

## Storage and filesystems
Read-only inspection:
```bash
lsblk -f
df -hT
findmnt
blkid
```
Explain the distinction between a disk, a partition and a mounted filesystem. Do not suggest formatting, repartitioning, filesystem repair, or deleting data without a verified backup and exact target. Filesystem repair tools should not be run on a mounted filesystem.

## Users, permissions and processes
- Current user: id
- File permissions: stat FILE
- Process list: ps aux
- Interactive process view: top
- Memory: free -h
- Directory usage: du -sh PATH

Explain least privilege. Avoid recursive permission changes such as chmod -R 777.

## References
- Debian Handbook: https://www.debian.org/doc/manuals/debian-handbook/
- APT manual: https://manpages.debian.org/apt/apt.8.en.html
- dpkg manual: https://manpages.debian.org/dpkg/dpkg.1.en.html
