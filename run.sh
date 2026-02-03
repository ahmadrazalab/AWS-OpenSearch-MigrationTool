#!/bin/bash

# OpenSearch Migration Tool - Build and Run Script

echo "🔧 Building OpenSearch Migration Tool..."

# Activate virtual environment
echo "🐍 Activating virtual environment..."
source venv/bin/activate

# Install Python dependencies
echo "📦 Installing Python dependencies..."
pip install -r requirements.txt

# Install and build React frontend
echo "⚛️ Building React frontend..."
cd frontend
npm install
npm run build
cd ..

echo "✅ Build complete!"
echo ""
echo "🚀 Starting OpenSearch Migration Tool..."
echo "📍 Application will be available at: http://localhost:8000"
echo ""

# Start the FastAPI server with virtual environment
python3 main.py
