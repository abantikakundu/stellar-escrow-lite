import React from 'react';
import { EscrowAgreement, UserRole } from '../lib/escrowClient';
import { Send, CheckCircle2, RefreshCw, AlertTriangle, ArrowRight } from 'lucide-react';

interface Props {
  escrow: EscrowAgreement;
  role: UserRole;
  isExpired: boolean;
  onDeposit: () => void;
  onCompleteMilestone: () => void;
  onRelease: () => void;
  onRefund: () => void;
  onRaiseDispute: () => void;
  onOpenResolveModal: () => void;
}

export const RoleActions: React.FC<Props> = ({
  escrow,
  role,
  isExpired,
  onDeposit,
  onCompleteMilestone,
  onRelease,
  onRefund,
  onRaiseDispute,
  onOpenResolveModal,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">
          Active Role Actions ({role.toUpperCase()})
        </h3>
        <span className="text-xs text-slate-400 font-mono">Status: {escrow.state}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Buyer Actions */}
        {role === 'buyer' && (
          <>
            {escrow.state === 'Created' && (
              <button
                onClick={onDeposit}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition shadow-lg shadow-blue-500/10"
              >
                <Send className="w-4 h-4" />
                <span>Deposit {escrow.totalAmount} {escrow.tokenSymbol}</span>
              </button>
            )}

            {escrow.state === 'Funded' && (
              <>
                <button
                  onClick={onRelease}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition shadow-lg shadow-emerald-500/10"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Release Funds to Seller</span>
                </button>

                <button
                  onClick={onRaiseDispute}
                  className="px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-xl text-xs font-semibold flex items-center space-x-2 transition"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Raise Dispute</span>
                </button>

                {isExpired && (
                  <button
                    onClick={onRefund}
                    className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Claim Timeout Refund</span>
                  </button>
                )}
              </>
            )}
          </>
        )}

        {/* Seller Actions */}
        {role === 'seller' && (
          <>
            {escrow.state === 'Funded' && (
              <>
                <button
                  onClick={onCompleteMilestone}
                  disabled={escrow.completedMilestones >= escrow.totalMilestones}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Mark Milestone {escrow.completedMilestones + 1} Complete
                  </span>
                </button>

                <button
                  onClick={onRefund}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold flex items-center space-x-2 transition"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Issue Voluntary Refund to Buyer</span>
                </button>

                <button
                  onClick={onRaiseDispute}
                  className="px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-xl text-xs font-semibold flex items-center space-x-2 transition"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Raise Dispute</span>
                </button>
              </>
            )}
          </>
        )}

        {/* Arbiter Actions */}
        {role === 'arbiter' && (
          <>
            {escrow.state === 'Disputed' ? (
              <button
                onClick={onOpenResolveModal}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition shadow-lg shadow-purple-500/10"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Arbitrate & Resolve Dispute Split</span>
              </button>
            ) : (
              <p className="text-xs text-slate-500 italic">
                No arbitration needed unless either buyer or seller raises an active dispute.
              </p>
            )}
          </>
        )}

        {(escrow.state === 'Released' || escrow.state === 'Refunded') && (
          <div className="text-xs text-slate-400 italic">
            This escrow has concluded and settlement was finalized on-chain.
          </div>
        )}
      </div>
    </div>
  );
};
