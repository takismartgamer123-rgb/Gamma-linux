#!/usr/bin/env bash
set -euo pipefail

ISO="${1:-output/gamma-legacy.iso}"
WORK_DIR="${RUNNER_TEMP:-$PWD}/gamma-legacy-live-installer-test"
LIVE_PID="$WORK_DIR/qemu-live.pid"
INSTALLED_PID="$WORK_DIR/qemu-installed.pid"
LIVE_PORT="${GAMMA_SERIAL_PORT:-4444}"
INSTALLED_PORT="${GAMMA_INSTALLED_SERIAL_PORT:-4445}"
TARGET_IMAGE="$WORK_DIR/gamma-installed-target.qcow2"
TARGET_ROOT="/mnt/gamma-installer-target"

for tool in qemu-system-i386 qemu-img expect nc; do
    command -v "$tool" >/dev/null 2>&1 || {
        echo "Required test tool missing: $tool" >&2
        exit 2
    }
done
test -s "$ISO"
mkdir -p "$WORK_DIR"
qemu-img create -f qcow2 "$TARGET_IMAGE" 8G

cleanup() {
    for pidfile in "$LIVE_PID" "$INSTALLED_PID"; do
        if [ -s "$pidfile" ]; then
            kill "$(cat "$pidfile")" 2>/dev/null || true
        fi
    done
}
trap cleanup EXIT

# Boot the official build output with a disposable target disk and user-mode NAT.
qemu-system-i386 \
    -machine pc \
    -accel tcg,thread=multi \
    -cpu qemu32 \
    -m 1536 \
    -smp 2 \
    -cdrom "$ISO" \
    -drive "file=$TARGET_IMAGE,if=virtio,format=qcow2" \
    -netdev user,id=net0 \
    -device e1000,netdev=net0 \
    -boot d \
    -display none \
    -serial "tcp:127.0.0.1:$LIVE_PORT,server,nowait" \
    -monitor none \
    -no-reboot \
    -daemonize \
    -pidfile "$LIVE_PID"

export WORK_DIR LIVE_PORT TARGET_ROOT
expect <<'EXPECT'
set timeout 900
log_file -noappend "$env(WORK_DIR)/serial-console.log"
spawn -noecho nc 127.0.0.1 $env(LIVE_PORT)

