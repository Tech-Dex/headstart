#!/usr/bin/env bash
[ -n "$CLAUDE_ENV_FILE" ] && [ -s "$NVM_DIR/nvm.sh" ] || exit 0
. "$NVM_DIR/nvm.sh" --no-use
node=$(nvm which "$(cat "$CLAUDE_PROJECT_DIR/.node-version")" 2>/dev/null) || exit 0
echo "export PATH=\"$(dirname "$node"):\$PATH\"" >> "$CLAUDE_ENV_FILE"
