#!/usr/bin/env bun

/**
 * Main setup script that orchestrates all downloads and setup tasks
 */

import { downloadProto } from './download-proto';
import { downloadGuide } from './download-guide';
import { downloadRegistry } from './download-registry';
import { downloadFullDocs } from './download-full-docs';
import { existsSync } from 'fs';
import { join } from 'path';
import { readFile, writeFile } from 'fs/promises';

const isUpdate = process.argv.includes('--update');

// Load environment variables from .env file if it exists
async function loadEnv() {
    const envPath = join(import.meta.dir, '..', '.env');
    if (existsSync(envPath)) {
        const envContent = await readFile(envPath, 'utf-8');
        const lines = envContent.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('#')) {
                const [key, ...valueParts] = trimmed.split('=');
                if (key && valueParts.length > 0) {
                    const value = valueParts
                        .join('=')
                        .replace(/^["']|["']$/g, '');
                    process.env[key.trim()] = value.trim();
                }
            }
        }
    }
}

async function checkEnvFile() {
    const envExamplePath = join(import.meta.dir, '..', '.env.example');
    const envPath = join(import.meta.dir, '..', '.env');

    if (!existsSync(envPath)) {
        if (existsSync(envExamplePath)) {
            console.log('📝 Creating .env file from .env.example...');
            const exampleContent = await readFile(envExamplePath, 'utf-8');
            await writeFile(envPath, exampleContent, 'utf-8');
            console.log(
                '✅ Created .env file. Please edit it with your configuration.'
            );
        } else {
            console.log(
                '⚠️  .env.example not found. You may need to create .env manually.'
            );
        }
    } else {
        console.log('✅ .env file already exists.');
    }
}

async function setup() {
    console.log('🚀 BitBadges Quickstarter Setup');
    console.log('================================');
    console.log();

    if (isUpdate) {
        console.log('🔄 Update mode: Downloading latest versions...');
    } else {
        console.log('📦 Initial setup: Downloading all dependencies...');
    }

    console.log();

    try {
        // Check/create .env file
        await checkEnvFile();

        // Load environment variables
        await loadEnv();
        console.log();

        // Download proto definitions
        await downloadProto();
        console.log();

        // Download SDK AI Agent Guide
        await downloadGuide();
        console.log();

        // Download chain registry
        await downloadRegistry();
        console.log();

        // Download full documentation if requested
        const shouldDownloadFullDocs =
            process.env.DOWNLOAD_FULL_DOCS === 'true' ||
            process.env.DOWNLOAD_FULL_DOCS === '1';

        if (shouldDownloadFullDocs) {
            await downloadFullDocs();
            console.log();
        } else {
            console.log(
                'ℹ️  Skipping full documentation download (set DOWNLOAD_FULL_DOCS=true to enable)'
            );
            console.log();
        }

        console.log('✅ Setup complete!');
        console.log();
        console.log('Next steps:');
        console.log('1. Edit .env file with your configuration');
        console.log('2. Install dependencies: bun install');
        console.log('3. Start building with the BitBadges SDK!');
        console.log();
        console.log('Documentation:');
        console.log('- SDK AI Agent Guide: _docs/SDK_AI_AGENT_GUIDE.md');
        console.log('- Metadata Hosting Guide: docs/METADATA_HOSTING.md');
        console.log('- Proto definitions: _docs/proto/');
        console.log('- Chain registry: _docs/chain-registry/bitbadges/');
        if (shouldDownloadFullDocs) {
            console.log(
                '- Full documentation repository: _docs/bitbadges-docs/'
            );
            console.log();
            console.log(
                '⚠️  CRITICAL: Read the Token Standard Learn section first!'
            );
            console.log(
                '   Start with: _docs/bitbadges-docs/token-standard/learn/README.md'
            );
        }
        console.log();
        console.log('For additional documentation context, see:');
        console.log('- MCP: https://docs.bitbadges.io/~gitbook/mcp');
        console.log('- Docs: https://docs.bitbadges.io');
        console.log('- GitHub: https://github.com/trevormil/bitbadges-docs');
        if (!shouldDownloadFullDocs) {
            console.log(
                '- Full repository: https://github.com/trevormil/bitbadges-docs'
            );
            console.log('  (Set DOWNLOAD_FULL_DOCS=true to download locally)');
            console.log();
            console.log(
                '⚠️  IMPORTANT: Understand the Token Standard before proceeding!'
            );
            console.log(
                '   See: https://docs.bitbadges.io/token-standard/learn/'
            );
        }
    } catch (error) {
        console.error('❌ Setup failed:', error);
        process.exit(1);
    }
}

// Run if executed directly
if (import.meta.main) {
    setup();
}
