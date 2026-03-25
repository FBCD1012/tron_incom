import { ArrowRight, Wallet, QrCode, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--bg)] py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        {/* Hero */}
        <div className="text-center mb-10 sm:mb-12">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[0_8px_24px_rgba(67,44,22,0.08)] flex items-center justify-center">
            <Zap className="w-10 h-10 text-[var(--primary)]" />
          </div>
          <h1 className="text-4xl font-semibold text-[var(--text)] mb-3 tracking-wide">TronPay</h1>
          <p className="text-[var(--muted)] text-lg">波场支付解决方案</p>
        </div>

        {/* Features */}
        <div className="grid gap-3 sm:grid-cols-3 mb-8">
          <Link to="/merchant" className="block">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 transition-all hover:bg-[var(--surface-elevated)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-[var(--primary)]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-[var(--text)] font-medium mb-0.5">商户中心</h3>
                  <p className="text-[var(--muted)] text-sm">创建钱包，生成收款码</p>
                </div>
                <ArrowRight className="w-5 h-5 text-[var(--muted)]" />
              </div>
            </div>
          </Link>

          <Link to="/merchant" className="block">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 transition-all hover:bg-[var(--surface-elevated)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center">
                  <QrCode className="w-6 h-6 text-[var(--accent)]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-[var(--text)] font-medium mb-0.5">合约支付</h3>
                  <p className="text-[var(--muted)] text-sm">用户扫码支付</p>
                </div>
                <ArrowRight className="w-5 h-5 text-[var(--muted)]" />
              </div>
            </div>
          </Link>

          <Link to="/withdraw" className="block">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 transition-all hover:bg-[var(--surface-elevated)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center">
                  <Shield className="w-6 h-6 text-[var(--warning)]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-[var(--text)] font-medium mb-0.5">资金提现</h3>
                  <p className="text-[var(--muted)] text-sm">从合约提取资金</p>
                </div>
                <ArrowRight className="w-5 h-5 text-[var(--muted)]" />
              </div>
            </div>
          </Link>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
          <Link to="/merchant">
            <Button className="w-full h-14 font-medium rounded-xl">
              <Wallet className="w-5 h-5 mr-2" />
              商户入口
            </Button>
          </Link>
          <Link to="/withdraw">
            <Button variant="outline" className="w-full h-14 font-medium rounded-xl">
              <Shield className="w-5 h-5 mr-2" />
              提现
            </Button>
          </Link>
        </div>

        {/* Footer */}
        <div className="mt-14 text-center">
          <p className="text-[var(--muted)] text-xs">基于 Tron 区块链</p>
        </div>
      </div>
    </div>
  );
}
