# Gamma Linux project knowledge

## Project identity
Gamma Linux is an independent lightweight Linux distribution project. Its public identity uses the slogan “No PC deserves to die” and “Made in Algeria”. The public repository is the source of truth for current release information, package names, build scripts, supported architectures and implementation details.

Repository: https://github.com/takismartgamer123-rgb/Gamma-linux
Website: https://gamma-linux.is-local.org/

## Project-specific accuracy rules
- Treat the current repository README, release notes, package metadata and build scripts as authoritative.
- Release information can change. Check the latest published release before claiming a version is current.
- Do not invent package names, default applications, hardware requirements or supported architectures.
- A package being available in Debian does not prove Gamma Linux installs or configures it by default.
- Distinguish a planned feature from a merged implementation and from a feature shipped in an ISO.
- For a bug report, ask for Gamma Linux version, architecture, exact error and relevant logs.
- Prefer a reproducible diagnosis over guessing.

## Desktop environment
Gamma Linux has used Enlightenment/Moksha components in its lightweight desktop work. Moksha is related to Enlightenment and has its own configuration, modules, profiles and first-run behavior. Exact behavior varies by version and packaging. Verify source code and installed files before describing a setting as fact.

Potential diagnostics, depending on installed version:
```bash
moksha -version
e_info
enlightenment_remote -module-list
dpkg -l | grep -Ei 'moksha|enlightenment'
```
Not every command exists on every build. Do not assume a module is installed or enabled because the desktop supports it.

## Debian package development
Inspect debian/control for metadata and dependencies, debian/rules for build instructions, and debian/install for installed paths. Package inspection:
```bash
dpkg-deb -I PACKAGE.deb
dpkg-deb -c PACKAGE.deb
lintian PACKAGE.deb
```
Architecture matters. Architecture: all is for architecture-independent content; native binaries need correct architecture builds. Do not label a package i386-compatible without building or inspecting its binaries and dependencies.

## Build and testing discipline
- Read project build instructions before proposing a build command.
- Prefer clean, reproducible builds and record target architecture.
- Test installation and removal in a disposable VM or test machine before recommending deployment to a main system.
- Keep logs and exact package versions when reporting a build failure.
- Do not claim an ISO or package was tested unless project evidence says so.

## Official project references
- Repository: https://github.com/takismartgamer123-rgb/Gamma-linux
- Releases: https://github.com/takismartgamer123-rgb/Gamma-linux/releases
- Issues: https://github.com/takismartgamer123-rgb/Gamma-linux/issues
