# Use official Playwright Docker image with Node.js
FROM mcr.microsoft.com/playwright:v1.49.0-noble

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Install Playwright browsers
RUN npx playwright install

# Set proper permissions
RUN chown -R pwuser:pwuser /app

# Switch to non-root user (recommended for security)
USER pwuser

# Default command
CMD ["npm", "run", "test:visual:docker"]