expect {
    -re {GAMMA_LIVE_SESSION_READY=1} {}
    timeout { puts stderr "Timed out waiting for Gamma Live Session provisioning."; exit 10 }
    eof { puts stderr "QEMU serial connection closed before Live Session was ready."; exit 11 }
}
expect {
    -re {gamma@[^\r\n]*[$#] ?} {}
    timeout { puts stderr "Live serial autologin did not produce a gamma shell."; exit 12 }
}

send -- "sudo -n /usr/local/bin/gamma-installer --version\r"
expect {
    -re {Gamma Installer 1\.0\.0} {}
    timeout { puts stderr "Gamma Installer binary did not run in Gamma Live."; exit 13 }
}
send -- "sudo -n /usr/local/bin/gamma-installer --detect-runtime\r"
expect {
    -re {Runtime: Linux Live Session} {}
    timeout { puts stderr "Gamma Installer did not detect Gamma Live runtime."; exit 14 }
}

# Exercise the actual TUI entry point before using the same binary for install acceptance.
send -- "sudo -n /usr/local/bin/gamma-installer --wizard\r"
expect {
    -re {gamma-installer>} {}
    timeout { puts stderr "Gamma Installer TUI did not reach its main menu."; exit 15 }
}
send -- "0\r"
expect {
    -re {gamma@[^\r\n]*[$#] ?} {}
    timeout { puts stderr "Gamma Installer TUI did not exit cleanly."; exit 16 }
}

# Prepare only the disposable qcow2 disk attached to this QEMU guest.
send -- "sudo -n parted -s /dev/vda mklabel msdos mkpart primary ext4 1MiB 100% && sudo -n partprobe /dev/vda && sudo -n udevadm settle && for n in \$(seq 1 30); do test -b /dev/vda1 && break; sleep 1; done && sudo -n mkfs.ext4 -F /dev/vda1 && sudo -n mkdir -p $env(TARGET_ROOT) && sudo -n mount /dev/vda1 $env(TARGET_ROOT) && echo GAMMA_TARGET_DISK_READY=1\r"
expect {
    -re {GAMMA_TARGET_DISK_READY=1} {}
    timeout { puts stderr "Could not prepare the disposable target disk."; exit 17 }
}

send -- "sudo -n /usr/local/bin/gamma-installer --plan-bootstrap --distro debian --release bookworm --target $env(TARGET_ROOT)\r"
expect {
    -re {Backend: debootstrap} {}
    timeout { puts stderr "Debian bootstrap plan was not generated from Gamma Live."; exit 18 }
}

send -- "sudo -n /usr/local/bin/gamma-installer --execute-bootstrap --distro debian --release bookworm --target $env(TARGET_ROOT) --confirm-target $env(TARGET_ROOT)\r"
expect {
    -re {Base-system bootstrap completed\.} {}
    timeout { puts stderr "Debian base-system bootstrap from Gamma Live failed or timed out."; exit 19 }
}

# Configure serial GRUB so the installed system can be tested without a GUI display.
send -- "sudo -n mkdir -p $env(TARGET_ROOT)/etc/default && sudo -n tee $env(TARGET_ROOT)/etc/default/grub >/dev/null <<'GRUB'GRUB_DEFAULT=0GRUB_TIMEOUT=1GRUB_TIMEOUT_STYLE=hiddenGRUB_DISTRIBUTOR=\"Gamma Live E2E\"GRUB_CMDLINE_LINUX=\"console=ttyS0,115200n8\"GRUB_TERMINAL=\"serial\"GRUB_SERIAL_COMMAND=\"serial --speed=115200 --unit=0 --word=8 --parity=no --stop=1\"GRUBROOT_UUID=\$(sudo -n blkid -s UUID -o value /dev/vda1) && sudo -n /usr/local/bin/gamma-installer --execute-finalize --distro debian --release bookworm --target $env(TARGET_ROOT) --root-uuid \$ROOT_UUID --root-fs ext4 --firmware bios --boot-disk /dev/vda --hostname gamma-vm --full-name 'Gamma VM Test' --username gamma-vm --keyboard-layout us --timezone UTC --confirm 'FINALIZE $env(TARGET_ROOT) /dev/vda'\r"
expect {
    -re {New password:} { send -- "GammaTest-1!\r"; exp_continue }
    -re {Retype new password:} { send -- "GammaTest-1!\r"; exp_continue }
    -re {Finalization completed\.} {}
    -re {Finalization stopped:} { puts stderr "Gamma finalization failed."; exit 20 }
    timeout { puts stderr "Gamma finalization timed out or password prompt was not handled."; exit 21 }
}

send -- "sudo -n test -s $env(TARGET_ROOT)/etc/fstab && sudo -n grep -q '^gamma-vm:' $env(TARGET_ROOT)/etc/passwd && sudo -n test -s $env(TARGET_ROOT)/boot/grub/grub.cfg && sudo -n find $env(TARGET_ROOT)/boot -maxdepth 1 -type f -name 'vmlinuz*' -print -quit | grep -q . && sudo -n find $env(TARGET_ROOT)/boot -maxdepth 1 -type f \( -name 'initrd*' -o -name 'initramfs*' \) -print -quit | grep -q . && sudo -n umount $env(TARGET_ROOT) && echo GAMMA_LIVE_INSTALLATION_PASSED=1\r"
expect {
    -re {GAMMA_LIVE_INSTALLATION_PASSED=1} {}
    timeout { puts stderr "Installed filesystem verification failed."; exit 22 }
}

puts "GAMMA_LIVE_INSTALLER_FULL_INSTALL_E2E_PASSED=true"
EXPECT

# First boot with the installer ISO removed: boot the disposable target disk only.
kill "$(cat "$LIVE_PID")" 2>/dev/null || true
rm -f "$LIVE_PID"
qemu-system-i386 \
    -machine pc \
    -accel tcg,thread=multi \
    -cpu qemu32 \
    -m 1536 \
    -smp 2 \
    -drive "file=$TARGET_IMAGE,if=virtio,format=qcow2" \
    -boot c \
    -display none \
    -serial "tcp:127.0.0.1:$INSTALLED_PORT,server,nowait" \
    -monitor none \
    -no-reboot \
    -daemonize \
    -pidfile "$INSTALLED_PID"

export INSTALLED_PORT
expect <<'EXPECT'
set timeout 240
log_file -noappend "$env(WORK_DIR)/installed-first-boot.log"
spawn -noecho nc 127.0.0.1 $env(INSTALLED_PORT)
expect {
    -re {gamma-vm login: ?} {}
    timeout { puts stderr "Installed Debian did not reach its serial login prompt."; exit 30 }
}
send -- "gamma-vm\r"
expect {
    -re {Password: ?} {}
    timeout { puts stderr "Installed Debian did not request the configured user password."; exit 31 }
}
send -- "GammaTest-1!\r"
expect {
    -re {gamma-vm@[^\r\n]*[$#] ?} {}
    timeout { puts stderr "Could not log in to the newly installed Debian system."; exit 32 }
}
send -- "test \$(id -un) = gamma-vm && test -s /etc/fstab && uname -r && echo GAMMA_INSTALLED_FIRST_BOOT_PASSED=1\r"
expect {
    -re {GAMMA_INSTALLED_FIRST_BOOT_PASSED=1} {}
    timeout { puts stderr "Installed system post-login checks failed."; exit 33 }
}
puts "GAMMA_INSTALLED_SYSTEM_FIRST_BOOT_PASSED=true"
EXPECT

echo "GAMMA_LEGACY_LIVE_INSTALLER_FULL_E2E_PASSED=true"
echo "Live serial evidence: $WORK_DIR/serial-console.log"
echo "Installed first-boot evidence: $WORK_DIR/installed-first-boot.log"
