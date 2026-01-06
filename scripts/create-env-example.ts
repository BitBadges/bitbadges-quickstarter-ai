#!/usr/bin/env bun

import { writeFile } from 'fs/promises';
import { join } from 'path';

const envExampleContent = `# BitBadges Configuration

# API Key for BitBadges API
# Get your API key from: https://docs.bitbadges.io
BITBADGES_API_KEY=your_api_key_here

# Network to use: mainnet, testnet, or stagenet
NETWORK=mainnet

# Chain ID
# Mainnet: bitbadges-1
# Testnet: (check chain registry)
# Stagenet: (check chain registry)
CHAIN_ID=bitbadges-1

# API Base URL (optional, defaults based on NETWORK)
# API_MAINNET_URL=https://api.bitbadges.io
# API_TESTNET_URL=https://api.bitbadges.io/testnet
# API_STAGENET_URL=https://api.bitbadges.io/stagenet

# LCD Endpoints (optional, defaults based on NETWORK)
# LCD_MAINNET_URL=https://lcd.bitbadges.io
# LCD_TESTNET_URL=https://lcd-testnet.bitbadges.io

# RPC Endpoints (optional, defaults based on NETWORK)
# RPC_MAINNET_URL=https://rpc.bitbadges.io
# RPC_TESTNET_URL=https://rpc-testnet.bitbadges.io

# SDK Version (optional, defaults to latest)
# BITBADGESJS_SDK_VERSION=latest

# Documentation Preferences
# Set to true to download full documentation context
# DOWNLOAD_FULL_DOCS=true

# Agent Wallet (for programmatic transactions)
# Generate with: bun run scripts/create-agent-wallet.ts
# AGENT_MNEMONIC=your_mnemonic_phrase_here
`;

const targetPath = join(import.meta.dir, '..', '.env.example');

if (import.meta.main) {
    writeFile(targetPath, envExampleContent, 'utf-8')
        .then(() => {
            console.log('✅ Created .env.example');
        })
        .catch((error) => {
            console.error('❌ Failed to create .env.example:', error);
            process.exit(1);
        });
}
