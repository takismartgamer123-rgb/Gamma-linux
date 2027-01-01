# Gamma Linux

> **No PC deserves to die.**
>
> Lightweight, free and open-source Linux focused on giving older computers another useful life.
>
> **Made in Algeria 🇩🇿**

Gamma Linux is an independent distribution project focused on practical compatibility, low resource use and extending the useful life of older computers. The project combines a Debian-based Legacy system with Gamma-specific desktop configuration, installer integration, applications and ISO build tooling. The Legacy Live build now embeds the independent C++ Gamma Installer 1.0 binary and includes a live-only temporary session account so the installer can be launched directly from the desktop or a TTY.

- **Website:** https://gamma-linux.is-local.org/
- **Documentation:** https://gamma-linux.is-local.org/docs/
- **Gamma AI (experimental):** https://gamma-linux.is-local.org/ai/
- **Source code:** https://github.com/takismartgamer123-rgb/Gamma-linux
- **Downloads:** https://github.com/takismartgamer123-rgb/Gamma-linux/releases
- **Issues:** https://github.com/takismartgamer123-rgb/Gamma-linux/issues

## Current release and project status

The current published release is **Gamma Linux Legacy 2.7.2 — Warden**. Its downloadable ISO is named `Gamma-Legacy-2.7.2.iso`.

