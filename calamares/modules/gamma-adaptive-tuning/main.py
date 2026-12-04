#!/usr/bin/env python3
"""Gamma Adaptive: hardware tuning and Moksha profile migration."""

import glob
import os
import re
import shutil
import tempfile

import libcalamares


MODULE = "[Gamma Adaptive]"


def log(message):
    libcalamares.utils.debug(MODULE + " " + str(message))


def read_file(path):
    try:
        with open(path, "r", encoding="utf-8") as stream:
            return stream.read()
    except (OSError, UnicodeError):
        return ""


def target_path(root, path):
    return os.path.join(root, path.lstrip("/"))


def write_file(root, path, content):
    destination = target_path(root, path)
    directory = os.path.dirname(destination)
    temporary = None

    try:
        os.makedirs(directory, exist_ok=True)
        descriptor, temporary = tempfile.mkstemp(dir=directory)
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            stream.write(content)
        os.replace(temporary, destination)
        log("Updated " + path)
        return True
    except OSError as error:
        log("Cannot write " + path + ": " + str(error))
        if temporary and os.path.exists(temporary):
            os.unlink(temporary)
        return False


def target_has_package(root, package):
    status = read_file(target_path(root, "/var/lib/dpkg/status"))
    for record in re.split(r"\n\s*\n", status):
        name = re.search(r"^Package:\s*(.+)$", record, re.M)
        state = re.search(r"^Status:\s*(.+)$", record, re.M)
        if (name and state and name.group(1).strip() == package
                and state.group(1).strip().endswith(" installed")):
            return True
    return False


def target_service_exists(root, service):
    locations = (
        "/lib/systemd/system",
        "/usr/lib/systemd/system",
        "/etc/systemd/system",
    )
    return any(
        os.path.exists(target_path(root, location + "/" + service))
        for location in locations
    )


def target_systemctl(action, service):
    command = ["systemctl", action, service]
    try:
        old_runner = getattr(libcalamares.utils, "target_env_call", None)
        if old_runner:
            old_runner(command)
        else:
            libcalamares.utils.target_env_process_output(command)
        log("systemctl " + action + " " + service + " completed.")
        return True
    except Exception as error:
        log("systemctl failed for " + service + ": " + str(error))
        return False


def detect_ram():
    meminfo = read_file("/proc/meminfo")
    match = re.search(r"^MemTotal:\s+(\d+)", meminfo, re.M)
    return int(match.group(1)) // 1024 if match else 0


def detect_cpu():
    return os.cpu_count() or 1


def detect_battery():
    return any(os.path.isdir(path) for path in glob.glob(
        "/sys/class/power_supply/BAT*"
    ))


def detect_storage():
    rotational = []
    for device in glob.glob("/sys/block/*"):
        name = os.path.basename(device)
        if name.startswith(("loop", "ram", "zram", "dm-")):
            continue
        value = read_file(os.path.join(
            device, "queue/rotational"
        )).strip()
        if value in ("0", "1"):
            rotational.append(value == "1")
    if not rotational:
        return "unknown"
    if all(rotational):
        return "hdd"
    if not any(rotational):
        return "ssd"
    return "mixed"


def detect_profile(ram_mb):
    if ram_mb <= 512:
        return "ultra_low"
    if ram_mb <= 1024:
        return "low"
    if ram_mb <= 2048:
        return "balanced"
    return "standard"


def configure_zram(root, ram_mb):
    if not (target_has_package(root, "zram-tools")
            or target_service_exists(root, "zramswap.service")):
        log("ZRAM not installed; skipping.")
        return

    if ram_mb <= 512:
        percentage = 300
    elif ram_mb <= 1024:
        percentage = 150
    elif ram_mb <= 2048:
        percentage = 100
    elif ram_mb <= 4096:
        percentage = 75
    else:
        percentage = 50

    config = (
        "ALGO=lz4\n"
        "PERCENT=" + str(percentage) + "\n"
        "PRIORITY=100\n"
    )
    if write_file(root, "/etc/default/zramswap", config):
        target_systemctl("enable", "zramswap.service")


