#!/bin/bash
# Pulls the built site from the cpanel-deploy branch and copies it into the web folder.
# Run by a cPanel cron job:  /bin/bash $HOME/repositories/covxess-site/deploy.sh <target-folder>
# Leaves .well-known, cgi-bin and any other files it did not write untouched.
set -euo pipefail
main() {
REPO="$(cd "$(dirname "$0")" && pwd)"
DEST="${1:?usage: deploy.sh /home/USER/public_html}"
LOG="$HOME/covxess-deploy.log"
cd "$REPO"
git fetch -q origin cpanel-deploy
NEW="$(git rev-parse origin/cpanel-deploy)"
STAMP="$DEST/.covxess-deployed"
if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$NEW" ] && [ "${FORCE:-0}" != "1" ]; then exit 0; fi
git reset -q --hard "$NEW"
mkdir -p "$DEST"
# copy everything except git metadata and this script
tar -C "$REPO" --exclude=./.git --exclude=./deploy.sh --exclude=./.cpanel.yml -cf - . | tar -C "$DEST" -xf -
# remove hashed build files from earlier deploys
if [ -d "$DEST/assets" ]; then
  for f in "$DEST"/assets/*; do [ -e "$REPO/assets/$(basename "$f")" ] || rm -f "$f"; done
fi
echo "$NEW" > "$STAMP"
echo "$(date -u '+%F %T') deployed $NEW to $DEST" >> "$LOG"
}
main "$@"; exit
