#!/bin/bash
# Build script for Render deployment

# Install backend dependencies
cd backend
pip install -r requirements.txt
cd ..

# Install frontend dependencies and build
cd frontend
npm install
npm run build
cd ..

echo "Build completed successfully!"