def configure_tlp(root, has_battery):
    if not has_battery:
        log("No battery detected; skipping TLP.")
        return
    if (target_has_package(root, "power-profiles-daemon")
            or target_service_exists(root, "power-profiles-daemon.service")):
        log("Power Profiles Daemon detected; skipping TLP.")
        return
    if (target_has_package(root, "tlp")
            or target_service_exists(root, "tlp.service")):
        target_systemctl("enable", "tlp.service")


def configure_preload(root, ram_mb):
    if not (target_has_package(root, "preload")
            or target_service_exists(root, "preload.service")):
        return
    action = "disable" if ram_mb <= 1024 else "enable"
    target_systemctl(action, "preload.service")


def configure_earlyoom(root, ram_mb):
    if not (target_has_package(root, "earlyoom")
            or target_service_exists(root, "earlyoom.service")):
        log("EarlyOOM not installed; skipping.")
        return
    if ram_mb <= 1024:
        write_file(
            root,
            "/etc/default/earlyoom",
            'EARLYOOM_ARGS="-m 5 -s 5"\n',
        )
    target_systemctl("enable", "earlyoom.service")


def migrate_moksha_config():
    source = "/home/gamma/.e"
    try:
        username = libcalamares.globalstorage.value("username")
        root = libcalamares.globalstorage.value("rootMountPoint")

        if not username or not root:
            log("Moksha migration skipped: missing username or root.")
            return
        if not re.fullmatch(r"[a-z_][a-z0-9_-]*[$]?", username):
            log("Moksha migration skipped: invalid username.")
            return
        if not os.path.isdir(source):
            log("Live Moksha configuration not found: " + source)
            return

        home = os.path.join(root, "home", username)
        destination = os.path.join(home, ".e")
        if not os.path.isdir(home):
            log("Target home directory does not exist: " + home)
            return

        passwd_file = os.path.join(root, "etc", "passwd")
        uid = gid = None
        with open(passwd_file, "r", encoding="utf-8") as stream:
            for line in stream:
                fields = line.rstrip("\n").split(":")
                if len(fields) >= 7 and fields[0] == username:
                    uid, gid = int(fields[2]), int(fields[3])
                    break
        if uid is None or gid is None:
            log("Target user not found in installed passwd file.")
            return

        shutil.copytree(
            source,
            destination,
            symlinks=True,
            dirs_exist_ok=True,
        )

        for current_root, directories, files in os.walk(
                destination, followlinks=False):
            os.chown(current_root, uid, gid)
            for item in directories + files:
                os.chown(
                    os.path.join(current_root, item),
                    uid,
                    gid,
                    follow_symlinks=False,
                )
        log("Moksha configuration migrated to " + username)
    except Exception as error:
        log("Moksha migration failed: " + str(error))


def pretty_name():
    return "Gamma Adaptive"


def run():
    root = libcalamares.globalstorage.value("rootMountPoint")
    if not root or not os.path.isdir(root):
        log("Invalid target root; aborting.")
        return (
            "Invalid target root",
            "Calamares did not provide a valid rootMountPoint.",
        )

    ram_mb = detect_ram()
    has_battery = detect_battery()
    log("Gamma Adaptive 0.2 Nuclear Edition")
    log("RAM: " + str(ram_mb) + " MB")
    log("CPU threads: " + str(detect_cpu()))
    log("Battery: " + str(has_battery))
    log("Storage: " + detect_storage())
    log("Profile: " + detect_profile(ram_mb))

    configure_zram(root, ram_mb)
    configure_tlp(root, has_battery)
    configure_preload(root, ram_mb)
    configure_earlyoom(root, ram_mb)
    migrate_moksha_config()
    log("Gamma Adaptive completed.")
    return None
