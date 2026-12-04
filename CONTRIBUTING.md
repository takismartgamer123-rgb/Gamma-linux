# Contributing to Gamma Linux

Thank you for your interest in contributing to Gamma Linux.

Gamma is a free and open-source distribution project focused on keeping older computers useful. Contributions should be practical, reproducible and consistent with the project's priorities: compatibility, low resource use, maintainability and honest technical documentation.

- **Repository:** https://github.com/takismartgamer123-rgb/Gamma-linux
- **Issues:** https://github.com/takismartgamer123-rgb/Gamma-linux/issues
- **Releases:** https://github.com/takismartgamer123-rgb/Gamma-linux/releases
- **Documentation:** https://gamma-linux.is-local.org/docs/

## Current project focus

The currently published release is **Gamma Linux Legacy 2.7.2 — Warden**. Legacy compatibility and testing are the active focus during the 2.8 development cycle. Lite and Pro work is paused; do not assume those historical build targets represent currently supported downloadable editions.

Contributions that improve Legacy compatibility, installation reliability, hardware detection, documentation, translations or build reproducibility are especially useful.

## Ways to contribute

You can help by:

- Testing the live ISO on physical computers and virtual machines.
- Reporting reproducible bugs with accurate hardware details.
- Improving build scripts, Calamares integration or hardware compatibility.
- Fixing documentation, translations and broken links.
- Reviewing code and proposing focused improvements.
- Improving Gamma applications or project-specific components.

## Before opening an issue

Search existing issues to avoid duplicates. Use a clear title and describe one problem per report whenever possible.

### Bug report checklist

Include the relevant details:

- Computer manufacturer and model.
- CPU model and architecture (i386/32-bit or amd64/64-bit).
- RAM amount and storage type.
- Gamma edition and exact version/build or ISO filename.
- Firmware mode (Legacy BIOS or UEFI).
- Steps to reproduce the problem.
- Expected behavior and actual behavior.
- Relevant logs, screenshots or error messages.
- Whether the issue also occurs in the live session or only after installation.

Do not publish passwords, private keys, access tokens, serial numbers, personal files or unrelated disk contents. Redact identifying information from logs and screenshots.

## Feature proposals

For a feature request, explain:

1. The problem or user need.
2. The current behavior and why it is insufficient.
3. The proposed change.
4. Expected impact on compatibility, memory, storage, boot time and maintenance.
5. How the change could be tested.

Discuss large architectural changes in an issue before beginning substantial implementation.

## Development workflow

1. Fork the repository.
2. Create a focused branch from `main`.
3. Make one logical change at a time.
4. Keep the patch limited to the component being changed.
5. Test the change and record the environment and results.
6. Update relevant documentation and translations.
7. Push the branch to your fork.
8. Open a Pull Request against `main`.

Suggested branch names:

- `feature/<short-description>`
- `fix/<short-description>`
- `docs/<short-description>`
- `test/<short-description>`

Suggested commit format:

```text
type(scope): short description
```

Examples:

- `fix(installer): handle missing user configuration`
- `docs(build): clarify Legacy ISO workflow`
- `feat(desktop): improve Moksha defaults`
- `test(boot): validate IA32 EFI files`

Keep commit subjects concise. Explain non-obvious decisions and compatibility trade-offs in the commit body.

## Build and test safety

The numbered scripts in `scripts/` define the ISO build workflow. Read the current scripts before running them; their behavior can change between branches.

**Important:** `scripts/01-prepare.sh` removes the existing repository `chroot/`, `iso/` and `output/` directories before preparing a new build. Back up anything important first. Do not run it in a working tree containing data you need to keep.

For ISO or boot changes:

- Build the affected target from a clean, backed-up workspace.
- Run `scripts/08-test.sh` when its dependencies are available.
- Check the ISO structure and BIOS boot record.
- Check UEFI x86_64 boot with OVMF when available.
- For Legacy changes, verify that the IA32 EFI loader is present in the ISO.
- Test the live environment and installer separately.
- Test physical hardware where possible and record any skipped tests.

A QEMU boot check is not proof that installation, networking, graphics, audio, suspend, Wi-Fi or every physical device works. Do not claim broad hardware support from a single successful VM boot.

Never test destructive partitioning or disk operations on your primary computer. Use a disposable VM disk or dedicated test hardware.

## Code and documentation guidelines

- Follow the conventions already used in the affected component.
- Keep shell scripts compatible with the Bash and utilities expected by the build environment.
- Validate arguments and required files before destructive or privileged operations.
- Prefer clear error messages and safe failure behavior.
- Avoid unnecessary packages, background services and resource-heavy dependencies.
- Keep architecture-specific behavior explicit.
- Do not hard-code secrets, API keys, tokens or private credentials.
- Do not include generated ISOs, build chroots, caches or unrelated binary artifacts in a Pull Request.
- Update the README, docs and release notes when user-visible behavior changes.
- Keep English, French and Arabic documentation aligned when changing shared instructions.
- Support and performance claims must be based on reproducible evidence.

The repository contains Bash, Python, C, CMake, HTML, CSS and JavaScript components. Keep changes focused and include appropriate tests for the language and component involved.

## Pull Request checklist

Before requesting review, confirm:

- [ ] The change has a clear purpose and limited scope.
- [ ] The relevant code or scripts have been tested.
- [ ] Test environment, results and skipped checks are described.
- [ ] Documentation and affected translations are updated.
- [ ] No credentials, personal data or unrelated generated files are included.
- [ ] Destructive build steps were reviewed and handled safely.
- [ ] Compatibility and resource-use effects are explained.

## Security reports

Do not publish exploitable vulnerability details in a public issue. Contact the project maintainer privately at:

**founder@mail.gamma-linux.is-local.org**

Include enough technical information to reproduce the issue, but do not send passwords, unrelated personal data or live credentials.

## Communication

- **Project contact:** founder@mail.gamma-linux.is-local.org
- **Telegram:** https://t.me/GammaLinuxDZ

## Licensing

Review [LICENSE.md](LICENSE.md) and the relevant upstream license notices before contributing. Project-specific files and third-party components may have different licensing terms.

By submitting a contribution, you confirm that you have the right to submit the work under terms compatible with the applicable project license. If ownership or licensing is unclear, clarify it before submitting.

## Thank you

Every careful test, clear bug report, translation and focused improvement helps make Gamma Linux more reliable.

**No PC deserves to die.**  
**Made in Algeria 🇩🇿**
