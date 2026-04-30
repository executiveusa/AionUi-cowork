#!/bin/bash
# Quick setup script for backend deployment

set -e

echo "========================================="
echo "AionUi Backend - Quick Setup"
echo "========================================="

# Check prerequisites
echo ""
echo "Checking prerequisites..."
command -v docker >/dev/null 2>&1 || { echo "Docker not found"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "Docker Compose not found"; exit 1; }
echo "✓ Docker and Docker Compose installed"

# Create necessary directories
echo ""
echo "Creating directories..."
mkdir -p backend/data
mkdir -p backend/logs

# Copy environment template
if [ ! -f backend/.env ]; then
  echo "Creating .env file from template..."
  cp backend/.env.example backend/.env
  echo "⚠️  Please update backend/.env with your API keys and secrets!"
else
  echo "✓ .env file exists"
fi

# Check JWT secret
if grep -q "change-me-in-production" backend/.env; then
  echo ""
  echo "⚠️  WARNING: Using default JWT secret!"
  echo "Generate a secure secret with:"
  echo "  node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
  echo ""
fi

# Build Docker image
echo ""
echo "Building Docker image..."
cd backend
docker-compose build

echo ""
echo "========================================="
echo "Setup complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Update backend/.env with your LLM API keys"
echo "2. Run: docker-compose up -d"
echo "3. Check: docker-compose logs -f aionui-backend"
echo "4. Test: curl http://localhost:3000/health"
echo ""
echo "For full deployment guide, see DEPLOYMENT.md"
echo ""
