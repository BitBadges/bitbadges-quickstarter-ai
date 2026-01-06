#!/usr/bin/env bun

/**
 * Downloads Cosmos chain registry, specifically BitBadges chain information
 * Source: https://github.com/cosmos/chain-registry
 */

import { $ } from 'bun';
import { mkdir, readdir, copyFile, stat } from 'fs/promises';
import { join } from 'path';

const REGISTRY_REPO = 'https://github.com/cosmos/chain-registry.git';
const BITBADGES_CHAIN = 'bitbadges';
const TARGET_DIR = join(import.meta.dir, '..', '_docs', 'chain-registry');

async function copyIBCFiles(sourceIBCDir: string, targetIBCDir: string) {
    // Create target _IBC directory
    await mkdir(targetIBCDir, { recursive: true });

    // Read all files in _IBC directory
    const files = await readdir(sourceIBCDir);

    // Filter and copy only files starting with "bitbadges"
    const bitbadgesFiles = files.filter((file) => file.startsWith('bitbadges'));

    console.log(`  Found ${bitbadgesFiles.length} BitBadges IBC file(s)`);

    for (const file of bitbadgesFiles) {
        const sourceFile = join(sourceIBCDir, file);
        const targetFile = join(targetIBCDir, file);

        // Check if it's a file (not a directory)
        const fileStat = await stat(sourceFile);
        if (fileStat.isFile()) {
            await copyFile(sourceFile, targetFile);
            console.log(`    Copied: ${file}`);
        }
    }
}

async function downloadRegistry() {
    console.log('📥 Downloading Cosmos chain registry...');

    // Create target directory
    await mkdir(TARGET_DIR, { recursive: true });

    // Create temporary directory for cloning
    const tempDir = join(import.meta.dir, '..', '.temp-registry');

    try {
        // Clone the repository (shallow)
        console.log('  Cloning chain registry repository...');
        await $`git clone --depth 1 ${REGISTRY_REPO} ${tempDir}`.quiet();

        // Navigate to temp dir and configure sparse checkout for bitbadges
        console.log('  Configuring sparse checkout...');
        await $`cd ${tempDir} && git sparse-checkout init --cone`.quiet();
        await $`cd ${tempDir} && git sparse-checkout set ${BITBADGES_CHAIN}`.quiet();

        // Copy bitbadges chain files to target directory
        const sourcePath = join(tempDir, BITBADGES_CHAIN);
        const targetPath = join(TARGET_DIR, BITBADGES_CHAIN);

        // Create target directory
        await mkdir(targetPath, { recursive: true });

        console.log('  Copying BitBadges chain registry files...');

        // Copy all files and directories except _IBC
        const entries = await readdir(sourcePath, { withFileTypes: true });

        for (const entry of entries) {
            const sourceEntry = join(sourcePath, entry.name);
            const targetEntry = join(targetPath, entry.name);

            // Skip _IBC directory - we'll handle it separately
            if (entry.name === '_IBC') {
                continue;
            }

            if (entry.isDirectory()) {
                await $`cp -r ${sourceEntry} ${targetEntry}`.quiet();
            } else {
                await copyFile(sourceEntry, targetEntry);
            }
        }

        // Handle _IBC directory separately with filtering
        const sourceIBCDir = join(sourcePath, '_IBC');
        const targetIBCDir = join(targetPath, '_IBC');

        try {
            await stat(sourceIBCDir);
            console.log('  Filtering IBC files (only bitbadges*.json)...');
            await copyIBCFiles(sourceIBCDir, targetIBCDir);
        } catch (error) {
            // _IBC directory doesn't exist, skip
            console.log('  No _IBC directory found, skipping...');
        }

        console.log('✅ Chain registry downloaded successfully!');
        console.log(`   Location: ${TARGET_DIR}/${BITBADGES_CHAIN}`);
        console.log(
            `   Chain info: ${TARGET_DIR}/${BITBADGES_CHAIN}/chain.json`
        );
        console.log(
            `   IBC info: ${TARGET_DIR}/${BITBADGES_CHAIN}/_IBC (filtered: bitbadges*.json only)`
        );
    } catch (error) {
        console.error('❌ Error downloading chain registry:', error);
        throw error;
    } finally {
        // Clean up temporary directory
        console.log('  Cleaning up...');
        await $`rm -rf ${tempDir}`.quiet();
    }
}

// Run if executed directly
if (import.meta.main) {
    downloadRegistry().catch((error) => {
        console.error('Failed to download chain registry:', error);
        process.exit(1);
    });
}

export { downloadRegistry };
