import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useTron } from '@/hooks/useTron';
import { OPTIMIZED_VAULT_ABI, USDT_ADDRESS, COMPANY_WALLET, DEV_COMPANY_WALLET, OPTIMIZED_VAULT_ADDRESS, CONTRACT_ADDRESS } from '@/contracts/config';
import { Loader2, CheckCircle2, AlertCircle, Wallet, RefreshCw, ArrowUpRight, Copy, ExternalLink, Building2, User } from 'lucide-react';

export default function Withdraw() {
  const { address, connected, connect, tronWeb } = useTron();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [amount, setAmount] = useState('');
  const [tokenAddress, setTokenAddress] = useState(USDT_ADDRESS);
  const [contractBalance, setContractBalance] = useState<string | null>(null);
  const [merchantBalance, setMerchantBalance] = useState<string | null>(null);
  const [selectedContract, setSelectedContract] = useState<string>(OPTIMIZED_VAULT_ADDRESS);
  const [withdrawTxId, setWithdrawTxId] = useState<string | null>(null);

  const isCompany = address === COMPANY_WALLET || address === DEV_COMPANY_WALLET;

  const fetchBalances = async () => {
    if (!tronWeb || !address) return;

    try {
      const contract = await tronWeb.contract(OPTIMIZED_VAULT_ABI, selectedContract);

      try {
        const totalBal = await contract.getTotalBalance(tokenAddress).call();
        setContractBalance(tronWeb.toBigNumber(totalBal).div(1_000_000).toString());
      } catch {
        const tokenContract = await tronWeb.contract([
          { "inputs": [{ "name": "who", "type": "address" }], "name": "balanceOf", "outputs": [{ "name": "", "type": "uint256" }], "type": "function" }
        ], tokenAddress);
        const bal = await tokenContract.balanceOf(selectedContract).call();
        setContractBalance(tronWeb.toBigNumber(bal).div(1_000_000).toString());
      }

      try {
        const merchBal = await contract.getMerchantBalance(address, tokenAddress).call();
        setMerchantBalance(tronWeb.toBigNumber(merchBal).div(1_000_000).toString());
      } catch {
        setMerchantBalance(null);
      }
    } catch (e) {
      console.error('Failed to fetch balances:', e);
    }
  };

  const handleWithdrawCompany = async () => {
    if (!tronWeb) { setStatus('error'); setErrorMsg('请先连接钱包'); return; }
    if (!amount) { setStatus('error'); setErrorMsg('请输入提现金额'); return; }

    setStatus('loading');
    setErrorMsg('');
    setWithdrawTxId(null);

    try {
      const contract = await tronWeb.contract(OPTIMIZED_VAULT_ABI, selectedContract);
      const amountBN = tronWeb.toBigNumber(amount).times(1_000_000);
      const tx = await contract.withdrawToCompany(tokenAddress, amountBN.toString()).send({ feeLimit: 100_000_000 });
      setWithdrawTxId(tx);
      setStatus('success');
      setTimeout(() => fetchBalances(), 2000);
    } catch (e: any) {
      setStatus('error');
      setErrorMsg(e?.message || 'Withdraw failed');
    }
  };

  const handleWithdrawMerchant = async () => {
    if (!tronWeb) { setStatus('error'); setErrorMsg('请先连接钱包'); return; }
    if (!amount) { setStatus('error'); setErrorMsg('请输入提现金额'); return; }

    setStatus('loading');
    setErrorMsg('');
    setWithdrawTxId(null);

    try {
      const contract = await tronWeb.contract(OPTIMIZED_VAULT_ABI, selectedContract);
      const amountBN = tronWeb.toBigNumber(amount).times(1_000_000);
      const tx = await contract.withdrawMerchantFunds(tokenAddress, amountBN.toString()).send({ feeLimit: 100_000_000 });
      setWithdrawTxId(tx);
      setStatus('success');
      setTimeout(() => fetchBalances(), 2000);
    } catch (e: any) {
      setStatus('error');
      setErrorMsg(e?.message || 'Withdraw failed');
    }
  };

  const copyToClipboard = (text: string) => navigator.clipboard.writeText(text);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--bg)] py-8 sm:py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center">
            <ArrowUpRight className="w-8 h-8 text-[var(--primary)]" />
          </div>
          <h1 className="text-2xl font-semibold text-[var(--text)] mb-1">提现</h1>
          <p className="text-[var(--muted)] text-sm">从合约提取资金</p>
        </div>

        {!connected ? (
          <Card className="bg-[var(--surface)] border-[var(--border)]">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--surface-elevated)] flex items-center justify-center">
                <Wallet className="w-8 h-8 text-[var(--muted)]" />
              </div>
              <h2 className="text-lg font-medium text-[var(--text)] mb-2">连接钱包</h2>
              <p className="text-[var(--muted)] text-sm mb-6">连接 TronLink 钱包以进行提现</p>
              <Button onClick={connect} className="w-full h-12 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-medium rounded-xl">
                <Wallet className="w-5 h-5 mr-2" />
                连接钱包
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Wallet Card */}
            <Card className="bg-[var(--surface)] border-[var(--border)] mb-4">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--surface-elevated)] flex items-center justify-center">
                      {isCompany ? <Building2 className="w-5 h-5 text-[var(--primary)]" /> : <User className="w-5 h-5 text-[var(--primary)]" />}
                    </div>
                    <div>
                      <div className="text-[var(--muted)] text-xs">钱包地址</div>
                      <div className="text-[var(--text)] font-mono">{address?.slice(0, 8)}...{address?.slice(-6)}</div>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${isCompany ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-[var(--accent)]/10 text-[var(--accent)]'}`}>
                    {isCompany ? '公司' : '商户'}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Balance Card */}
            <Card className="bg-[var(--surface)] border-[var(--border)] mb-4">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[var(--text)] text-base">账户余额</CardTitle>
                  <Button onClick={fetchBalances} variant="ghost" size="sm" className="text-[var(--muted)] hover:text-[var(--text)]">
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <select
                    value={selectedContract}
                    onChange={(e) => setSelectedContract(e.target.value)}
                    className="w-full p-3 bg-[var(--surface-elevated)] border border-[var(--border)] rounded-lg text-[var(--text)] text-sm"
                  >
                    <option value={OPTIMIZED_VAULT_ADDRESS}>OptimizedVault</option>
                    <option value={CONTRACT_ADDRESS}>PaymentRelay</option>
                  </select>

                  {contractBalance !== null && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-[var(--surface-elevated)] rounded-lg p-3">
                        <div className="text-[var(--muted)] text-xs mb-1">合约余额</div>
                        <div className="text-[var(--text)] text-xl font-semibold">{contractBalance}</div>
                        <div className="text-[var(--muted)] text-xs">USDT</div>
                      </div>
                      {merchantBalance !== null && (
                        <div className="bg-[var(--surface-elevated)] rounded-lg p-3">
                          <div className="text-[var(--muted)] text-xs mb-1">可提现</div>
                          <div className="text-[var(--primary)] text-xl font-semibold">{merchantBalance}</div>
                          <div className="text-[var(--muted)] text-xs">USDT</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Withdraw Card */}
            <Card className="bg-[var(--surface)] border-[var(--border)] mb-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-[var(--text)] text-base">提现</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-[var(--muted)] text-xs mb-2 block">代币地址</label>
                  <Input
                    value={tokenAddress}
                    onChange={(e) => setTokenAddress(e.target.value)}
                    className="bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text)] font-mono text-sm"
                  />
                </div>

                <div>
                  <label className="text-[var(--muted)] text-xs mb-2 block">金额 (USDT)</label>
                  <Input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    type="number"
                    placeholder="0.00"
                    className="bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text)] text-xl font-semibold"
                  />
                </div>

                <Button
                  onClick={isCompany ? handleWithdrawCompany : handleWithdrawMerchant}
                  disabled={status === 'loading' || !amount}
                  className="w-full h-12 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-medium rounded-xl"
                >
                  {status === 'loading' ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : null}
                  {status === 'loading' ? '提现中...' : '提现'}
                </Button>

                {status === 'success' && withdrawTxId && (
                  <div className="bg-[var(--accent-soft)] border border-[var(--success)]/25 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-[var(--success)] mb-3">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-medium">提现成功</span>
                    </div>
                    <div className="bg-[var(--surface-elevated)] rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--muted)] text-xs">交易哈希</span>
                        <button onClick={() => copyToClipboard(withdrawTxId)} className="text-[var(--muted)] hover:text-[var(--text)]">
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-[var(--text)] font-mono text-xs mt-1 break-all">{withdrawTxId}</div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(`https://nile.tronscan.org/#/transaction/${withdrawTxId}`, '_blank')}
                        className="w-full mt-3 border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-elevated)]"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        查看详情
                      </Button>
                    </div>
                  </div>
                )}

                {status === 'error' && (
                  <div className="bg-[var(--accent-soft)] border border-[var(--border)] rounded-lg p-4">
                    <div className="flex items-center gap-2 text-[var(--danger)]">
                      <AlertCircle className="w-5 h-5" />
                      <span>{errorMsg}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
