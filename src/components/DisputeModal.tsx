import React, { useState } from 'react';
import { EscrowAgreement, validateArbitrationSplit } from '../lib/escrowClient';
import { X, Scale, AlertCircle } from 'lucide-react';

interface Props {
  escrow: EscrowAgreement;
  isOpen: boolean;
  onClose: () => void;
  onResolve: (sellerAmount: number, buyerAmount: number) => void;
}

export const DisputeModal: React.FC<Props> = ({ escrow, isOpen, onClose, onResolve }) => {
  const [sellerAmount, setSellerAmount] = useState<number>(escrow.totalAmount / 2);
  const [buyerAmount, setBuyerAmount] = useState<number>(escrow.totalAmount / 2);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSellerChange = (val: number) => {
    setSellerAmount(val);
    setBuyerAmount(Number((escrow.totalAmount - val).toFixed(4)));
  };

  const handleBuyerChange = (val: number) => {
    setBuyerAmount(val);
    setSellerAmount(Number((escrow.totalAmount - val).toFixed(4)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateArbitrationSplit(escrow.totalAmount, sellerAmount, buyerAmount);
    if (!validation.valid) {
      setError(validation.error || 'Invalid split calculation.');
      return;
    }
    onResolve(sellerAmount, buyerAmount);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Arbitration Split Resolution</h3>
            <p className="text-xs text-slate-400">Total Escrow Funds: {escrow.totalAmount} {escrow.tokenSymbol}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/50 border border-red-800/50 rounded-xl text-xs text-red-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Release to Seller ({escrow.tokenSymbol})
            </label>
            <input
              type="number"
              step="any"
              value={sellerAmount}
              onChange={(e) => handleSellerChange(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Refund to Buyer ({escrow.tokenSymbol})
            </label>
            <input
              type="number"
              step="any"
              value={buyerAmount}
              onChange={(e) => handleBuyerChange(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-400">
            <span className="font-semibold text-slate-300 block mb-1">Arbitration Summary:</span>
            Seller receives {sellerAmount} {escrow.tokenSymbol} ({((sellerAmount / escrow.totalAmount) * 100).toFixed(0)}%) • Buyer refunded {buyerAmount} {escrow.tokenSymbol} ({((buyerAmount / escrow.totalAmount) * 100).toFixed(0)}%)
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition"
          >
            Execute Settlement Split
          </button>
        </form>
      </div>
    </div>
  );
};
