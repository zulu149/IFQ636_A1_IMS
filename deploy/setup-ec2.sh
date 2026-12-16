#!/usr/bin/env bash
# One-time setup for an IMS (Assignment 2) web server: Ubuntu 22.04 or 24.04 on EC2.
#
# Installs nginx, Node.js and pm2 where missing, creates the app folders, and
# registers the machine as a GitHub Actions self-hosted runner so the deploy job in
# .github/workflows/ci.yml can deploy to it. The first deploy then installs the
# nginx site, the API and the frontend.
#
# It can run on a reused Assignment 1 server. It does not touch the Assignment 1
# project folder, its pm2 processes or its runner. It only takes nginx's default
# site off port 80, keeping that config so it can be switched back on.
#
# Run it as the ubuntu user (not with sudo):
#   bash setup-ec2.sh <runner-label> <registration-token>
#   bash setup-ec2.sh ims-web-1 AAAA...   (first server)
#   bash setup-ec2.sh ims-web-2 BBBB...   (second server)
#
# The token comes from GitHub: repository Settings > Actions > Runners >
# New self-hosted runner > Linux (the value after --token). It lasts one hour
# and each server needs a fresh one.
set -euo pipefail

usage="Usage: bash setup-ec2.sh <runner-label> <registration-token>"
LABEL="${1:?$usage}"
TOKEN="${2:?$usage}"
REPO_URL="${REPO_URL:-https://github.com/zulu149/IFQ636_A1_IMS}"
RUNNER_DIR="$HOME/actions-runner-ims-a2"

if [ "$(id -u)" -eq 0 ]; then
  echo "Run this as the ubuntu user, not as root or with sudo." >&2
  exit 1
fi

echo "==> Installing nginx and rsync"
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl nginx rsync

echo "==> Checking Node.js"
if command -v node >/dev/null 2>&1; then
  if [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
    echo "Node.js $(node --version) is too old: IMS needs 18 or newer." >&2
    exit 1
  fi
  echo "Using the installed Node.js $(node --version)"
else
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "==> Installing pm2 and starting it at boot"
if ! command -v pm2 >/dev/null 2>&1; then
  # Node from nvm lives in the home folder; a system-wide Node needs sudo.
  if [ -w "$(npm prefix -g)" ]; then npm install -g pm2; else sudo npm install -g pm2; fi
fi
sudo env PATH="$PATH" pm2 startup systemd -u "$USER" --hp "$HOME"

echo "==> Creating app folders"
sudo mkdir -p /var/www/ims-a2
sudo chown "$USER:$USER" /var/www/ims-a2
mkdir -p "$HOME/ims-a2/backend"

echo "==> Taking nginx's default site off port 80"
default_site=/etc/nginx/sites-enabled/default
if [ -L "$default_site" ]; then
  # Only the link goes; the config stays in /etc/nginx/sites-available/default.
  sudo rm "$default_site"
elif [ -e "$default_site" ]; then
  sudo mv "$default_site" /etc/nginx/sites-available/default.before-ims-a2
fi
other_sites=$(ls /etc/nginx/sites-enabled | grep -vx 'ims-a2' || true)
if [ -n "$other_sites" ]; then
  echo "Still enabled in nginx: $other_sites"
  echo "If one of these serves port 80 (such as an Assignment 1 site), move it aside before deploying:"
  echo "  sudo mv /etc/nginx/sites-enabled/<name> ~/<name>.nginx-disabled"
fi

echo "==> Installing the GitHub Actions runner as '$LABEL'"
case "$(uname -m)" in
  x86_64) arch=x64 ;;
  aarch64) arch=arm64 ;;
  *) echo "Unsupported CPU: $(uname -m)" >&2; exit 1 ;;
esac
mkdir -p "$RUNNER_DIR"
cd "$RUNNER_DIR"
if [ ! -f .runner ]; then
  version=$(curl -fsSL https://api.github.com/repos/actions/runner/releases/latest \
    | sed -n 's/.*"tag_name": *"v\([^"]*\)".*/\1/p')
  curl -fsSL -o runner.tar.gz \
    "https://github.com/actions/runner/releases/download/v${version}/actions-runner-linux-${arch}-${version}.tar.gz"
  tar xzf runner.tar.gz
  rm runner.tar.gz
  sudo ./bin/installdependencies.sh
  ./config.sh --unattended --replace \
    --url "$REPO_URL" --token "$TOKEN" \
    --name "$LABEL" --labels "$LABEL"
  sudo ./svc.sh install "$USER"
fi
sudo ./svc.sh start

echo
echo "Done. '$LABEL' should now show as Idle under Settings > Actions > Runners."
echo "Run the CI/CD workflow on main to deploy to this server."
