# Transaction Handling Guide

Comprehensive guide for handling transactions with the BitBadges SDK, including TxContext generation, simulation, account management, and polling.

## Overview

This guide covers the complete transaction lifecycle:

1. **Account Setup**: Getting account number and sequence
2. **TxContext Generation**: Creating transaction context for the SDK
3. **Simulation**: Estimating gas before broadcasting
4. **Funding**: Ensuring sufficient gas denominations
5. **Broadcasting**: Submitting transactions to the network
6. **Polling**: Waiting for transaction confirmation

## Table of Contents

1. [Getting Account Information](#getting-account-information)
2. [Creating TxContext](#creating-txcontext)
3. [Simulating Transactions](#simulating-transactions)
4. [Funding with Gas Denominations](#funding-with-gas-denominations)
5. [Broadcasting Transactions](#broadcasting-transactions)
6. [Polling for Confirmation](#polling-for-confirmation)
7. [Complete Example](#complete-example)

---

## Getting Account Information

Before creating a transaction, you need the current **account number** and **sequence** for your address. These values must be current to prevent transaction failures.

### Method 1: Using BitBadges API

```typescript
import { BitBadgesAPI } from 'bitbadgesjs-sdk';

const api = new BitBadgesAPI({
    apiUrl: 'https://api.bitbadges.io',
    apiKey: process.env.BITBADGES_API_KEY,
});

async function getAccountInfo(address: string) {
    const account = await api.getAccounts(address);

    return {
        address: account.address,
        accountNumber: account.accountNumber,
        sequence: account.sequence,
        pubKey: account.pubKey,
    };
}
```

### Method 2: Using Cosmos LCD Endpoint

```typescript
async function getAccountInfoFromLCD(address: string, lcdUrl: string) {
    const response = await fetch(
        `${lcdUrl}/cosmos/auth/v1beta1/accounts/${address}`
    );

    if (!response.ok) {
        if (response.status === 404) {
            // Account doesn't exist yet (new account)
            return {
                address,
                accountNumber: 0,
                sequence: 0,
            };
        }
        throw new Error(`Failed to fetch account: ${response.statusText}`);
    }

    const data = await response.json();
    const account = data.account;

    // Parse account based on type
    if (account['@type'] === '/cosmos.auth.v1beta1.BaseAccount') {
        return {
            address: account.address,
            accountNumber: parseInt(account.account_number || '0'),
            sequence: parseInt(account.sequence || '0'),
        };
    }

    // Handle other account types (e.g., ModuleAccount, etc.)
    throw new Error(`Unsupported account type: ${account['@type']}`);
}
```

### Important Notes

-   **Account Number**: Increments when the account is created. Usually 0 for new accounts.
-   **Sequence**: Increments with each transaction. Must be exactly one more than the last successful transaction.
-   **Always fetch fresh values**: Don't cache account info; fetch it right before creating a transaction.
-   **Handle new accounts**: If account doesn't exist (404), use `accountNumber: 0, sequence: 0`.

---

## Creating TxContext

`TxContext` is required for building and signing transactions. It contains chain information, account details, and transaction parameters.

```typescript
import { TxContext } from 'bitbadgesjs-sdk';

async function createTxContext(
    address: string,
    chainId: string,
    apiUrl: string,
    lcdUrl: string
): Promise<TxContext> {
    // 1. Get current account information
    const accountInfo = await getAccountInfoFromLCD(address, lcdUrl);

    // 2. Get chain info (optional, for gas prices)
    const chainInfo = await fetch(
        `${lcdUrl}/cosmos/base/tendermint/v1beta1/node_info`
    ).then((res) => res.json());

    // 3. Create TxContext
    const txContext: TxContext = {
        chainId,
        accountNumber: BigInt(accountInfo.accountNumber),
        sequence: BigInt(accountInfo.sequence),
        fee: {
            amount: [
                {
                    denom: 'badge', // Gas denomination (check chain registry)
                    amount: '0', // Will be set after simulation
                },
            ],
            gas: '0', // Will be set after simulation
        },
        memo: '', // Optional transaction memo
    };

    return txContext;
}
```

### TxContext Fields

| Field           | Type     | Description                      |
| --------------- | -------- | -------------------------------- |
| `chainId`       | `string` | Chain ID (e.g., `'bitbadges-1'`) |
| `accountNumber` | `bigint` | Current account number           |
| `sequence`      | `bigint` | Current sequence (must be exact) |
| `fee`           | `object` | Transaction fee configuration    |
| `fee.amount`    | `array`  | Gas denomination and amount      |
| `fee.gas`       | `string` | Gas limit (set after simulation) |
| `memo`          | `string` | Optional memo (max 256 chars)    |

---

## Simulating Transactions

**Always simulate before broadcasting** to:

-   Estimate gas usage
-   Catch errors before spending gas
-   Validate transaction will succeed

### Simulation Process

```typescript
import { createTransactionPayload, MsgTransferTokens } from 'bitbadgesjs-sdk';
import { DirectSecp256k1HdWallet } from '@cosmjs/proto-signing';

async function simulateTransaction(
    txContext: TxContext,
    messages: any[],
    api: BitBadgesAPI
) {
    // 1. Create unsigned transaction payload
    const payload = createTransactionPayload(txContext, messages);

    // 2. Simulate (no signature needed)
    const simulation = await api.simulateTx({
        txBytes: Buffer.from(payload).toString('base64'),
    });

    if (simulation.error) {
        throw new Error(`Simulation failed: ${simulation.error}`);
    }

    // 3. Update TxContext with gas estimate (add 20% buffer)
    const gasUsed = BigInt(simulation.gasUsed || '200000');
    const gasWithBuffer = (gasUsed * 120n) / 100n; // 20% buffer

    txContext.fee.gas = gasWithBuffer.toString();

    // 4. Calculate fee amount (if needed)
    // Gas price is usually 0.0025 badge per gas unit
    const gasPrice = 0.0025;
    const feeAmount = Number(gasWithBuffer) * gasPrice;

    txContext.fee.amount[0].amount = Math.ceil(feeAmount).toString();

    return {
        gasUsed: simulation.gasUsed,
        gasEstimate: gasWithBuffer.toString(),
        feeAmount: feeAmount.toString(),
        success: !simulation.error,
    };
}
```

### Simulation Response

```typescript
interface SimulationResponse {
    gasUsed: string;
    error?: string;
    log?: string;
}
```

**Important**:

-   Simulation doesn't require a signature
-   Gas estimates are approximate; always add a buffer (10-20%)
-   If simulation fails, the transaction will fail when broadcast

---

## Funding with Gas Denominations

Before broadcasting, ensure the account has sufficient gas tokens. BitBadges uses the `badge` denomination for gas.

### Checking Balance

```typescript
async function checkGasBalance(
    address: string,
    lcdUrl: string,
    requiredAmount: string
): Promise<boolean> {
    const response = await fetch(
        `${lcdUrl}/cosmos/bank/v1beta1/balances/${address}`
    );

    const data = await response.json();
    const badgeBalance = data.balances.find((b: any) => b.denom === 'badge');

    if (!badgeBalance) {
        throw new Error('No badge balance found. Fund the account first.');
    }

    const balance = BigInt(badgeBalance.amount);
    const required = BigInt(requiredAmount);

    if (balance < required) {
        throw new Error(
            `Insufficient balance: ${balance} badge, required: ${required} badge`
        );
    }

    return true;
}
```

### Funding Options

1. **Faucet** (testnet only): Use the testnet faucet to get test tokens
2. **Transfer**: Receive tokens from another account
3. **Exchange**: Buy tokens from an exchange and withdraw to your address

### Minimum Balance

Keep a minimum balance for:

-   Transaction fees (varies by transaction complexity)
-   Gas for future transactions
-   Buffer for gas price fluctuations

**Recommendation**: Keep at least 1-2 badge tokens for multiple transactions.

---

## Broadcasting Transactions

After simulation and funding verification, broadcast the signed transaction.

### Complete Broadcast Flow

```typescript
import {
    createTransactionPayload,
    createTxBroadcastBody,
    MsgTransferTokens,
} from 'bitbadgesjs-sdk';
import { DirectSecp256k1HdWallet } from '@cosmjs/proto-signing';
import { SigningStargateClient } from '@cosmjs/stargate';

async function broadcastTransaction(
    txContext: TxContext,
    messages: any[],
    wallet: DirectSecp256k1HdWallet,
    api: BitBadgesAPI,
    rpcUrl: string
) {
    // 1. Create transaction payload
    const payload = createTransactionPayload(txContext, messages);

    // 2. Sign transaction
    const signingClient = await SigningStargateClient.connectWithSigner(
        rpcUrl,
        wallet
    );

    const accounts = await wallet.getAccounts();
    const signerAddress = accounts[0].address;

    // Sign the transaction
    const signedTx = await signingClient.sign(
        signerAddress,
        messages,
        {
            amount: txContext.fee.amount,
            gas: txContext.fee.gas,
        },
        txContext.memo || ''
    );

    // 3. Create broadcast body
    const broadcastBody = createTxBroadcastBody(
        txContext,
        messages,
        signedTx.signatures[0] // Signature bytes
    );

    // 4. Broadcast
    const result = await api.broadcastTx(broadcastBody);

    return {
        txHash: result.txHash,
        height: result.height,
    };
}
```

### Broadcast Modes

The SDK supports different broadcast modes:

-   **sync**: Wait for CheckTx (fast, but no guarantee of inclusion)
-   **async**: Return immediately (fastest, no confirmation)
-   **block**: Wait for block inclusion (recommended for confirmation)

**For AI agents**: Use **block** mode or implement polling (see below).

---

## Polling for Confirmation

**Transactions are asynchronous**. After broadcasting, you must poll to confirm the transaction was included in a block.

### Why Polling is Required

-   Broadcast returns immediately (transaction submitted to mempool)
-   Transaction may take several seconds to be included in a block
-   Network conditions can cause delays
-   Transaction might fail during execution

### Polling Implementation

```typescript
async function pollTransaction(
    txHash: string,
    lcdUrl: string,
    maxAttempts: number = 30,
    intervalMs: number = 2000
): Promise<any> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            const response = await fetch(
                `${lcdUrl}/cosmos/tx/v1beta1/txs/${txHash}`
            );

            if (response.ok) {
                const data = await response.json();
                const tx = data.tx_response;

                // Check if transaction was successful
                if (tx.code === 0) {
                    return {
                        success: true,
                        height: tx.height,
                        gasUsed: tx.gas_used,
                        txHash: tx.txhash,
                    };
                } else {
                    // Transaction failed
                    throw new Error(
                        `Transaction failed with code ${tx.code}: ${tx.raw_log}`
                    );
                }
            } else if (response.status === 404) {
                // Transaction not found yet, continue polling
                await new Promise((resolve) => setTimeout(resolve, intervalMs));
                continue;
            } else {
                throw new Error(
                    `Failed to fetch transaction: ${response.statusText}`
                );
            }
        } catch (error) {
            if (attempt === maxAttempts - 1) {
                throw error;
            }
            await new Promise((resolve) => setTimeout(resolve, intervalMs));
        }
    }

    throw new Error(`Transaction not confirmed after ${maxAttempts} attempts`);
}
```

### Using BitBadges API for Polling

```typescript
async function pollTransactionWithAPI(
    txHash: string,
    api: BitBadgesAPI
): Promise<any> {
    const maxAttempts = 30;
    const intervalMs = 2000;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            const tx = await api.getTx(txHash);

            if (tx) {
                if (tx.code === 0) {
                    return {
                        success: true,
                        height: tx.height,
                        gasUsed: tx.gasUsed,
                        txHash: tx.txHash,
                    };
                } else {
                    throw new Error(
                        `Transaction failed with code ${tx.code}: ${tx.rawLog}`
                    );
                }
            }
        } catch (error: any) {
            if (error.message?.includes('not found')) {
                // Transaction not found yet, continue polling
                await new Promise((resolve) => setTimeout(resolve, intervalMs));
                continue;
            }
            throw error;
        }
    }

    throw new Error(`Transaction not confirmed after ${maxAttempts} attempts`);
}
```

### Polling Best Practices

1. **Wait intervals**: Use 2-3 second intervals (don't spam the API)
2. **Timeout**: Set a maximum number of attempts (30-60 attempts = 1-2 minutes)
3. **Error handling**: Distinguish between "not found" (keep polling) and actual errors
4. **Transaction codes**: Code 0 = success, non-zero = failure
5. **Gas estimation**: If transaction fails, check if gas was sufficient

---

## Complete Example

Here's a complete example combining all steps:

```typescript
import {
    BitBadgesAPI,
    createTransactionPayload,
    createTxBroadcastBody,
    MsgTransferTokens,
    TxContext,
} from 'bitbadgesjs-sdk';
import { DirectSecp256k1HdWallet } from '@cosmjs/proto-signing';
import { SigningStargateClient } from '@cosmjs/stargate';

async function executeTransfer(
    fromAddress: string,
    toAddress: string,
    collectionId: string,
    badgeIds: { start: bigint; end: bigint }[],
    mnemonic: string,
    chainId: string = 'bitbadges-1',
    apiUrl: string = 'https://api.bitbadges.io',
    lcdUrl: string = 'https://lcd.bitbadges.io',
    rpcUrl: string = 'https://rpc.bitbadges.io'
) {
    // 1. Initialize API and wallet
    const api = new BitBadgesAPI({
        apiUrl,
        apiKey: process.env.BITBADGES_API_KEY,
    });

    const wallet = await DirectSecp256k1HdWallet.fromMnemonic(mnemonic, {
        prefix: 'bb',
    });

    // 2. Get account information
    console.log('Fetching account information...');
    const accountInfo = await getAccountInfoFromLCD(fromAddress, lcdUrl);

    // 3. Create initial TxContext
    let txContext: TxContext = {
        chainId,
        accountNumber: BigInt(accountInfo.accountNumber),
        sequence: BigInt(accountInfo.sequence),
        fee: {
            amount: [{ denom: 'badge', amount: '0' }],
            gas: '0',
        },
        memo: '',
    };

    // 4. Create transaction message
    const transferMsg = new MsgTransferTokens({
        creator: fromAddress,
        collectionId,
        transfers: [
            {
                to: toAddress,
                badgeIds,
                balances: [{ start: 1n, end: 18446744073709551615n }],
                precalculateBalancesFromApprovedTransfers: false,
                merkleProofs: [],
                memo: '',
            },
        ],
    });

    // 5. Simulate transaction
    console.log('Simulating transaction...');
    const simulation = await simulateTransaction(
        txContext,
        [transferMsg.toProto()],
        api
    );

    console.log(`Gas estimate: ${simulation.gasEstimate}`);
    console.log(`Fee amount: ${simulation.feeAmount} badge`);

    // 6. Check gas balance
    console.log('Checking gas balance...');
    await checkGasBalance(fromAddress, lcdUrl, simulation.feeAmount);

    // 7. Sign and broadcast
    console.log('Signing and broadcasting transaction...');
    const signingClient = await SigningStargateClient.connectWithSigner(
        rpcUrl,
        wallet
    );

    const accounts = await wallet.getAccounts();
    const signedTx = await signingClient.sign(
        accounts[0].address,
        [transferMsg.toProto()],
        {
            amount: txContext.fee.amount,
            gas: txContext.fee.gas,
        },
        ''
    );

    const broadcastBody = createTxBroadcastBody(
        txContext,
        [transferMsg.toProto()],
        signedTx.signatures[0]
    );

    const broadcastResult = await api.broadcastTx(broadcastBody);
    console.log(`Transaction hash: ${broadcastResult.txHash}`);

    // 8. Poll for confirmation
    console.log('Polling for transaction confirmation...');
    const confirmation = await pollTransactionWithAPI(
        broadcastResult.txHash,
        api
    );

    console.log('✅ Transaction confirmed!');
    console.log(`   Height: ${confirmation.height}`);
    console.log(`   Gas used: ${confirmation.gasUsed}`);

    return {
        txHash: broadcastResult.txHash,
        height: confirmation.height,
        gasUsed: confirmation.gasUsed,
    };
}
```

---

## Summary

1. **Always fetch fresh account info** (account number and sequence) before creating transactions
2. **Simulate first** to estimate gas and catch errors
3. **Ensure sufficient funding** with gas denominations (badge tokens)
4. **Sign and broadcast** the transaction
5. **Poll for confirmation** - transactions are asynchronous and must be included in a block

**Key Points**:

-   Sequence must be exact (one more than last transaction)
-   Gas estimates need a buffer (10-20%)
-   Polling is required for confirmation
-   Handle errors gracefully (insufficient gas, sequence mismatch, etc.)

For more details, see the [SDK AI Agent Guide](../_docs/SDK_AI_AGENT_GUIDE.md) and [BitBadges Documentation](https://docs.bitbadges.io).
