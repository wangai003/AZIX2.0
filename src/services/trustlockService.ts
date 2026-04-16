/**
 * Azix TrustLock Frontend Service
 * 
 * This service provides methods to interact with the TrustLock backend API.
 * It abstracts the fetch calls and provides typed interfaces for the escrow system.
 */

export interface CreateEscrowInput {
  buyerId: string;
  vendorId: string;
  amount: number;
  currency: string;
  vendorType: 'product' | 'service';
  serviceSubType?: string;
  items: any[];
  milestones?: any[];
}

export interface ReleaseEscrowInput {
  txId: string;
  confirmationMethod: 'dashboard' | 'email_link' | 'auto';
  confirm2FA?: string;
}

export interface OpenDisputeInput {
  txId: string;
  reason: string;
  evidence: { type: string; url: string }[];
  openedBy: 'buyer' | 'vendor';
}

export const trustlockService = {
  /**
   * Create a new escrow transaction
   */
  createEscrow: async (input: CreateEscrowInput) => {
    const response = await fetch('/api/trustlock/create-escrow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error('Failed to create escrow');
    return response.json();
  },

  /**
   * Release funds from escrow to vendor
   */
  releaseEscrow: async (input: ReleaseEscrowInput) => {
    const response = await fetch('/api/trustlock/release-escrow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error('Failed to release escrow');
    return response.json();
  },

  /**
   * Open a dispute for a transaction
   */
  openDispute: async (input: OpenDisputeInput) => {
    const response = await fetch('/api/trustlock/open-dispute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error('Failed to open dispute');
    return response.json();
  },

  /**
   * Process KYC verification for a vendor
   */
  verifyKyc: async (vendorId: string, tier: number, documents: any[], selfieUrl?: string) => {
    const response = await fetch('/api/trustlock/verify-kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vendorId, tier, documents, selfieUrl }),
    });
    if (!response.ok) throw new Error('Failed to verify KYC');
    return response.json();
  },

  /**
   * Process an inbound platform webhook (e.g., from Shopify)
   */
  processWebhook: async (platform: string, signature: string, payload: any) => {
    const response = await fetch('/api/trustlock/process-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform, signature, payload }),
    });
    if (!response.ok) throw new Error('Failed to process webhook');
    return response.json();
  }
};
