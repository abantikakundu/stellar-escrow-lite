import React from 'react';
import { EscrowAgreement, calculateMilestoneProgress } from '../lib/escrowClient';
import { Clock, Users } from 'lucide-react';

interface Props {
  escrow: EscrowAgreement;
  currentTimeSec: number;
}

export const EscrowDetailsCard: React.FC<Props> = ({ escrow, currentTimeSec }) => {
  const progress = calculateMilestoneProgress(escrow.completedMilestones, escrow.totalMilestones);
  const remainingTime = Math.max(0, escrow.deadlineTimestamp - currentTimeSec);
  const hoursRemaining = Math.floor(remainingTime / 3600);
  const minutesRemaining = Math.floor((remainingTime % 3600) / 60);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-xs text-slate-400 font-medium">Escrow Contract Identifier</span>
          <h2 className="text-lg font-bold text-white font-mono">{escrow.id}</h2>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-400 font-medium">Locked Value</span>
          <div className="text-2xl font-black text-blue-400">
            {escrow.totalAmount.toLocaleString()} <span className="text-sm font-semibold">{escrow.tokenSymbol}</span>
          </div>
        </div>
      </div>

      {/* Counterparties */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold text-slate-300">Buyer</span>
          </div>
          <p className="font-mono text-xs text-slate-200 truncate">{escrow.buyerAddress}</p>
        </div>

        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Users className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-semibold text-slate-300">Seller</span>
          </div>
          <p className="font-mono text-xs text-slate-200 truncate">{escrow.sellerAddress}</p>
        </div>

        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Users className="w-3.5 h-3.5 text-purple-400" />
            <span className="font-semibold text-slate-300">Arbiter</span>
          </div>
          <p className="font-mono text-xs text-slate-200 truncate">{escrow.arbiterAddress}</p>
        </div>
      </div>

      {/* Milestones & Expiry */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-slate-300">Milestone Progress</span>
            <span className="text-xs font-mono text-blue-400">{progress}%</span>
          </div>
          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {escrow.completedMilestones} of {escrow.totalMilestones} deliverables completed
          </span>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-300 block mb-1">Automatic Timeout Lock</span>
            <span className="text-[11px] text-slate-400 font-mono">
              {remainingTime > 0
                ? `${hoursRemaining}h ${minutesRemaining}m remaining`
                : 'Deadline expired — Buyer eligible for full refund'}
            </span>
          </div>
          <div className="p-2.5 bg-slate-900 text-blue-400 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>
    </div>
  );
};
