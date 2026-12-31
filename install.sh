#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Installing kotn (Graple Engine + SiteCraft v4.2 + Vault + Rules + Skills + OpenCode v2)..."

mkdir -p "$HOME/graple" "$HOME/sitecraft" "$HOME/.graple" "$HOME/.sitecraft/vault" \
  "$HOME/.agents/skills" "$HOME/.config/opencode/plugins" "$HOME/.config/opencode/skills" \
  "$HOME/.opencode/commands"

cp -r "$REPO_DIR/graple/." "$HOME/graple/"
cp -r "$REPO_DIR/sitecraft/." "$HOME/sitecraft/"
cp -r "$REPO_DIR/data/graple/." "$HOME/.graple/"
cp -r "$REPO_DIR/data/sitecraft-vault/." "$HOME/.sitecraft/vault/"
cp -r "$REPO_DIR/skills/." "$HOME/.agents/skills/"
cp -r "$REPO_DIR/opencode/plugins/." "$HOME/.config/opencode/plugins/"
cp -r "$REPO_DIR/opencode/commands/." "$HOME/.opencode/commands/"

ln -sfn "$HOME/.agents/skills/graple" "$HOME/.config/opencode/skills/graple"
ln -sfn "$HOME/.agents/skills/sitecraft" "$HOME/.config/opencode/skills/sitecraft"
ln -sfn "$HOME/.agents/skills/sitecraft-vault" "$HOME/.config/opencode/skills/sitecraft-vault"

echo "Installing SiteCraft dependencies..."
(cd "$HOME/sitecraft" && npm install --no-audit --no-fund && npx playwright install chromium)
ln -sfn "$HOME/sitecraft/node_modules" "$HOME/graple/node_modules"

echo "Building SiteCraft & Graple..."
(cd "$HOME/sitecraft" && npm run build)
(cd "$HOME/graple" && npm run build && npm test)

echo "Done! Add the following to ~/.config/opencode/opencode.jsonc:"
cat <<EOF
{
  "\$schema": "https://opencode.ai/config.json",
  "mcp": {
    "sitecraft": { "type": "local", "command": ["node", "$HOME/sitecraft/dist/mcp.js"] },
    "graple": { "type": "local", "command": ["node", "$HOME/graple/dist/mcp.js"] }
  }
}
EOF
