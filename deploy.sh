#!/bin/bash

# Exit on error
set -e

echo "Starting JustCode V2 Server Setup..."

# 1. Update and Upgrade Packages
echo "Updating packages..."
sudo apt update && sudo apt upgrade -y

# 2. Setup 2GB Swap File (Crucial for 1GB RAM instances)
echo "Setting up 2GB swap file..."
if [ ! -f /swapfile ]; then
    sudo fallocate -l 2G /swapfile
    sudo chmod 600 /swapfile
    sudo mkswap /swapfile
    sudo swapon /swapfile
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
    echo "Swap file created."
else
    echo "Swap file already exists."
fi

# 3. Install Node.js (v18)
echo "Installing Node.js..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    echo "Node.js is already installed."
fi

# 4. Install Docker
echo "Installing Docker..."
if ! command -v docker &> /dev/null; then
    sudo apt-get install -y ca-certificates curl gnupg
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg

    echo \
      "deb [arch="$(dpkg --print-architecture)" signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      "$(. /etc/os-release && echo "$VERSION_CODENAME")" stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

    sudo apt-get update
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
    # Add ubuntu user to docker group
    sudo usermod -aG docker $USER
else
    echo "Docker is already installed."
fi

# 5. Install Nginx
echo "Installing Nginx..."
if ! command -v nginx &> /dev/null; then
    sudo apt install -y nginx
else
    echo "Nginx is already installed."
fi

# 6. Install PM2 globally
echo "Installing PM2..."
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
else
    echo "PM2 is already installed."
fi

echo ""
echo "================================================="
echo "SERVER SETUP COMPLETE!"
echo "================================================="
echo "If this is your first time running this, please LOG OUT and LOG BACK IN for Docker permissions to take effect."
echo "Then, you can proceed to build the frontend, backend, and start the app with PM2."
