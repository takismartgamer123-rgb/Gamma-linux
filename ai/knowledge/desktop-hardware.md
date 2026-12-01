# Linux desktop and hardware troubleshooting reference

## Graphics and display
Start with read-only checks:
```bash
lspci -nnk
lsmod
uname -r
journalctl -b -p warning --no-pager
```
Check the exact GPU, kernel, driver and display server before suggesting changes. Many Intel and AMD GPUs use in-kernel drivers. For older GPUs, distinguish a missing driver from unsupported graphics features, firmware issues, and compositor/display configuration. Do not prescribe nomodeset or acpi=off as permanent fixes without diagnosis.

## Audio
Identify the stack before changing settings:
```bash
aplay -l
amixer scontrols
pactl info
wpctl status
```
Some commands may not be installed. ALSA is the sound foundation; PulseAudio and PipeWire are audio servers; desktop mixers are control interfaces. They are related but not interchangeable. Check which server is active and whether the device is muted before changing configuration.

## Network
```bash
ip link
ip address
ip route
cat /etc/resolv.conf
```
Identify the network manager:
- NetworkManager: nmcli general status, nmcli device status
- ConnMan: connmanctl state, connmanctl services
- systemd-networkd: networkctl

Do not run multiple network managers against the same interface. Separate link/Wi-Fi association, IP assignment, routing and DNS when diagnosing connectivity.

## Bluetooth
```bash
rfkill list
bluetoothctl list
bluetoothctl show
```
Check whether the adapter is blocked, detected by the kernel, and managed by BlueZ. On systemd systems, systemctl status bluetooth can show daemon state. Do not assume a Bluetooth GUI app is installed merely because BlueZ is present.

## Power, battery and thermal
```bash
upower -e
sensors
cat /sys/class/thermal/thermal_zone0/temp
```
Tools and sysfs paths vary by hardware. Distinguish battery reporting, CPU frequency scaling, thermal throttling and suspend/resume failures.

## Touchpads and input
```bash
libinput list-devices
xinput list
```
Availability depends on installed tools and the display stack. Identify the session type and input driver before recommending configuration changes.

## Hardware inventory
```bash
lscpu
free -h
lsblk -o NAME,SIZE,TYPE,FSTYPE,MODEL
lspci -nnk
lsusb
```
Ask for the exact hardware model and relevant output. Avoid inferring support solely from a product family name.

## Troubleshooting method
1. Reproduce the problem and record the exact error.
2. Gather read-only hardware, kernel and service information.
3. Identify which layer is failing.
4. Change one thing at a time.
5. Record how to revert the change.
6. Verify after reboot if the change is persistent.
