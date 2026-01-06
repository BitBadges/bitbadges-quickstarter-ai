#!/usr/bin/env bun

/**
 * Downloads proto definitions from the BitBadges SDK
 * Source: https://github.com/BitBadges/bitbadgesjs/tree/main/packages/bitbadgesjs-sdk/proto
 */

import { $ } from "bun";
import { mkdir } from "fs/promises";
import { join } from "path";

const PROTO_REPO = "https://github.com/BitBadges/bitbadgesjs.git";
const PROTO_PATH = "packages/bitbadgesjs-sdk/proto";
const TARGET_DIR = join(import.meta.dir, "..", "_docs", "proto");

async function downloadProto() {
  console.log("📥 Downloading proto definitions...");
  
  // Create target directory
  await mkdir(TARGET_DIR, { recursive: true });
  
  // Create temporary directory for cloning
  const tempDir = join(import.meta.dir, "..", ".temp-proto");
  
  try {
    // Clone the repository (shallow)
    console.log("  Cloning repository...");
    await $`git clone --depth 1 ${PROTO_REPO} ${tempDir}`.quiet();
    
    // Navigate to temp dir and configure sparse checkout
    console.log("  Configuring sparse checkout...");
    await $`cd ${tempDir} && git sparse-checkout init --cone`.quiet();
    await $`cd ${tempDir} && git sparse-checkout set ${PROTO_PATH}`.quiet();
    
    // Copy proto files to target directory
    const sourcePath = join(tempDir, PROTO_PATH);
    console.log("  Copying proto files...");
    await $`cp -r ${sourcePath}/* ${TARGET_DIR}/`.quiet();
    
    console.log("✅ Proto definitions downloaded successfully!");
    console.log(`   Location: ${TARGET_DIR}`);
  } catch (error) {
    console.error("❌ Error downloading proto definitions:", error);
    throw error;
  } finally {
    // Clean up temporary directory
    console.log("  Cleaning up...");
    await $`rm -rf ${tempDir}`.quiet();
  }
}

// Run if executed directly
if (import.meta.main) {
  downloadProto().catch((error) => {
    console.error("Failed to download proto definitions:", error);
    process.exit(1);
  });
}

export { downloadProto };

