FROM node:20-slim

# Install system dependencies required for onnxruntime
RUN apt-get update && apt-get install -y \
    ca-certificates \
    curl \
    libc6 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# List files to debug (optional, but helpful if build fails)
RUN ls -la

# Build the frontend
RUN npm run build

# Expose the port the app runs on
EXPOSE 3002

# Start the server
CMD ["npm", "start"]
