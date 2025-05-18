import { useState, useEffect } from 'react';
import { EscrowAgreement, UserRole, isDeadlineExpired } from './lib/escrowClient';
import { EscrowTimeline } from './components/EscrowTimeline';
import { EscrowDetailsCard } from './components/EscrowDetailsCard';
import { RoleActions } from './components/RoleActions';
import { DisputeModal } from './components/DisputeModal';
import { ShieldCheck, UserCheck, Github } from 'lucide-react';

export function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('buyer');
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(Math.floor(Date.now() / 1000));
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);

  const [escrow, setEscrow] = useState<EscrowAgreement>({
    id: 'ESCROW-2026-XLM-8892',
    contractAddress: 'CC7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UESCROW',
    buyerAddress: 'GB6NVEN5HSUBKMYCE5ZOWSK5RGEInsightsM7M3TXM23DUSL4PZ3F',
    sellerAddress: 'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVTHZ',
    arbiterAddress: 'GC3KLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UGB6NVEN5HSUBKM',
    tokenSymbol: 'XLM',
    totalAmount: 1500,
    deadlineTimestamp: Math.floor(Date.now() / 1000) + 86400 * 3, // 3 days in future
    state: 'Created',
    totalMilestones: 3,
    completedMilestones: 0,
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTimeSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const isExpired = isDeadlineExpired(escrow.deadlineTimestamp, currentTimeSec);

  const handleDeposit = () => {
    setEscrow((prev) => ({ ...prev, state: 'Funded' }));
  };

  const handleCompleteMilestone = () => {
    setEscrow((prev) => ({
      ...prev,
      completedMilestones: Math.min(prev.totalMilestones, prev.completedMilestones + 1),
    }));
  };

  const handleRelease = () => {
    setEscrow((prev) => ({ ...prev, state: 'Released' }));
  };

  const handleRefund = () => {
    setEscrow((prev) => ({ ...prev, state: 'Refunded' }));
  };

  const handleRaiseDispute = () => {
    setEscrow((prev) => ({ ...prev, state: 'Disputed' }));
  };

  const handleResolveDispute = (sellerAmount: number, buyerAmount: number) => {
    setEscrow((prev) => ({
      ...prev,
      state: 'Released',
      settlementSplit: { sellerAmount, buyerAmount },
    }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base text-white tracking-tight">Stellar Escrow Lite</span>
              <span className="ml-2 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Soroban Escrow
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <a
              href="https://github.com/abantikakundu/stellar-escrow-lite"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white transition flex items-center space-x-1.5 text-xs"
            >
              <Github className="w-4 h-4" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-6">
        {/* Role Switcher */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <UserCheck className="w-5 h-5 text-blue-400" />
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                Simulated Persona View
              </span>
              <span className="text-sm font-bold text-white capitalize">{currentRole} View</span>
            </div>
          </div>

          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setCurrentRole('buyer')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                currentRole === 'buyer'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Buyer
            </button>
            <button
              onClick={() => setCurrentRole('seller')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                currentRole === 'seller'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Seller
            </button>
            <button
              onClick={() => setCurrentRole('arbiter')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                currentRole === 'arbiter'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Neutral Arbiter
            </button>
          </div>
        </div>

        <EscrowTimeline
          state={escrow.state}
          completedMilestones={escrow.completedMilestones}
          totalMilestones={escrow.totalMilestones}
        />

        <EscrowDetailsCard
          escrow={escrow}
          currentTimeSec={currentTimeSec}
        />

        <RoleActions
          escrow={escrow}
          role={currentRole}
          isExpired={isExpired}
          onDeposit={handleDeposit}
          onCompleteMilestone={handleCompleteMilestone}
          onRelease={handleRelease}
          onRefund={handleRefund}
          onRaiseDispute={handleRaiseDispute}
          onOpenResolveModal={() => setIsDisputeModalOpen(true)}
        />

        <DisputeModal
          escrow={escrow}
          isOpen={isDisputeModalOpen}
          onClose={() => setIsDisputeModalOpen(false)}
          onResolve={handleResolveDispute}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <p>Stellar Escrow Lite • Soroban Milestone Protocol • Open-source MIT</p>
      </footer>
    </div>
  );
}

export default App;
