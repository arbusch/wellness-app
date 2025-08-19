# 1. Base image
FROM node:18-alpine

# 2. Create app directory
WORKDIR /usr/src/app

# 3. Copy package manifests and install deps
COPY package*.json ./
RUN npm install

# 4. Copy source
COPY . .

# 5. Expose port and start in dev mode
EXPOSE 4000
CMD ["npm", "run", "dev"]
