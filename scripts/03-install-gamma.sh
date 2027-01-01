#!/usr/bin/env bash
set -euo pipefail

EDITION="${1:-pro}"

echo "[03] Building Gamma Components"

ROOT="$(pwd)"

# ==========================================
# Check Sources
# ==========================================

[ -d src/gamma-cc ] || { echo "ERROR: src/gamma-cc not found."; exit 1; }

[ -f src/gamma-ios-theme/gamma-ios.edc ] || {
    echo "ERROR: gamma-ios.edc not found."
    exit 1
}

# ==========================================
# Build Gamma CC
# ==========================================

echo "[03] Building Gamma CC..."

mkdir -p src/gamma-cc/build

cd src/gamma-cc/build

cmake \
    -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_INSTALL_PREFIX=/usr \
    ..

make -j"$(nproc)"

sudo make install DESTDIR="$ROOT/chroot"

cd "$ROOT"

# ==========================================
# Build Theme
# ==========================================

echo "[03] Building Gamma Theme..."

edje_cc \
    src/gamma-ios-theme/gamma-ios.edc \
    src/gamma-ios-theme/gamma-ios.edj

sudo install -d \
    chroot/usr/share/enlightenment/data/themes/gamma-ios

sudo install -m644 \
    src/gamma-ios-theme/gamma-ios.edj \
    chroot/usr/share/enlightenment/data/themes/gamma-ios/

sudo install -m644 \
    src/gamma-ios-theme/theme.desktop \
    chroot/usr/share/enlightenment/data/themes/gamma-ios/

echo "[03] Gamma Components installed successfully."

# ==========================================
# Build and install the independent Gamma Installer
# ==========================================

echo "[03] Building the independent Gamma Installer..."

GAMMA_INSTALLER_REF="${GAMMA_INSTALLER_REF:-02e0fddc18c786543d77de9de224c161eacbdc0b5de24253618e9426eb6e38ab}"
INSTALLER_SOURCE="$ROOT/build/gamma-installer-src"
INSTALLER_BUILD="$ROOT/build/gamma-installer-build"

rm -rf "$INSTALLER_SOURCE" "$INSTALLER_BUILD"
mkdir -p "$ROOT/build"

git init "$INSTALLER_SOURCE"
git -C "$INSTALLER_SOURCE" remote add origin https://github.com/AjnaBit/gamma-installer.git
git -C "$INSTALLER_SOURCE" fetch --depth=1 origin "$GAMMA_INSTALLER_REF"
git -C "$INSTALLER_SOURCE" checkout --detach FETCH_HEAD

CMAKE_FLAGS=()
if [ "$EDITION" = "legacy" ]; then
    CMAKE_FLAGS+=(
        -DCMAKE_CXX_FLAGS=-m32
        -DCMAKE_EXE_LINKER_FLAGS=-m32
    )
fi

cmake -S "$INSTALLER_SOURCE" -B "$INSTALLER_BUILD" \
    -DCMAKE_BUILD_TYPE=Release "${CMAKE_FLAGS[@]}"
cmake --build "$INSTALLER_BUILD" --target gamma-installer --parallel 2

INSTALLER_BIN="$INSTALLER_BUILD/gamma-installer"
[ -x "$INSTALLER_BIN" ] || { echo "ERROR: Gamma Installer binary missing."; exit 1; }
"$INSTALLER_BIN" --version

sudo install -D -m 0755 "$INSTALLER_BIN" \
    "$ROOT/chroot/usr/local/bin/gamma-installer"
printf '%s\n' "$(git -C "$INSTALLER_SOURCE" rev-parse HEAD)" | \
    sudo tee "$ROOT/chroot/usr/share/gamma-installer-source-commit" >/dev/null

echo "[03] Gamma Installer installed into the Live root."
