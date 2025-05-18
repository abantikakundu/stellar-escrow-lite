import React from 'react';
import { EscrowState } from '../lib/escrowClient';
import { CheckCircle2, Clock, AlertTriangle, XCircle, ShieldCheck } from 'lucide-react';

interface Props {
  state: EscrowState;
  completedMilestones: number;
  totalMilestones: number;
}

export const EscrowTimeline: React.FC<Props> = ({ state, completedMilestones, totalMilestones }) => {
  const steps = [
    { key: 'Created', label: '1. Initialized' },
    { key: 'Funded', label: '2. Buyer Funded' },
    { key: 'Milestones', label: `3. Milestones (${completedMilestones}/${totalMilestones})` },
    {
      key: state === 'Refunded' ? 'Refunded' : state === 'Disputed' ? 'Disputed' : 'Released',
      label:
        state === 'Refunded'
          ? '4. Refunded'
          : state === 'Disputed'
          ? '4. Disputed'
          : '4. Funds Released',
    },
  ];

  const getStepStatus = (index: number) => {
    if (state === 'Refunded' && index === 3) return 'refunded';
    if (state === 'Disputed' && index === 3) return 'disputed';
    if (state === 'Released' && index <= 3) return 'completed';

    if (index === 0) return 'completed';
    if (index === 1 && (state === 'Funded' || state === 'Disputed' || state === 'Released' || state === 'Refunded'))
      return 'completed';
    if (index === 2) {
      if (completedMilestones === totalMilestones) return 'completed';
      if (state === 'Funded') return 'current';
      return 'pending';
    }
    if (index === 3) {
      if (state === 'Funded') return 'pending';
      return 'current';
    }
    return 'pending';
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <h3 className="text-sm font-semibold text-slate-300 mb-6 flex items-center space-x-2">
        <ShieldCheck className="w-4 h-4 text-blue-400" />
        <span>Escrow Lifecycle Progress</span>
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {steps.map((step, idx) => {
          const status = getStepStatus(idx);

          return (
            <div
              key={step.key}
              className={`p-4 rounded-xl border flex flex-col justify-between transition ${
                status === 'completed'
                  ? 'bg-blue-950/30 border-blue-500/40 text-blue-300'
                  : status === 'current'
                  ? 'bg-slate-950 border-blue-400 text-white shadow-lg shadow-blue-500/10'
                  : status === 'refunded'
                  ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
                  : status === 'disputed'
                  ? 'bg-red-950/30 border-red-500/40 text-red-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold">{step.label}</span>
                {status === 'completed' && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                {status === 'current' && <Clock className="w-4 h-4 text-blue-400 animate-pulse" />}
                {status === 'disputed' && <AlertTriangle className="w-4 h-4 text-red-400" />}
                {status === 'refunded' && <XCircle className="w-4 h-4 text-amber-400" />}
              </div>
              <span className="text-[11px] font-mono capitalize">
                {status === 'completed'
                  ? 'Completed'
                  : status === 'current'
                  ? 'In Progress'
                  : status === 'refunded'
                  ? 'Funds Refunded'
                  : status === 'disputed'
                  ? 'Dispute Open'
                  : 'Pending'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
