#!/usr/bin/env bash
# Test each adapter with a separate virtual display, bus, HOME and plugin folder.
# Inputs: standalone build.sh output, desktop ZIP, new capture directory.
set -euo pipefail
native=$(realpath "$1")
desktop=$(realpath "$2")
result=$(realpath -m "$3")
mkdir "$result"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
plugins=${RIME_PLUGIN_DIR:-/usr/lib/$(gcc -dumpmachine)/rime-plugins}
data=${RIME_DATA_DIR:-/usr/share/rime-data}

for schema in bizic bizic_native; do
    export HOME="$work/$schema"
    export XDG_RUNTIME_DIR="$HOME/run" XDG_CONFIG_HOME="$HOME/config"
    export XDG_DATA_HOME="$HOME/data" XDG_CACHE_HOME="$HOME/cache"
    export GDK_BACKEND=x11 GTK_IM_MODULE=fcitx GSETTINGS_BACKEND=keyfile NO_AT_BRIDGE=1
    user="$XDG_DATA_HOME/fcitx5/rime"
    mkdir -p "$user" "$HOME/lib/rime-plugins" "$XDG_CONFIG_HOME/fcitx5/conf"
    mkdir -m 700 "$XDG_RUNTIME_DIR"
    # Debian's dynamic loader scans rime-plugins next to librime.so.1.
    cp -L "$plugins/../librime.so.1" "$HOME/lib/"
    cp "$data"/*.yaml "$user/"
    if [[ "$schema" == bizic ]]; then
        cp "$plugins/librime-lua.so" "$HOME/lib/rime-plugins/"
        unzip -q "$desktop" -d "$user"
    else
        cp "$native/librime-bizic.so" "$HOME/lib/rime-plugins/"
        cp -R "$native/user/." "$user/"
    fi
    # Activate just the tested scheme in this throwaway configuration.
    printf 'patch:\n  schema_list: [{schema: %s}]\n' "$schema" > "$user/default.custom.yaml"
    cat > "$XDG_CONFIG_HOME/fcitx5/profile" <<'PROFILE'
[Groups/0]
Name=Testing
Default Layout=us
DefaultIM=rime

[Groups/0/Items/0]
Name=keyboard-us

[Groups/0/Items/1]
Name=rime

[GroupOrder]
0=Testing
PROFILE
    printf 'Vertical Candidate List=True\nFont=Noto Sans CJK SC 14\n' > "$XDG_CONFIG_HOME/fcitx5/conf/classicui.conf"
    (cd "$HOME" && rime_deployer --build "$user" "$data" "$user/build")
    xvfb-run -a -s '-screen 0 680x320x24 -nolisten tcp' \
        dbus-run-session -- bash -s -- "$schema" "$result" <<'TEST'
set -euo pipefail
cd "$HOME"
gsettings set org.xfce.mousepad.preferences.window always-show-tabs true
touch "$1.txt"
LD_LIBRARY_PATH="$HOME/lib:${LD_LIBRARY_PATH:-}" fcitx5 -D -u classicui >fcitx.log 2>&1 &
fcitx_pid=$!
mousepad --disable-server "$1.txt" >mousepad.log 2>&1 &
mp_pid=$!
trap 'kill "$mp_pid" "$fcitx_pid" || true; wait || true' EXIT
win=$(timeout 20 xdotool search --sync --onlyvisible --class Mousepad | head -1)
xdotool windowmove "$win" 0 0 windowfocus "$win" windowsize "$win" 680 320
# The first native dictionary load can outlast a D-Bus call on a busy host.
deadline=$((SECONDS + 120))
until [[ $(fcitx5-remote -n 2>/dev/null) == rime ]]; do
    if (( SECONDS >= deadline )); then
        tail -n 20 fcitx.log >&2
        exit 1
    fi
    fcitx5-remote -s rime 2>/dev/null || true
    sleep 1
done
sleep 1
xdotool key --delay 120 ctrl+plus ctrl+plus ctrl+plus
sleep .5
xdotool type --delay 150 chidongxi
sleep .5
xdotool key --delay 250 space Return
sleep .5
xdotool type --delay 150 mairou
sleep 1
import -window root "$2/$1-candidates.png"
xdotool key --delay 250 2 Return
sleep .5
xdotool type --delay 150 gaf-bo-la
sleep .5
xdotool key space
sleep 1
import -window root "$2/$1-commit.png"
xdotool key --delay 150 ctrl+a ctrl+c
sleep .5
actual=$(timeout 5 xclip -selection clipboard -o)
printf '%s\n%s\n' "$1" "$actual"
test "$actual" = $'yě gá\nsǐ lǔ\ngá-bola'
TEST
done
