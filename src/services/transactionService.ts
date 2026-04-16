import { Chain } from "thirdweb";

export interface Transaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timeStamp: string;
  blockNumber: string;
  tokenSymbol?: string;
  tokenDecimal?: string;
  type: 'send' | 'receive' | 'buy' | 'payment';
  status: 'completed' | 'pending' | 'failed';
}

const EXPLORER_API_URLS: Record<number, string> = {
  1: "https://api.etherscan.io/api",
  137: "https://api.polygonscan.com/api",
  8453: "https://api.basescan.org/api",
  42161: "https://api.arbiscan.io/api",
  10: "https://api-optimistic.etherscan.io/api",
};

// Note: In a production app, these should be in environment variables
// For this demo, we'll try to fetch without keys (most explorers allow limited unauthenticated requests)
export async function fetchTransactionHistory(address: string, chain: Chain): Promise<Transaction[]> {
  const apiUrl = EXPLORER_API_URLS[chain.id];
  if (!apiUrl) return [];

  try {
    // Fetch native transactions
    const response = await fetch(
      `${apiUrl}?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&sort=desc&offset=20`
    );
    const data = await response.json();

    if (data.status !== "1" || !Array.isArray(data.result)) {
      console.warn("Failed to fetch transactions from explorer:", data.message);
      return [];
    }

    return data.result.map((tx: any) => ({
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      value: tx.value,
      timeStamp: tx.timeStamp,
      blockNumber: tx.blockNumber,
      type: tx.from.toLowerCase() === address.toLowerCase() ? 'send' : 'receive',
      status: tx.isError === "0" ? 'completed' : 'failed',
    }));
  } catch (error) {
    console.error("Error fetching transaction history:", error);
    return [];
  }
}

export async function fetchTokenHistory(address: string, chain: Chain): Promise<Transaction[]> {
  const apiUrl = EXPLORER_API_URLS[chain.id];
  if (!apiUrl) return [];

  try {
    // Fetch ERC20 token transfers
    const response = await fetch(
      `${apiUrl}?module=account&action=tokentx&address=${address}&startblock=0&endblock=99999999&sort=desc&offset=20`
    );
    const data = await response.json();

    if (data.status !== "1" || !Array.isArray(data.result)) {
      return [];
    }

    return data.result.map((tx: any) => ({
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      value: tx.value,
      timeStamp: tx.timeStamp,
      blockNumber: tx.blockNumber,
      tokenSymbol: tx.tokenSymbol,
      tokenDecimal: tx.tokenDecimal,
      type: tx.from.toLowerCase() === address.toLowerCase() ? 'send' : 'receive',
      status: 'completed',
    }));
  } catch (error) {
    console.error("Error fetching token history:", error);
    return [];
  }
}

export async function fetchAllHistory(address: string, chains: Chain[]): Promise<any[]> {
  const allTxPromises = chains.map(async (chain) => {
    const [nativeTxs, tokenTxs] = await Promise.all([
      fetchTransactionHistory(address, chain),
      fetchTokenHistory(address, chain),
    ]);
    
    // Add chain info to each transaction
    return [...nativeTxs, ...tokenTxs].map(tx => ({
      ...tx,
      chainName: chain.name,
      explorerUrl: chain.blockExplorers?.[0]?.url,
      nativeSymbol: chain.nativeCurrency?.symbol || 'ETH'
    }));
  });

  const results = await Promise.all(allTxPromises);
  const flattened = results.flat();

  // Sort by timestamp descending
  return flattened.sort((a, b) => parseInt(b.timeStamp) - parseInt(a.timeStamp));
}

export function formatTxValue(value: string, decimals: number = 18): string {
  const val = parseFloat(value) / Math.pow(10, decimals);
  if (val === 0) return "0.00";
  if (val < 0.0001) return val.toFixed(8);
  if (val < 1) return val.toFixed(4);
  return val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
