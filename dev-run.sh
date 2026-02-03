#!/bin/bash

# Quick development run - assumes dependencies are already installed

echo "🚀 Starting OpenSearch Migration Tool (Development Mode)..."

# Activate virtual environment
source venv/bin/activate

# Build frontend quickly
cd frontend && npm run build && cd ..

# Start the server
echo "📍 Application available at: http://localhost:8000"
python3 main.py
