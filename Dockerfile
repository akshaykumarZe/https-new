# -------------------------
# Stage 1: Build the app
# -------------------------
    FROM node:18-alpine AS builder

    # Set working directory
    WORKDIR /app
    
    # Copy package files first (for efficient caching)
    COPY package*.json ./
    
    # Install dependencies (only production if available)
    RUN npm install --production
    
    # Copy the rest of the application code
    COPY . .
    
    # -------------------------
    # Stage 2: Runtime
    # -------------------------
    FROM node:18-alpine
    
    WORKDIR /app
    
    # Copy app from builder stage
    COPY --from=builder /app /app
    
    # Expose the application port (Ingress handles SSL)
    EXPOSE 8080
    
    # Set environment variables
    ENV NODE_ENV=production
    
    # Start the server
    CMD ["node", "index.js"]
    