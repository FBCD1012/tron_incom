import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { OPTIMIZED_VAULT_ADDRESS, USDT_ADDRESS, COMPANY_WALLET } from '@/contracts/config';
import { Wallet, QrCode, ExternalLink, Copy, Eye, EyeOff, Shield, Zap, RefreshCw } from 'lucide-react';

export default function Merchant() {
  const [merchantAddr, setMerchantAddr] = useState('');
  const [amount, setAmount] = useState('10');
  const [orderId, setOrderId] = useState(`ORD-${Date.now()}`);
  const [generatedLink, setGeneratedLink] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [merchantPrivateKey, setMerchantPrivateKey] = useState('');
  const [showPrivateKey, setShowPrivateKey] = useState(false);

  const createMerchantWallet = useCallback(async () => {
    setCreating(true);
    setCreateError('');
    try {
      const res = await fetch('/api/merchants', { method: 'POST' });
      if (!res.ok) throw new Error('create_failed');
      const data = await res.json();
      setMerchantId(data.merchantId || '');
      setMerchantAddr(data.address || '');
      setMerchantPrivateKey(data.privateKey || '');
    } catch {
      setCreateError('创建商户钱包失败');
    } finally {
      setCreating(false);
    }
  }, []);

  useEffect(() => { createMerchantWallet(); }, [createMerchantWallet]);

  const handleGenerateLink = () => {
    if (!amount) return;
    setGeneratedLink(COMPANY_WALLET);
  };

  const copyToClipboard = (text: string) => navigator.clipboard.writeText(text);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--bg)] py-8 sm:py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center">
            <Wallet className="w-8 h-8 text-[var(--primary)]" />
          </div>
          <h1 className="text-2xl font-semibold text-[var(--text)] mb-1">商户中心</h1>
          <p className="text-[var(--muted)] text-sm">管理收款</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Button
            onClick={() => window.location.href = '/withdraw'}
            className="h-14 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-medium rounded-xl"
          >
            <Zap className="w-5 h-5 mr-2" />
            提现
          </Button>
          <Button
            onClick={handleGenerateLink}
            disabled={!amount}
            variant="outline"
            className="h-14 bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-elevated)] text-[var(--text)] rounded-xl"
          >
            <QrCode className="w-5 h-5 mr-2" />
            付款码
          </Button>
        </div>

        {/* Wallet Card */}
        <Card className="bg-[var(--surface)] border-[var(--border)] mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-[var(--text)] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[var(--primary)]" />
              商户钱包
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {merchantAddr && (
              <div className="bg-[var(--surface-elevated)] rounded-lg p-3">
                <div className="text-[var(--muted)] text-xs mb-1">钱包地址</div>
                <div className="font-mono text-sm text-[var(--text)] break-all">{merchantAddr}</div>
              </div>
            )}

            {merchantId && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--muted)]">商户ID</span>
                <span className="text-[var(--text)] font-mono">{merchantId.slice(0, 8)}...</span>
              </div>
            )}

            {createError && <div className="text-[var(--danger)] text-sm bg-[var(--accent-soft)] rounded-lg p-3">{createError}</div>}

            {merchantPrivateKey && (
              <div className="bg-[var(--surface-elevated)] rounded-lg p-3 border border-[var(--border)]">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[var(--warning)]">
                    <Shield className="w-4 h-4" />
                    <span className="text-xs">私钥 (仅一次)</span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setShowPrivateKey(!showPrivateKey)} className="text-[var(--muted)]">
                    {showPrivateKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
                {showPrivateKey && <div className="font-mono text-xs text-[var(--warning)] break-all mb-2">{merchantPrivateKey}</div>}
                <Button size="sm" variant="outline" onClick={() => copyToClipboard(merchantPrivateKey)} className="w-full border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]">
                  <Copy className="w-4 h-4 mr-2" />
                  复制私钥
                </Button>
              </div>
            )}

            <Button onClick={createMerchantWallet} disabled={creating} variant="outline" className="w-full border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]">
              <RefreshCw className={`w-4 h-4 mr-2 ${creating ? 'animate-spin' : ''}`} />
              {creating ? '创建中...' : '创建钱包'}
            </Button>
          </CardContent>
        </Card>

        {/* Payment Form */}
        <Card className="bg-[var(--surface)] border-[var(--border)] mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-[var(--text)] flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[var(--accent)]" />
              收款设置
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-[var(--muted)] text-xs mb-2 block">收款地址</label>
              <Input
                value={merchantAddr}
                onChange={(e) => setMerchantAddr(e.target.value)}
                placeholder="钱包地址"
                className="bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text)]"
              />
            </div>

            <div>
              <label className="text-[var(--muted)] text-xs mb-2 block">金额 (USDT)</label>
              <Input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                type="number"
                placeholder="0.00"
                className="bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text)] text-lg font-semibold"
              />
            </div>

            <div>
              <label className="text-[var(--muted)] text-xs mb-2 block">订单号</label>
              <Input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text)]"
              />
            </div>

            <div className="bg-[var(--accent-soft)] border border-[var(--accent)]/25 rounded-lg p-3">
              <p className="text-[var(--accent)] text-xs">
                <Zap className="w-3 h-3 inline mr-1" />
                首次需 Approve，后续每次 1 次交易
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Pay Button */}
        <Button
          onClick={() => {
            if (!merchantAddr || !amount || !OPTIMIZED_VAULT_ADDRESS) return;
            const origin = window.location.origin;
            const params = new URLSearchParams({
              merchant: merchantAddr, amount, orderId, token: USDT_ADDRESS,
              relay: OPTIMIZED_VAULT_ADDRESS, auto: '1',
              returnUrl: `${origin}/result?orderId=${orderId}&status=success&txId={txId}&amount=${amount}`
            });
            window.location.href = `${origin}/pay?${params}`;
          }}
          disabled={!merchantAddr || !amount || !OPTIMIZED_VAULT_ADDRESS}
          className="w-full h-14 bg-[var(--accent)] hover:bg-[var(--accent)]/90 disabled:bg-[var(--bg-muted)] disabled:text-[var(--muted)] text-white font-medium rounded-xl mb-4"
        >
          <ExternalLink className="w-5 h-5 mr-2" />
          打开支付页面
        </Button>

        {/* QR Code */}
        {generatedLink && (
          <Card className="bg-[var(--surface)] border-[var(--border)] overflow-hidden">
            <CardContent className="p-6">
              <div className="text-center mb-4">
                <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-[var(--surface-elevated)] flex items-center justify-center">
                  <QrCode className="w-6 h-6 text-[var(--warning)]" />
                </div>
                <h3 className="text-[var(--text)] font-medium">付款码</h3>
                <p className="text-[var(--muted)] text-xs mt-1">扫码向公司转账</p>
              </div>

              <div className="flex justify-center mb-4">
                <div className="p-4 bg-white rounded-2xl">
                  <QRCodeSVG value={generatedLink} size={160} />
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between bg-[var(--surface-elevated)] rounded-lg p-3">
                  <span className="text-[var(--muted)] text-xs">收款地址</span>
                  <button onClick={() => copyToClipboard(COMPANY_WALLET)} className="text-[var(--text)] text-xs flex items-center gap-1">
                    {COMPANY_WALLET.slice(0, 6)}...{COMPANY_WALLET.slice(-4)}
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between bg-[var(--surface-elevated)] rounded-lg p-3">
                  <span className="text-[var(--muted)] text-xs">金额</span>
                  <button onClick={() => copyToClipboard(amount)} className="text-[var(--primary)] font-bold flex items-center gap-1">
                    {amount} USDT
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={() => copyToClipboard(COMPANY_WALLET)} variant="outline" className="flex-1 border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]">
                  <Copy className="w-4 h-4 mr-2" />
                  复制地址
                </Button>
                <Button onClick={() => copyToClipboard(amount)} variant="outline" className="flex-1 border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]">
                  <Copy className="w-4 h-4 mr-2" />
                  复制金额
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