Check [GitHub Releases](https://github.com/takismartgamer123-rgb/Gamma-linux/releases) for the actual release assets, notes and any published checksums.

**Legacy is the currently maintained and published edition.** Lite and Pro development/build targets are paused while the project focuses on Legacy compatibility and the 2.8 development cycle. Their presence in older scripts or documentation does **not** mean that current, supported Lite or Pro ISOs are available.

## Gamma Linux Legacy 2.7.2

Legacy is designed for older x86 hardware, including 32-bit systems.

| Item | Current Legacy direction |
|---|---|
| Base system | Debian 12 Bookworm |
| Architecture | i386 (32-bit x86) |
| Desktop | Moksha |
| Live filesystem | Debian Live-style `live/` layout |
| Compression | SquashFS |
| BIOS boot | ISOLINUX |
| UEFI boot | GRUB EFI, including IA32 EFI support |
| ISO generation | xorriso |
| Installer | Calamares with Gamma integration |

The project has used **512 MB RAM** as a low-end target for Legacy testing. This is not a guarantee that every computer with 512 MB will provide a usable experience. Actual results depend on the CPU, graphics, storage, firmware, drivers and workload.

### 2.7.2 highlights

- Moksha desktop integration and Gamma Aurora visual theme.
- Refined Gamma branding and first-run experience.
- Gamma applications and system tools, including GGAPT, Gamma Control Center and Gamma Terminal.
- RayMothFM integration.
- Gamma Adaptive installer module for hardware-aware configuration and Moksha profile migration.
- Calamares workflow and installer refinements.
- Additional firmware and compatibility work.
- DNS and time-synchronization improvements.

See the release notes for the exact contents of the ISO you download. Do not assume that every feature listed in the repository is included in every historical build.

## Project principles

- **Lightweight by design:** avoid unnecessary services and default software.
- **Compatibility first:** prioritize older hardware and test real machines where possible.
- **Open source:** keep project-specific code and build tooling available for review.
- **Respect user choice:** Snap and Flatpak are not installed by default as part of the project's minimal approach.
- **Evidence-based claims:** hardware support and performance claims should be backed by reproducible tests.

## Repository layout

| Path | Purpose |
|---|---|
| `scripts/` | Numbered build and validation scripts |
| `calamares/modules/gamma-adaptive-tuning/` | Gamma Adaptive Calamares module |
| `packages/` | Packaging and upstream integration work |
| `src/` | Gamma-specific source components |
| `ai/` | Website chat interface and curated assistant knowledge |
| `ai-worker/` | Cloudflare Worker gateway for experimental Gamma AI |
| `docs/` | English, French and Arabic documentation |
| `.github/workflows/` | GitHub Actions workflows |

## Download and verify

1. Open [GitHub Releases](https://github.com/takismartgamer123-rgb/Gamma-linux/releases).
2. Download the ISO attached to the intended release.
3. Read that release's notes and known issues.
4. If a SHA-256 checksum is published, verify the downloaded file:

```bash
sha256sum Gamma-Legacy-2.7.2.iso
```

Compare the result with the checksum published for the exact same file. A checksum should not be assumed if none is provided.

## Installation notes

1. Back up important files before changing partitions or installing an operating system.
2. Write the ISO to a USB drive with a suitable image-writing tool. Writing an image normally erases the USB drive's existing contents.
3. Select the USB entry that matches the computer's firmware mode.
4. Boot the live environment and check the display, keyboard, touchpad, storage, network and audio.
5. Start the installer only after confirming that the live session works as expected.
6. Review every partition, formatting and bootloader change before confirming installation.

For Windows dual-boot systems, disable Fast Startup and hibernation from an Administrator terminal before accessing Windows partitions from Linux:

```powershell
powercfg /h off
```

Never format or modify a partition unless you have positively identified it and backed up important data. For detailed guidance, see the [installation documentation](https://gamma-linux.is-local.org/docs/en/).

## Building from source

### Host requirements

The build scripts rely on tools including Bash, debootstrap, xorriso, Syslinux/ISOLINUX, SquashFS utilities, GRUB EFI tools, dosfstools, mtools, loop-device support and standard Debian utilities. Install the package set appropriate for your host distribution. Exact package names and requirements may vary.

The QEMU test script requires `qemu-system-x86_64`. An OVMF firmware package is optional for the UEFI x86_64 boot test.

### Build sequence

Run the numbered scripts from the repository root, in order, and use the same edition argument throughout:

1. `scripts/01-prepare.sh` — prepare the base chroot.
2. `scripts/02-install-packages.sh` — install the selected edition's packages.
3. `scripts/03-install-gamma.sh` — install Gamma-specific components.
4. `scripts/04-configure.sh` — configure the system and installer integration.
5. `scripts/05-build-squashfs.sh` — create the compressed live filesystem.
6. `scripts/06-build-efi.sh` — generate EFI boot files.
7. `scripts/07-build-iso.sh` — validate the ISO tree and create the hybrid ISO.
8. `scripts/08-test.sh` — check ISO structure and attempt QEMU boot tests.

Legacy build commands:

```bash
sudo bash scripts/01-prepare.sh legacy
sudo bash scripts/02-install-packages.sh legacy
sudo bash scripts/03-install-gamma.sh legacy
sudo bash scripts/04-configure.sh legacy
sudo bash scripts/05-build-squashfs.sh legacy
sudo bash scripts/06-build-efi.sh legacy
sudo bash scripts/07-build-iso.sh legacy
bash scripts/08-test.sh legacy
```

The scripts also contain historical `lite` and `pro` branches. Those targets are currently paused and are not the published 2.7.2 release. Do not treat them as supported release builds without checking the current branch and project roadmap.

> **Destructive operation:** `scripts/01-prepare.sh` removes the repository's existing `chroot/`, `iso/` and `output/` directories before preparing a fresh build. Back up anything important in those directories first. Read the script before running it.

The build scripts perform structural checks, but automated checks do not replace testing the live ISO and installer on physical hardware. The current QEMU test script checks BIOS boot and, when OVMF is installed, UEFI x86_64 boot. It does not emulate every real machine or verify all hardware.

## Testing and bug reports

Testing on real older hardware is especially valuable. Include the following when reporting a problem:

- Computer manufacturer and model.
- CPU model and architecture.
- RAM amount and storage type.
- Gamma edition and exact release/build.
- BIOS or UEFI mode.
- Steps to reproduce, expected behavior and actual behavior.
- Relevant logs, screenshots or error messages.

Remove passwords, private keys, serial numbers, personal files and unrelated disk information before sharing logs or screenshots.

Report issues through [GitHub Issues](https://github.com/takismartgamer123-rgb/Gamma-linux/issues). Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting code or documentation changes.

## Gamma AI (experimental)

The repository includes an experimental assistant at the website's `/ai/` route. The static chat interface is hosted with the website; its API gateway is a separate Cloudflare Worker. The gateway uses a server-side Gemini API key and project knowledge files. Conversation history is kept in the browser session and is not persisted as a user account history.

Deployment and secret configuration are documented in [ai-worker/README.md](ai-worker/README.md). Gamma AI is experimental and may be unavailable when its external provider or gateway is unavailable. Never put API keys or other secrets in frontend files or commit them to the repository.

## Contributing

Bug reports, hardware testing, reproducible fixes, translations and documentation improvements are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and review checklist.

## License

See [LICENSE.md](LICENSE.md) for the license applying to the project-specific files in this repository. Third-party software, libraries, themes and upstream components remain under their respective licenses. Check their upstream notices and package metadata before redistribution.

## Acknowledgements

Thank you to everyone who tests Gamma, reports problems and helps improve compatibility with older computers.

**No PC deserves to die.**  
**Made in Algeria 🇩🇿**
