#!/bin/bash
# Deploy to Hostinger VPS with Coolify

set -e

# Configuration
VPS_HOST="${1:-}"
VPS_USER="${2:-root}"
VPS_PATH="/opt/aionui"
REPO_URL="${3:-https://github.com/executiveusa/AionUi-cowork.git}"

if [ -z "$VPS_HOST" ]; then
  echo "Usage: ./deploy.sh <vps-host> [vps-user] [repo-url]"
  echo "Example: ./deploy.sh your-vps-ip.com root https://github.com/user/repo.git"
  exit 1
fi

echo "========================================="
echo "Deploying AionUi to $VPS_HOST"
echo "========================================="

# Deploy steps
echo ""
echo "Step 1: Connecting to VPS..."
ssh -o ConnectTimeout=5 $VPS_USER@$VPS_HOST "echo '✓ Connected'" || {
  echo "❌ Failed to connect to $VPS_HOST"
  exit 1
}

echo ""
echo "Step 2: Cloning repository..."
ssh $VPS_USER@$VPS_HOST "
  mkdir -p $VPS_PATH
  cd $VPS_PATH
  git clone $REPO_URL . || git -C . pull origin main
"

echo ""
echo "Step 3: Setting up backend..."
ssh $VPS_USER@$VPS_HOST "
  cd $VPS_PATH/backend
  chmod +x setup.sh
  ./setup.sh
"

echo ""
echo "Step 4: Starting services..."
ssh $VPS_USER@$VPS_HOST "
  cd $VPS_PATH/backend
  docker-compose up -d
"

echo ""
echo "Step 5: Verifying deployment..."
sleep 5
ssh $VPS_USER@$VPS_HOST "docker-compose -f $VPS_PATH/backend/docker-compose.yml ps"

echo ""
echo "========================================="
echo "Deployment complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. SSH to VPS: ssh $VPS_USER@$VPS_HOST"
echo "2. Check logs: cd $VPS_PATH/backend && docker-compose logs -f"
echo "3. Test API: curl http://$VPS_HOST:3000/health"
echo "4. Configure Electron app with:"
echo "   REACT_APP_API_URL=http://$VPS_HOST:3000"
echo "   REACT_APP_WS_URL=ws://$VPS_HOST:3000/ws"
echo ""
