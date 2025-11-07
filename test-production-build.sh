#!/bin/bash
# Test script to verify production build works locally

echo "🧪 Testing Production Build Locally"
echo "===================================="

# Check if we're in the right directory
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo "❌ Error: Run this script from the project root directory"
    exit 1
fi

echo ""
echo "📦 Step 1: Building frontend..."
cd frontend
npm install
npm run build

if [ ! -d "dist" ]; then
    echo "❌ Frontend build failed - dist folder not created"
    exit 1
fi

echo "✅ Frontend built successfully!"

echo ""
echo "🐍 Step 2: Installing backend dependencies..."
cd ../backend
pip install -r requirements.txt

echo "✅ Backend dependencies installed!"

echo ""
echo "🚀 Step 3: Starting server..."
echo "   The server will serve both the API and the built React app"
echo "   Open http://localhost:8000 in your browser"
echo "   Press Ctrl+C to stop"
echo ""

python main.py
