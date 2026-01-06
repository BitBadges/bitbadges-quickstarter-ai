# Metadata Hosting Guide

Comprehensive guide for hosting metadata externally for BitBadges collections, tokens, and approvals.

## Overview

BitBadges follows the standard blockchain pattern where:
- **Metadata URIs** are stored on-chain (immutable references)
- **Metadata content** is hosted externally (JSON files with name, image, description, etc.)
- **IPFS** is recommended for permanent, decentralized storage
- **Developers** are responsible for hosting and maintaining accessibility

## Metadata Types

BitBadges supports several types of external metadata:

| Type | Purpose | On-Chain Storage | Off-Chain Content |
|------|---------|------------------|-------------------|
| **Collection Metadata** | Collection-level info (name, description, image) | URI in `collectionMetadataTimeline` | JSON file with metadata |
| **Badge Metadata** | Individual badge/token info | URI in `badgeMetadataTimeline` | JSON file(s) with badge data |
| **Approval Metadata** | Information about approvals | URI in approval details | JSON file with approval info |
| **Backed Paths** | Specific metadata paths | Defined in metadata | Referenced JSON paths |
| **Aliases** | Alternative identifiers | Stored in metadata | Alias mappings |

**Note**: Custom claims hosting (leaves, challenge details) is not covered here. This guide focuses on standard metadata like `{ name, image, description, ... }` that is stored externally.

## Hosting Options

### 1. IPFS (Recommended for Permanence)

**Pros**:
- Decentralized and permanent
- Content-addressed (CID ensures integrity)
- No central point of failure
- Industry standard for NFT/blockchain metadata

**Cons**:
- Requires pinning service or self-hosted node
- Slightly slower than centralized hosting
- Costs for pinning services

**Providers**:
- [Pinata](https://pinata.cloud/) - Popular, easy to use
- [Web3.Storage](https://web3.storage/) - Free tier available
- [Infura IPFS](https://infura.io/product/ipfs) - Enterprise-grade
- [NFT.Storage](https://nft.storage/) - Free for NFT metadata

**URI Format**: `ipfs://QmX...` or `https://ipfs.io/ipfs/QmX...`

### 2. Centralized Hosting

**Options**:
- **Own Server**: Full control, requires maintenance
- **Cloud Storage** (S3, GCS, Azure): Scalable, reliable
- **CDN**: Fast global access (Cloudflare, AWS CloudFront)

**Pros**:
- Fast access
- Easy to update (if mutable)
- Lower cost for some use cases

**Cons**:
- Central point of failure
- Not truly permanent
- Requires ongoing maintenance

**URI Format**: `https://yourdomain.com/metadata/...`

### 3. Arweave (Permanent Alternative to IPFS)

**Pros**:
- Pay once, store forever
- High availability
- Built-in CDN

**Cons**:
- Higher upfront cost
- Less adoption than IPFS

**URI Format**: `ar://txId...` or `https://arweave.net/txId...`

## Collection Metadata

Collection metadata describes the overall collection (similar to an NFT collection).

### Schema

```json
{
  "name": "My Badge Collection",
  "description": "A collection of achievement badges",
  "image": "ipfs://QmCollectionImage...",
  "externalLink": "https://mybadges.com",
  "category": "Achievement",
  "tags": ["gaming", "achievements"],
  "socials": {
    "twitter": "https://twitter.com/mybadges",
    "discord": "https://discord.gg/mybadges"
  }
}
```

### On-Chain Storage

```typescript
import { proto } from 'bitbadgesjs-sdk';

const collectionMetadataTimeline = [{
  timelineTimes: [{ start: 1n, end: 18446744073709551615n }],
  collectionMetadata: {
    uri: 'ipfs://QmCollectionMetadata...',
    customData: '', // Optional additional data
  },
}];

const message = new proto.badges.MsgCreateCollection({
  creator: address,
  collectionMetadataTimeline,
  // ... other fields
});
```

## Token/Badge Metadata

Individual badge metadata describes specific badges/tokens in the collection.

### Schema

```json
{
  "name": "Achievement: First Login",
  "description": "Awarded for first login to the platform",
  "image": "ipfs://QmBadgeImage...",
  "attributes": [
    {
      "trait_type": "Rarity",
      "value": "Common"
    },
    {
      "trait_type": "Category",
      "value": "Milestone"
    },
    {
      "trait_type": "Points",
      "value": 100,
      "display_type": "number"
    }
  ],
  "animation_url": "ipfs://QmAnimation...", // Optional
  "external_url": "https://mybadges.com/badge/1"
}
```

### On-Chain Storage

```typescript
// Option 1: Single metadata for all badges
const badgeMetadataTimeline = [{
  timelineTimes: [{ start: 1n, end: 18446744073709551615n }],
  badgeMetadata: [{
    badgeIds: [{ start: 1n, end: 1000n }], // Applies to badges 1-1000
    metadata: {
      uri: 'ipfs://QmBadgeMetadata{id}...', // {id} replaced with badge ID
      customData: '',
    },
  }],
}];

// Option 2: Different metadata for different badge ranges
const badgeMetadataTimeline = [{
  timelineTimes: [{ start: 1n, end: 18446744073709551615n }],
  badgeMetadata: [
    {
      badgeIds: [{ start: 1n, end: 100n }],
      metadata: { uri: 'ipfs://QmCommonBadges...' },
    },
    {
      badgeIds: [{ start: 101n, end: 200n }],
      metadata: { uri: 'ipfs://QmRareBadges...' },
    },
  ],
}];
```

## Approval Metadata

Metadata can be attached to approvals to explain transfer restrictions or permissions.

### Schema

```json
{
  "name": "Transferable to Verified Users",
  "description": "This badge can only be transferred to users who have completed KYC verification",
  "restrictions": {
    "requiresKYC": true,
    "maxTransfers": 3
  }
}
```

### On-Chain Storage

```typescript
const incomingApprovals = [{
  fromListId: 'whitelist-verified',
  toListId: 'All',
  initiatedByListId: 'All',
  transferTimes: [{ start: 1n, end: 18446744073709551615n }],
  badgeIds: [{ start: 1n, end: 100n }],
  ownershipTimes: [{ start: 1n, end: 18446744073709551615n }],
  approvalId: 'approval-1',
  uri: 'ipfs://QmApprovalMetadata...', // Approval metadata URI
  customData: '',
}];
```

## Best Practices

### 1. Use IPFS for Permanent Metadata

```javascript
// ✅ GOOD: Using IPFS for permanence
const collectionMetadata = {
  uri: 'ipfs://QmCollectionCID...',
};

// ⚠️ CAUTION: Centralized hosting (ensure uptime)
const collectionMetadata = {
  uri: 'https://api.myapp.com/metadata/collection',
};
```

### 2. Pin Your IPFS Content

Always pin content to ensure availability:

```javascript
// Using Pinata API
async function pinToIPFS(cid) {
  const response = await fetch('https://api.pinata.cloud/pinning/pinByHash', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${PINATA_JWT}`,
    },
    body: JSON.stringify({
      hashToPin: cid,
      pinataMetadata: {
        name: 'My Collection Metadata',
      },
    }),
  });

  return await response.json();
}
```

### 3. Optimize Image Sizes

```javascript
// Recommended image sizes
const imageSizes = {
  thumbnail: '256x256px',  // List views
  standard: '512x512px',   // Detail views
  large: '1024x1024px',    // High-res display
};

