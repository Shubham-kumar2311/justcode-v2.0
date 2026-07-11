#!/bin/bash

# Exit on error
set -e

echo "Building and Starting JustCode V2..."

# 1. Backend Build & Start
echo "Setting up Backend..."
cd backend
npm install
npm run build
pm2 start dist/server.js --name justcode-api || pm2 restart justcode-api
cd ..

# 2. Frontend Build
echo "Setting up Frontend..."
cd frontend
npm install
npm run build
cd ..

# 3. Save PM2 state to restart on boot
pm2 save
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ubuntu --hp /home/ubuntu || true

echo "================================================="
echo "Application built and started with PM2!"
echo "Next step: Configure Nginx to serve the frontend and proxy the backend."
echo "================================================="
