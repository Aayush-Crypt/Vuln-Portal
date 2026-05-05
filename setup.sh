#!/bin/bash
set -e

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║   ⚠️  VulnPortal — Security Testing Setup           ║"
echo "║   FOR OFFENSIVE SECURITY TOOLING VALIDATION ONLY    ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install from https://nodejs.org (v16+)"
  exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
  echo "❌ Node.js v16+ required. Found: $(node -v)"
  exit 1
fi

echo "✅ Node.js $(node -v) found"

# Install deps
echo ""
echo "📦 Installing dependencies..."
npm install

# Seed DB
echo ""
echo "🌱 Seeding database..."
node seed.js

# Start
echo ""
echo "🚀 Starting VulnPortal on http://127.0.0.1:7000"
echo ""
node app.js