// Use proper format
const imageFormats = {
  static: 'PNG, JPEG, WebP',
  animated: 'GIF, MP4, WebM',
};
```

### 4. Validate Metadata Schema

```javascript
// Validate metadata before uploading
const badgeMetadataSchema = {
  type: 'object',
  required: ['name', 'description', 'image'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
    description: { type: 'string', maxLength: 1000 },
    image: { type: 'string', pattern: '^(ipfs://|https://)' },
    attributes: {
      type: 'array',
      items: {
        type: 'object',
        required: ['trait_type', 'value'],
      },
    },
  },
};
```

### 5. Handle IPFS Gateway Timeouts

```javascript
// Use multiple gateways for redundancy
const ipfsGateways = [
  'https://ipfs.io/ipfs/',
  'https://cloudflare-ipfs.com/ipfs/',
  'https://gateway.pinata.cloud/ipfs/',
];

async function fetchFromIPFS(cid, maxRetries = 3) {
  for (const gateway of ipfsGateways) {
    try {
      const response = await fetch(`${gateway}${cid}`, {
        timeout: 5000,
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.warn(`Gateway ${gateway} failed, trying next...`);
    }
  }
  throw new Error('All IPFS gateways failed');
}
```

## Implementation Example

### Complete Collection Setup

```javascript
// Example: Upload collection metadata to IPFS
import { create } from 'ipfs-http-client';
import { proto } from 'bitbadgesjs-sdk';

const ipfs = create({ url: 'https://ipfs.infura.io:5001' });

async function setupCollectionWithMetadata() {
  // 1. Upload collection image
  const imageFile = fs.readFileSync('./images/collection-image.png');
  const imageResult = await ipfs.add(imageFile);
  const imageUri = `ipfs://${imageResult.cid.toString()}`;

  // 2. Create collection metadata
  const collectionMetadata = {
    name: '2FA Authentication Badges',
    description: 'Time-limited authentication badges',
    image: imageUri,
    externalLink: 'https://my2fa.app',
    category: 'Security',
    tags: ['2fa', 'authentication', 'security'],
  };

  // 3. Upload collection metadata
  const metadataResult = await ipfs.add(JSON.stringify(collectionMetadata));
  const metadataUri = `ipfs://${metadataResult.cid.toString()}`;

  console.log('Collection Metadata URI:', metadataUri);

  // 4. Use in collection creation
  const collectionMetadataTimeline = [{
    timelineTimes: [{ start: 1n, end: 18446744073709551615n }],
    collectionMetadata: {
      uri: metadataUri,
      customData: '',
    },
  }];

  return { metadataUri, collectionMetadataTimeline };
}
```

## Summary

- **Metadata URIs** are stored on-chain, **content** is hosted externally
- **IPFS** is recommended for permanent, decentralized storage
- **Pin your content** to ensure availability
- **Validate schemas** before uploading
- **Use multiple gateways** for redundancy
- **Optimize images** for different display contexts

This approach ensures your BitBadges metadata is:
- ✅ Permanently accessible
- ✅ Decentralized
- ✅ Compatible with standard tooling
- ✅ Scalable for large collections

For more details, see the [BitBadges Documentation](https://docs.bitbadges.io) or the main [Metadata Guide](https://docs.bitbadges.io/overview/how-it-works/metadata).

