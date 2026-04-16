/**
 * Device Fingerprinting for Proof-of-Presence
 * Prevents multi-account farming by creating unique device signatures
 */

export interface DeviceFingerprint {
  fingerprint: string;
  userAgent: string;
  screenResolution: string;
  timezone: string;
  language: string;
  platform: string;
  cores: number;
  memory: number;
  timestamp: number;
}

/**
 * Generate a device fingerprint using available browser APIs
 * This is resistant to simple spoofing but not sophisticated attacks
 */
export async function generateDeviceFingerprint(): Promise<DeviceFingerprint> {
  const components: string[] = [];

  // Screen resolution
  const screenRes = `${screen.width}x${screen.height}x${screen.colorDepth}`;
  components.push(screenRes);

  // Timezone
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  components.push(timezone);

  // Language
  const language = navigator.language || (navigator as any).userLanguage || 'en';
  components.push(language);

  // Platform
  const platform = navigator.platform || 'unknown';
  components.push(platform);

  // Hardware info
  const cores = navigator.hardwareConcurrency || 1;
  components.push(cores.toString());

  // Device memory (if available)
  const memory = (navigator as any).deviceMemory || 0;
  components.push(memory.toString());

  // Canvas fingerprint (basic)
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('Akofa Mining Fingerprint', 2, 2);
      const canvasData = canvas.toDataURL();
      components.push(canvasData.slice(-50)); // Last 50 chars as signature
    }
  } catch (e) {
    components.push('canvas-blocked');
  }

  // Combine into hash-like fingerprint
  const fingerprint = await hashString(components.join('|||'));

  return {
    fingerprint,
    userAgent: navigator.userAgent,
    screenResolution: screenRes,
    timezone,
    language,
    platform,
    cores,
    memory,
    timestamp: Date.now()
  };
}

/**
 * Simple hash function for fingerprinting
 */
async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Store fingerprint locally for session consistency
 */
export function storeFingerprint(fingerprint: string): void {
  try {
    localStorage.setItem('akofa_device_fp', fingerprint);
  } catch (e) {
    console.warn('Could not store fingerprint:', e);
  }
}

/**
 * Retrieve stored fingerprint
 */
export function getStoredFingerprint(): string | null {
  try {
    return localStorage.getItem('akofa_device_fp');
  } catch (e) {
    return null;
  }
}

/**
 * Check if current fingerprint matches stored one
 * This helps detect device/ browser changes
 */
export async function verifyFingerprint(): Promise<boolean> {
  const current = await generateDeviceFingerprint();
  const stored = getStoredFingerprint();

  if (!stored) {
    storeFingerprint(current.fingerprint);
    return true;
  }

  return stored === current.fingerprint;
}

/**
 * Get device confidence score
 * Higher score = more unique/reliable fingerprint
 */
export function getDeviceConfidence(fp: DeviceFingerprint): number {
  let score = 0;

  // Screen resolution available
  if (fp.screenResolution !== '0x0x0') score += 20;

  // Timezone available
  if (fp.timezone && fp.timezone !== 'UTC') score += 15;

  // Platform identifiable
  if (fp.platform && fp.platform !== 'unknown') score += 15;

  // Hardware cores detectable
  if (fp.cores > 1) score += 15;

  // Memory detectable
  if (fp.memory > 0) score += 15;

  // Language consistent
  if (fp.language && fp.language.length > 1) score += 10;

  // Not too old
  const age = Date.now() - fp.timestamp;
  if (age < 86400000) score += 10; // Less than 24 hours old

  return score;
}
