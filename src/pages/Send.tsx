import React, { useState, useEffect } from 'react';
import { useActiveAccount, useSendTransaction, useWalletBalance } from "thirdweb/react";
import { ethereum } from "thirdweb/chains";
import { transfer } from "thirdweb/extensions/erc20";
import { getContract } from "thirdweb";
import { client } from '../thirdwebClient';
import { Send, Search, ArrowRight, Wallet, AlertCircle, CheckCircle2, Loader2, ChevronDown, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { STABLECOINS, SUPPORTED_CHAINS } from '../constants';
import { UsernameService } from '../services/usernameService';

export default function SendPage() {
  const account = useActiveAccount();
  const { mutateAsync: sendTransaction, isPending, error: txError } = useSendTransaction();
  
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedChain, setSelectedChain] = useState(SUPPORTED_CHAINS[0]);
  const [selectedToken, setSelectedToken] = useState<any>(null);
  const [isTokenMenuOpen, setIsTokenMenuOpen] = useState(false);
  const [step, setStep] = useState(1); // 1: Input, 2: Confirm, 3: Success
  const [txHash, setTxHash] = useState('');
  const [inputMode, setInputMode] = useState<'address' | 'username'>('address');
  const [resolvingUsername, setResolvingUsername] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [usernameValidation, setUsernameValidation] = useState<{
    isValidating: boolean;
    isValid: boolean | null;
    error: string | null;
  }>({ isValidating: false, isValid: null, error: null });

  const tokens = STABLECOINS[selectedChain.id as keyof typeof STABLECOINS] || [];

  useEffect(() => {
    if (tokens.length > 0) {
      setSelectedToken(tokens[0]);
    } else {
      setSelectedToken({ symbol: selectedChain.nativeCurrency?.symbol || 'ETH', address: null });
    }
  }, [selectedChain]);

  const { data: balance } = useWalletBalance({
    client,
    chain: selectedChain,
    address: account?.address,
    tokenAddress: selectedToken?.address,
  });

  // Username validation effect
  useEffect(() => {
    if (inputMode !== 'username' || !recipient.trim()) {
      setUsernameValidation({ isValidating: false, isValid: null, error: null });
      return;
    }

    const validateUsername = async () => {
      setUsernameValidation({ isValidating: true, isValid: null, error: null });
      
      const trimmedUsername = recipient.trim();
      
      // First check format
      if (!UsernameService.isValidUsernameFormat(trimmedUsername)) {
        setUsernameValidation({
          isValidating: false,
          isValid: false,
          error: 'Invalid username format. Use base name + 4 digits (e.g., john1234)'
        });
        return;
      }
      
      try {
        const result = await UsernameService.resolveUsername(trimmedUsername);
        setUsernameValidation({
          isValidating: false,
          isValid: result.success,
          error: result.success ? null : result.error || 'Username not found in our system'
        });
      } catch (err) {
        setUsernameValidation({
          isValidating: false,
          isValid: false,
          error: 'Failed to validate username'
        });
      }
    };

    const timeoutId = setTimeout(validateUsername, 500); // Debounce validation
    return () => clearTimeout(timeoutId);
  }, [recipient, inputMode]);

  const handleNext = async () => {
    if (!recipient || !amount) return;

    // If using username mode, validate it first
    if (inputMode === 'username') {
      if (usernameValidation.isValidating) {
        return; // Still validating
      }
      
      if (!usernameValidation.isValid) {
        return; // Invalid username
      }

      // Double-check format and existence before proceeding
      const trimmedUsername = recipient.trim();
      if (!UsernameService.isValidUsernameFormat(trimmedUsername)) {
        setUsernameValidation({
          isValidating: false,
          isValid: false,
          error: 'Invalid username format. Use base name + 4 digits (e.g., john1234)'
        });
        return;
      }

      // Resolve username to address
      setResolvingUsername(true);
      try {
        const result = await UsernameService.resolveUsername(trimmedUsername);
        if (!result.success) {
          setUsernameValidation({
            isValidating: false,
            isValid: false,
            error: result.error || 'Username not found. Please check and verify the username.'
          });
          setResolvingUsername(false);
          return;
        }
        setResolvedAddress(result.address!);
      } catch (err) {
        setUsernameValidation({
          isValidating: false,
          isValid: false,
          error: 'Failed to resolve username. Please try again.'
        });
        setResolvingUsername(false);
        return;
      }
      setResolvingUsername(false);
    } else {
      setResolvedAddress(recipient);
    }

    setStep(2);
  };

  const handleSend = async () => {
    if (!account || !selectedToken || !resolvedAddress) return;
    
    try {
      let transaction;
      
      if (selectedToken.address) {
        // ERC20 Transfer
        transaction = transfer({
          contract: getContract({ 
            client, 
            chain: selectedChain, 
            address: selectedToken.address 
          }),
          to: resolvedAddress,
          amount: amount,
        });
      } else {
        // Native Transfer
        transaction = {
          client,
          chain: selectedChain,
          to: resolvedAddress,
          value: BigInt(Math.floor(parseFloat(amount) * 10**18)), // Simplified native transfer
        };
      }
      
      const result = await sendTransaction(transaction as any);
      setTxHash(result.transactionHash);
      setStep(3);
    } catch (e) {
      console.error(e);
    }
  };

  if (!account) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Send Crypto</h1>
        <p className="text-slate-600">Transfer assets to any wallet address across multiple chains.</p>
      </div>

      <div className="bg-white/50 border border-slate-200 rounded-[2.5rem] p-8 md:p-10 backdrop-blur-xl">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500 uppercase ml-1">Network</label>
                  <select 
                    value={selectedChain.id}
                    onChange={(e) => setSelectedChain(SUPPORTED_CHAINS.find(c => c.id === Number(e.target.value)) || SUPPORTED_CHAINS[0])}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-[color:var(--azix-green)] transition-all"
                  >
                    {SUPPORTED_CHAINS.map(chain => (
                      <option key={chain.id} value={chain.id}>{chain.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500 uppercase ml-1">Asset</label>
                  <div className="relative">
                    <button 
                      onClick={() => setIsTokenMenuOpen(!isTokenMenuOpen)}
                      className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none hover:border-slate-300 transition-all"
                    >
                      <span className="font-bold">{selectedToken?.symbol}</span>
                      <ChevronDown size={16} className="text-slate-500" />
                    </button>
                    
                    <AnimatePresence>
                      {isTokenMenuOpen && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setIsTokenMenuOpen(false)} />
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 5 }}
                            className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden"
                          >
                            <div className="p-1">
                              <button 
                                onClick={() => { setSelectedToken({ symbol: selectedChain.nativeCurrency?.symbol || 'ETH', address: null }); setIsTokenMenuOpen(false); }}
                                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                              >
                                {selectedChain.nativeCurrency?.symbol || 'ETH'} (Native)
                              </button>
                              {tokens.map(token => (
                                <button 
                                  key={token.address}
                                  onClick={() => { setSelectedToken(token); setIsTokenMenuOpen(false); }}
                                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                                >
                                  {token.symbol}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-600 ml-1">
                    {inputMode === 'address' ? 'Recipient Address' : 'Recipient Username'}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInputMode('address');
                        setRecipient('');
                        setResolvedAddress(null);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        inputMode === 'address'
                          ? 'bg-[color:var(--azix-green)] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Wallet size={12} className="inline mr-1" />
                      Address
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInputMode('username');
                        setRecipient('');
                        setResolvedAddress(null);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        inputMode === 'username'
                          ? 'bg-[color:var(--azix-green)] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <User size={12} className="inline mr-1" />
                      Username
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    {inputMode === 'address' ? (
                      <Search size={20} className="text-slate-500" />
                    ) : (
                      <User size={20} className="text-slate-500" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder={
                      inputMode === 'address'
                        ? "Enter wallet address or ENS"
                        : "Enter recipient's username (e.g., john1234)"
                    }
                    className="block w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[color:var(--azix-green)] focus:border-transparent transition-all outline-none"
                  />
                </div>
                {inputMode === 'username' && recipient && (
                  <p className="text-xs text-slate-500 ml-1">
                    Username format: base name + 4 random digits (e.g., john1234)
                  </p>
                )}
                
                {/* Username validation status */}
                {inputMode === 'username' && recipient && (
                  <div className="flex items-center gap-2 ml-1">
                    {usernameValidation.isValidating ? (
                      <>
                        <Loader2 size={16} className="text-slate-400 animate-spin" />
                        <span className="text-sm text-slate-500">Validating username...</span>
                      </>
                    ) : usernameValidation.isValid === true ? (
                      <>
                        <CheckCircle2 size={16} className="text-green-500" />
                        <span className="text-sm text-green-600">Username found and valid</span>
                      </>
                    ) : usernameValidation.isValid === false ? (
                      <>
                        <AlertCircle size={16} className="text-red-500" />
                        <span className="text-sm text-red-600">{usernameValidation.error}</span>
                      </>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <label className="block text-sm font-medium text-slate-600 ml-1">Amount</label>
                <div className="relative">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="block w-full px-4 py-6 bg-white border border-slate-200 rounded-2xl text-4xl font-bold focus:ring-2 focus:ring-[color:var(--azix-green)] focus:border-transparent transition-all outline-none"
                  />
                  <div className="absolute inset-y-0 right-4 flex items-center">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-xl">
                      <span className="font-bold">{selectedToken?.symbol}</span>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between text-sm px-1">
                  <span className="text-slate-500">Balance: {balance?.displayValue.slice(0, 8)} {selectedToken?.symbol}</span>
                  <button onClick={() => setAmount(balance?.displayValue || '0')} className="text-[color:var(--azix-green)] font-medium hover:underline">Max</button>
                </div>
              </div>

              <button
                onClick={handleNext}
                disabled={
                  !recipient || 
                  !amount || 
                  parseFloat(amount) <= 0 || 
                  resolvingUsername ||
                  (inputMode === 'username' && usernameValidation.isValid === false) ||
                  (inputMode === 'username' && usernameValidation.isValidating)
                }
                className="w-full py-4 bg-[color:var(--azix-green)] hover:bg-[color:var(--azix-green-dark)] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2"
              >
                {resolvingUsername ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Resolving Username...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-6">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Sending</span>
                  <span className="text-xl font-bold">{amount} {selectedToken?.symbol}</span>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-slate-500">To</span>
                  <div className="text-right max-w-[200px]">
                    {inputMode === 'username' && resolvedAddress !== recipient ? (
                      <>
                        <div className="font-medium text-sm">{recipient}</div>
                        <div className="font-mono text-xs text-slate-500 break-all">{resolvedAddress}</div>
                      </>
                    ) : (
                      <span className="font-mono text-sm break-all">{recipient}</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Network</span>
                  <span className="text-slate-700">{selectedChain.name}</span>
                </div>
                {txError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-xs flex items-center gap-2">
                    <AlertCircle size={14} />
                    {txError.message.slice(0, 100)}...
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(1)}
                  disabled={isPending}
                  className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl font-bold transition-all disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  onClick={handleSend}
                  disabled={isPending}
                  className="flex-[2] py-4 bg-[color:var(--azix-green)] hover:bg-[color:var(--azix-green-dark)] text-white rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      Confirming...
                    </>
                  ) : (
                    'Confirm & Send'
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6 py-10"
            >
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <CheckCircle2 size={48} />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Transaction Sent!</h2>
                <p className="text-slate-600">Your {amount} {selectedToken?.symbol} is on its way.</p>
                {txHash && (
                  <a 
                    href={`${selectedChain.blockExplorers?.[0]?.url}/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[color:var(--azix-green)] text-sm hover:underline mt-2"
                  >
                    View on Explorer
                    <ArrowRight size={14} />
                  </a>
                )}
              </div>
              <button
                onClick={() => { setStep(1); setRecipient(''); setAmount(''); setTxHash(''); }}
                className="w-full py-4 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl font-bold transition-all"
              >
                Make another transfer
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
