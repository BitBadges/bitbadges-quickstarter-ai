#!/usr/bin/env bun

/**
 * Creates a new wallet for programmatic transactions
 * Generates a mnemonic that can be stored in .env for AI agents
 */

import { DirectSecp256k1HdWallet } from '@cosmjs/proto-signing';

async function createAgentWallet() {
    console.log('🔐 Creating new agent wallet...');
    console.log();

    try {
        // Generate wallet with BitBadges prefix (bb)
        const wallet = await DirectSecp256k1HdWallet.generate(12, {
            prefix: 'bb',
        });
        const accounts = await wallet.getAccounts();

        console.log('✅ Wallet created successfully!');
        console.log();
        console.log('Address:', accounts[0].address);
        console.log('Mnemonic:', wallet.mnemonic);
        console.log();
        console.log(
            '⚠️  IMPORTANT: Store this mnemonic securely in your .env file:'
        );
        console.log(`   AGENT_MNEMONIC="${wallet.mnemonic}"`);
        console.log();
        console.log(
            '⚠️  Never commit the mnemonic to git! It provides full access to the wallet.'
        );

        return {
            address: accounts[0].address,
            mnemonic: wallet.mnemonic,
        };
    } catch (error) {
        console.error('❌ Error creating wallet:', error);
        throw error;
    }
}

// Run if executed directly
if (import.meta.main) {
    createAgentWallet()
        .then(() => {
            process.exit(0);
        })
        .catch((error) => {
            console.error('Failed to create wallet:', error);
            process.exit(1);
        });
}

export { createAgentWallet };
