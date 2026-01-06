#!/usr/bin/env bun

/**
 * Downloads the full documentation repository for AI agents
 * Source: https://github.com/trevormil/bitbadges-docs
 */

import { $ } from 'bun';
import { mkdir } from 'fs/promises';
import { join } from 'path';

const DOCS_REPO = 'https://github.com/trevormil/bitbadges-docs.git';
const TARGET_DIR = join(import.meta.dir, '..', '_docs', 'bitbadges-docs');

async function downloadFullDocs() {
    console.log('📥 Downloading full documentation repository...');

    // Create target directory
    await mkdir(TARGET_DIR, { recursive: true });

    // Create temporary directory for cloning
    const tempDir = join(import.meta.dir, '..', '.temp-docs');

    try {
        // Clone the repository (shallow)
        console.log('  Cloning documentation repository...');
        await $`git clone --depth 1 ${DOCS_REPO} ${tempDir}`.quiet();

        // Copy all files to target directory
        console.log('  Copying documentation files...');
        await $`cp -r ${tempDir}/* ${TARGET_DIR}/`.quiet();

        console.log(
            '✅ Full documentation repository downloaded successfully!'
        );
        console.log(`   Location: ${TARGET_DIR}`);
        console.log(
            `   Token Standard Learn Section: ${TARGET_DIR}/token-standard/learn/`
        );
        console.log();
        console.log(
            '⚠️  IMPORTANT: Read the Token Standard Learn section before proceeding!'
        );
        console.log(
            '   Start with: _docs/bitbadges-docs/token-standard/learn/README.md'
        );
    } catch (error) {
        console.error('❌ Error downloading full documentation:', error);
        throw error;
    } finally {
        // Clean up temporary directory
        console.log('  Cleaning up...');
        await $`rm -rf ${tempDir}`.quiet();
    }
}

// Run if executed directly
if (import.meta.main) {
    downloadFullDocs().catch((error) => {
        console.error('Failed to download full documentation:', error);
        process.exit(1);
    });
}

export { downloadFullDocs };
