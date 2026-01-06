/**
 * Example environment configuration
 * Copy this file to config/env.ts and customize for your needs
 */

import {
    MAINNET_COINS_REGISTRY,
    TESTNET_COINS_REGISTRY,
} from 'bitbadgesjs-sdk';

export type Network = 'mainnet' | 'testnet' | 'stagenet';

export interface Config {
    network: Network;
    chainId: string;
    apiKey?: string;
    apiUrl: string;
    lcdUrl: string;
    rpcUrl: string;
}

// Get network from environment or default to mainnet
const network = (process.env.NETWORK as Network) || 'mainnet';

// Chain IDs
const CHAIN_IDS: Record<Network, string> = {
    mainnet: 'bitbadges-1',
    testnet: 'bitbadges-testnet', // Update based on actual testnet chain ID
    stagenet: 'bitbadges-stagenet', // Update based on actual stagenet chain ID
};

// API URLs
const API_URLS: Record<Network, string> = {
    mainnet: process.env.API_MAINNET_URL || 'https://api.bitbadges.io',
    testnet: process.env.API_TESTNET_URL || 'https://api.bitbadges.io/testnet',
    stagenet:
        process.env.API_STAGENET_URL || 'https://api.bitbadges.io/stagenet',
};

// LCD URLs
const LCD_URLS: Record<Network, string> = {
    mainnet: process.env.LCD_MAINNET_URL || 'https://lcd.bitbadges.io',
    testnet: process.env.LCD_TESTNET_URL || 'https://lcd-testnet.bitbadges.io',
    stagenet:
        process.env.LCD_STAGENET_URL || 'https://lcd-stagenet.bitbadges.io',
};

// RPC URLs
const RPC_URLS: Record<Network, string> = {
    mainnet: process.env.RPC_MAINNET_URL || 'https://rpc.bitbadges.io',
    testnet: process.env.RPC_TESTNET_URL || 'https://rpc-testnet.bitbadges.io',
    stagenet:
        process.env.RPC_STAGENET_URL || 'https://rpc-stagenet.bitbadges.io',
};

export const config: Config = {
    network,
    chainId: process.env.CHAIN_ID || CHAIN_IDS[network],
    apiKey: process.env.BITBADGES_API_KEY,
    apiUrl: API_URLS[network],
    lcdUrl: LCD_URLS[network],
    rpcUrl: RPC_URLS[network],
};

/**
 * Get the coins registry for the current network
 */
export const getCoinsRegistry = () => {
    return config.network === 'testnet'
        ? TESTNET_COINS_REGISTRY
        : MAINNET_COINS_REGISTRY;
};
