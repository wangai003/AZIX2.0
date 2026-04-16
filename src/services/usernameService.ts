import { supabase } from '../supabase';

export interface UsernameResolutionResult {
  success: boolean;
  address?: string;
  error?: string;
}

/**
 * Service for resolving usernames to wallet addresses
 */
export class UsernameService {
  /**
   * Resolve a username to a wallet address
   * @param username The username to resolve (e.g., "john1234")
   * @returns Promise<UsernameResolutionResult>
   */
  static async resolveUsername(username: string): Promise<UsernameResolutionResult> {
    try {
      if (!username || username.trim().length === 0) {
        return { success: false, error: 'Username is required' };
      }

      const { data, error } = await supabase
        .from('users')
        .select('address')
        .eq('display_name', username.trim())
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // No rows returned
          return { success: false, error: 'Username not found' };
        }
        console.error('Error resolving username:', error);
        return { success: false, error: 'Failed to resolve username' };
      }

      if (!data?.address) {
        return { success: false, error: 'User has no wallet address' };
      }

      return { success: true, address: data.address };
    } catch (err) {
      console.error('Username resolution error:', err);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  /**
   * Check if a username is available
   * @param username The username to check
   * @returns Promise<boolean> true if available, false if taken
   */
  static async isUsernameAvailable(username: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('uid')
        .eq('display_name', username.trim())
        .single();

      if (error && error.code === 'PGRST116') {
        return true; // Username is available
      }

      return !data; // If data exists, username is taken
    } catch (err) {
      console.error('Username availability check error:', err);
      return false; // Assume taken on error
    }
  }

  /**
   * Validate username format (base name + 4 digits)
   * @param username The username to validate
   * @returns boolean true if format is valid
   */
  static isValidUsernameFormat(username: string): boolean {
    // Username should be base name + exactly 4 digits at the end
    const usernameRegex = /^[a-zA-Z][a-zA-Z0-9]*\d{4}$/;
    return usernameRegex.test(username.trim());
  }
}