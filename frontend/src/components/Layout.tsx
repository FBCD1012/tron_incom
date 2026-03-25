import { Outlet, Link } from 'react-router-dom';
import { useTron } from '@/hooks/useTron';
import { Button } from '@/components/ui/button';
import { tronLinkOpenDappUrl } from '@/lib/tronlink';
import { Wallet, Zap } from 'lucide-react';

export default function Layout() {
  const { address, connect, disconnect, connected, networkName, connectError, hasEvmWallet } = useTron();

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="bg-[color:rgba(255,255,255,0.9)] border-b border-[var(--border)] backdrop-blur sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center">
              <Zap className="w-4 h-4 text-[var(--primary)]" />
            </div>
            <span className="text-base font-semibold text-[var(--text)] tracking-wide">TronPay</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link to="/merchant" className="text-sm text-[var(--muted)] hover:text-[var(--text)] transition-colors">
              商户
            </Link>

            {connected && (
              <div className="text-[10px] bg-[var(--surface-elevated)] px-2 py-1 rounded text-[var(--muted)]">
                {networkName}
              </div>
            )}

            {connected ? (
              <div className="flex items-center gap-2">
                <div className="text-xs bg-[var(--surface-elevated)] border border-[var(--border)] px-3 py-1.5 rounded font-mono text-[var(--muted)]">
                  {address?.slice(0, 6)}...{address?.slice(-4)}
                </div>
                <Button size="sm" variant="outline" onClick={disconnect} className="text-[var(--muted)] hover:text-[var(--text)]">
                  断开
                </Button>
              </div>
            ) : (
              <Button size="sm" onClick={connect}>
                <Wallet className="w-4 h-4 mr-1" />
                连接
              </Button>
            )}
          </div>
        </div>
      </header>

      {!connected && (connectError || hasEvmWallet) && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-4">
          <div className="text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] rounded-lg p-3">
            {hasEvmWallet && !window.tronLink && (
              <div className="flex items-center justify-between gap-3">
                <div>检测到 EVM 钱包，请使用 TronLink</div>
                <a href={tronLinkOpenDappUrl(window.location.href)}>
                  <Button size="sm" variant="outline" className="text-[var(--muted)]">
                    打开钱包
                  </Button>
                </a>
              </div>
            )}
            {connectError && <div className="mt-1">钱包错误: {connectError}</div>}
          </div>
        </div>
      )}

      <main className="px-4 sm:px-6 pb-12">
        <Outlet />
      </main>
    </div>
  );
}
