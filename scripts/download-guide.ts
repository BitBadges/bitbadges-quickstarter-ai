#!/usr/bin/env bun

/**
 * Downloads AI_AGENT_GUIDE.md from the BitBadges SDK
 * Source: https://github.com/BitBadges/bitbadgesjs/blob/main/packages/bitbadgesjs-sdk/AI_AGENT_GUIDE.md
 */

import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

const GUIDE_URL =
    'https://raw.githubusercontent.com/BitBadges/bitbadgesjs/main/packages/bitbadgesjs-sdk/AI_AGENT_GUIDE.md';
const TARGET_FILE = join(
    import.meta.dir,
    '..',
    '_docs',
    'SDK_AI_AGENT_GUIDE.md'
);

async function downloadGuide() {
    console.log('📥 Downloading SDK AI Agent Guide...');

    try {
        // Create _docs directory if it doesn't exist
        await mkdir(join(import.meta.dir, '..', '_docs'), { recursive: true });

        // Download the file
        const response = await fetch(GUIDE_URL);
        if (!response.ok) {
            throw new Error(
                `Failed to download guide: ${response.status} ${response.statusText}`
            );
        }

        const content = await response.text();
        await writeFile(TARGET_FILE, content, 'utf-8');

        console.log('✅ SDK AI Agent Guide downloaded successfully!');
        console.log(`   Location: ${TARGET_FILE}`);
    } catch (error) {
        console.error('❌ Error downloading SDK AI Agent Guide:', error);
        throw error;
    }
}

// Run if executed directly
if (import.meta.main) {
    downloadGuide().catch((error) => {
        console.error('Failed to download SDK AI Agent Guide:', error);
        process.exit(1);
    });
}

export { downloadGuide };
