#!/usr/bin/env bash
# Builds TinyASR from a pinned commit and fetches its pinned models into apple/vendor/ (not in git).
# EAS runs it before installing (package.json, eas-build-pre-install). macOS only: needs xcodebuild.
set -euo pipefail

SOURCE=https://github.com/dkaraush/tinyasr.git
COMMIT=c2e03f26442ab2e4b9e14c3919a85eede2f86d84
MODELS=https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models
RUST=1.100.1
RUSTUP=1.28.2
RUSTUP_SHA256=20ef5516c31b1ac2290084199ba77dbbcaa1406c45c1d978ca68558ef5964ef5

[ "${EAS_BUILD_PLATFORM:-ios}" = ios ] || exit 0
cd "$(dirname "$0")/apple"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
rm -rf vendor
mkdir -p vendor/include vendor/models

export PATH="$HOME/.cargo/bin:$PATH"
if ! command -v rustup >/dev/null; then
  curl -fsSL -o "$work/rustup-init" \
    "https://static.rust-lang.org/rustup/archive/$RUSTUP/aarch64-apple-darwin/rustup-init"
  echo "$RUSTUP_SHA256  $work/rustup-init" | shasum -a 256 -c -
  chmod +x "$work/rustup-init"
  "$work/rustup-init" -y --profile minimal --default-toolchain none --no-modify-path
fi
rustup toolchain install "$RUST" --profile minimal \
  --target aarch64-apple-ios --target aarch64-apple-ios-sim

git init -q "$work/src"
git -C "$work/src" fetch -q --depth 1 "$SOURCE" "$COMMIT"
git -C "$work/src" checkout -q --detach FETCH_HEAD
[ "$(git -C "$work/src" rev-parse HEAD)" = "$COMMIT" ]

libs=()
for target in aarch64-apple-ios aarch64-apple-ios-sim; do
  (cd "$work/src" && IPHONEOS_DEPLOYMENT_TARGET=16.4 \
    cargo "+$RUST" build --release --features c-api --target "$target")
  libs+=(-library "$work/src/target/$target/release/libtinyasr.a")
done
xcodebuild -create-xcframework "${libs[@]}" -output vendor/TinyAsr.xcframework
cp "$work/src/include/tinyasr.h" vendor/include/
cp "$work/src/LICENSE" vendor/models/TinyASR-LICENSE.txt

# English is in en-ru-uk, German in fr-de.
while read -r sum file; do
  curl -fsSL -o "$work/$file" "$MODELS/$file"
  echo "$sum  $work/$file" | shasum -a 256 -c -
  gunzip -c "$work/$file" >"vendor/models/${file%.gz}"
done <<'SUMS'
5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53 en-ru-uk.tzf.gz
bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226 fr-de.tzf.gz
4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13 silero_vad.onnx.gz
SUMS
