#!/usr/bin/env bash
set -euo pipefail

ISO="${1:-output/gamma-legacy.iso}"
WORK_DIR="${RUNNER_TEMP:-$PWD}/gamma-legacy-live-installer-test"
PID_FILE="$WORK_DIR/qemu.pid"
PORT="${GAMMA_SERIAL_PORT:-4444}"

for tool in qemu-system-i386 expect nc; do
    command -v "$tool" >/dev/null 2>&1 || {
        echo "Required test tool missing: $tool" >&2
        exit 2
    }
done
test -s "$ISO"
mkdir -p "$WORK_DIR"

cleanup() {
    if [ -s "$PID_FILE" ]; then
        kill "$(cat "$PID_FILE")" 2>/dev/null || true
    fi
}
trap cleanup EXIT

qemu-system-i386 \
    -machine pc \
    -accel tcg,thread=multi \
    -cpu qemu32 \
    -m 1536 \
    -smp 2 \
    -cdrom "$ISO" \
    -boot d \
    -display none \
    -serial "tcp:127.0.0.1:$PORT,server,nowait" \
    -monitor none \
    -no-reboot \
    -daemonize \
    -pidfile "$PID_FILE"

export WORK_DIR PORT
expect <<'EXPECT'
set timeout 420
log_file -noappend "$env(WORK_DIR)/serial-console.log"
spawn -noecho nc 127.0.0.1 $env(PORT)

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
    timeout { puts stderr "Gamma Installer did not detect the Gamma Live runtime."; exit 14 }
}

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

send -- "for n in \$(seq 1 90); do pgrep -u gamma -f '[e]nlightenment' >/dev/null && break; sleep 2; done; pgrep -u gamma -f '[e]nlightenment' >/dev/null && echo GAMMA_DESKTOP_READY=1 || exit 1\r"
expect {
    -re {GAMMA_DESKTOP_READY=1} {}
    timeout { puts stderr "LightDM did not start an Enlightenment session for gamma."; exit 17 }
}

send -- "echo GAMMA_LIVE_INSTALLER_TUI_PASSED=1\r"
expect {
    -re {GAMMA_LIVE_INSTALLER_TUI_PASSED=1} {}
    timeout { puts stderr "Final Gamma Live installer acceptance marker missing."; exit 18 }
}

puts "GAMMA_LIVE_INSTALLER_E2E_PASSED=true"
EXPECT

echo "GAMMA_LEGACY_LIVE_INSTALLER_TEST_PASSED=true"
echo "Serial evidence: $WORK_DIR/serial-console.log"
