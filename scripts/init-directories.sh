#!/bin/bash
# Initialize missing project directories
# Run this once after cloning the repository

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "Initializing project directories..."

# Create data directories
mkdir -p "$PROJECT_ROOT/data/training/plans"
mkdir -p "$PROJECT_ROOT/data/nutrition"
mkdir -p "$PROJECT_ROOT/data/screenshots"

# Add .gitkeep to preserve empty directories in git
touch "$PROJECT_ROOT/data/training/plans/.gitkeep"
touch "$PROJECT_ROOT/data/nutrition/.gitkeep"

echo "✓ Created data/training/plans/"
echo "✓ Created data/nutrition/"
echo "✓ Created data/screenshots/ (gitignored)"

# Check if node_modules exists
if [ ! -d "$PROJECT_ROOT/node_modules" ]; then
    echo ""
    echo "⚠ Dependencies not installed yet"
    echo "  Run: npm install"
fi

# Check if Playwright browsers are installed
if [ ! -d "$HOME/.cache/ms-playwright" ]; then
    echo ""
    echo "⚠ Playwright browsers not installed yet"
    echo "  Run: npx playwright install chromium"
fi

# Check if credentials are configured
if [ ! -f "$PROJECT_ROOT/config/trainingpeaks.json" ]; then
    echo ""
    echo "⚠ TrainingPeaks credentials not configured"
    echo "  Run: cp config/trainingpeaks.json.template config/trainingpeaks.json"
    echo "  Then edit config/trainingpeaks.json with your credentials"
fi

echo ""
echo "✓ Directory initialization complete!"
