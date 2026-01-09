#!/bin/bash

echo "🚀 Starting deployment..."

# Build frontend
echo "📦 Building frontend..."
npm run build

# Deploy backend
# echo "⚙️  Deploying backend..."
# cd backend
# wrangler deploy --env=production

# Deploy frontend
echo "🎨 Deploying frontend..."

wrangler pages deploy dist --project-name cricket-tournament

echo "✅ Deployment complete!"
echo "🌐 Frontend: https://cricket-tournament.pages.dev"
echo "🔧 Backend: https://cricket-tournament-api.your-account.workers.dev"