const COINGECKO_API = 'https://api.coingecko.org/api/v3';

export async function getTokenPrice(tokenId: string = 'ethereum'): Promise<number> {
  try {
    // Mapping chain names/ids to CoinGecko IDs
    const idMap: Record<string, string> = {
      'ethereum': 'ethereum',
      'polygon': 'matic-network',
      'base': 'ethereum', 
      'arbitrum': 'ethereum',
      'optimism': 'ethereum',
      'abstract': 'ethereum',
    };

    const cgId = idMap[tokenId.toLowerCase()] || tokenId;
    
    // Use a try-catch for the fetch itself to handle network errors
    const response = await fetch(`${COINGECKO_API}/simple/price?ids=${cgId}&vs_currencies=usd`).catch(() => null);
    
    if (!response || !response.ok) {
      return 2500; 
    }
    
    const data = await response.json();
    return data[cgId]?.usd || 2500;
  } catch (error) {
    return 2500;
  }
}
