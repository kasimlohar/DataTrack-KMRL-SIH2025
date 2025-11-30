#!/bin/bash

# List Supabase Users Script
# Simple wrapper for listing users via the Node.js script

echo "🔐 DataTrack - List Supabase Users"
echo "=================================="
echo ""

# Check if environment variables are set
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Missing required environment variables:"
    echo "   SUPABASE_URL=your-project-url"
    echo "   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key"
    echo ""
    echo "Usage:"
    echo "   SUPABASE_URL=https://abc123.supabase.co SUPABASE_SERVICE_ROLE_KEY=eyJ... ./list-users.sh"
    exit 1
fi

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"

# Run the TypeScript script in list-only mode
echo "📋 Listing users..."
echo ""

npx tsx "$SCRIPT_DIR/users-reset-and-seed.ts" --list-only
