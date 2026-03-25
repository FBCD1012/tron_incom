import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { useTron } from '@/hooks/useTron';
import { OPTIMIZED_VAULT_ABI, TRC20_ABI, COMPANY_WALLET } from '@/contracts/config';
import { Loader2, CheckCircle2, AlertCircle, AlertTriangle, ExternalLink, Copy } from 'lucide-react';
import { tronLinkOpenDappUrl, isProbablyMobile } from '@/lib/tronlink';

function TxLink({ txId }: { txId: string }) {
  const url = `https://nile.tronscan.org/#/transaction/${txId}`;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-xs text-[var(--accent)] hover:text-[var(--accent)]/80">
      查看
    </a>
  );
}

function TxRow({ label, txId }: { label: string; txId: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs bg-[var(--bg)] border rounded-md px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-[var(--muted)]">{label}</div>
        <div className="font-mono text-[11px] truncate text-[var(--muted)]">{txId}</div>
      </div>
      <button
        type="button"
        className="shrink-0 p-1 rounded hover:bg-[var(--surface-elevated)]"
        onClick={() => navigator.clipboard.writeText(txId)}
      >
        <Copy className="w-4 h-4 text-[var(--muted)]" />
      </button>
      <TxLink txId={txId} />
    </div>
  );
}

export default function Payment() {
  const [searchParams] = useSearchParams();
  const { address, connected, connect, tronWeb, isReady, networkName, hasEvmWallet } = useTron();

  const merchant = searchParams.get('merchant');
  const amount = searchParams.get('amount');
  const orderId = searchParams.get('orderId');
  const tokenAddr = searchParams.get('token');
  const relayAddr = searchParams.get('relay');
  const auto = searchParams.get('auto') === '1';

  const [status, setStatus] = useState<'idle' | 'checking' | 'approving' | 'processing' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [approveTxId, setApproveTxId] = useState('');
  const [payTxId, setPayTxId] = useState('');
  const [balance, setBalance] = useState<string | null>(null);
  const [feeBps, setFeeBps] = useState<number | null>(null);
  const [feeWallet, setFeeWallet] = useState<string | null>(null);
  const [txInfo, setTxInfo] = useState<any>(null);

  const [isConnecting, setIsConnecting] = useState(false);
  const [hasConnectedOnce, setHasConnectedOnce] = useState(false);

  const connectAndPay = async () => {
    console.log('[Payment] connectAndPay() called');

    if (!window.tronLink) {
      console.error('[Payment] TronLink not detected');
      setErrorMsg('TronLink not detected. Please install TronLink extension.');
      setStatus('error');
      return;
    }

    try {
      setIsConnecting(true);
      console.log('[Payment] Connecting wallet...');

      if (!connected) {
        await connect();

        console.log('[Payment] Waiting for TronWeb to be ready...');
        let tries = 0;
        while (tries < 40) {
          if (window.tronWeb && window.tronWeb.ready && window.tronWeb.defaultAddress?.base58) {
            console.log('[Payment] TronWeb ready, address:', window.tronWeb.defaultAddress.base58);
            break;
          }
          await new Promise(r => setTimeout(r, 250));
          tries++;
        }

        if (!window.tronWeb?.ready) {
          console.error('[Payment] Wallet connection timeout');
          setErrorMsg('Wallet connection timeout. Please try again.');
          setStatus('error');
          return;
        }
      }

      console.log('[Payment] Wallet ready, starting payment...');
      await new Promise(r => setTimeout(r, 500));
      await handlePay();
    } catch (e: any) {
      console.error('[Payment] connectAndPay error:', e);
      setErrorMsg(e?.message || 'Connection failed');
      setStatus('error');
    } finally {
      setIsConnecting(false);
    }
  };

  const handlePay = async () => {
    console.log('[Payment] handlePay() called, status:', status);
    if (!tronWeb || !address) {
      setErrorMsg('Wallet not connected');
      setStatus('error');
      return;
    }

    setStatus('checking');
    setErrorMsg('');

    try {
      const token = tokenAddr || 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
      const relay = relayAddr;

      console.log('[Payment] Creating contract instances...');
      const tokenContract = await tronWeb.contract(TRC20_ABI, token);
      const relayContract = relay ? await tronWeb.contract(OPTIMIZED_VAULT_ABI, relay) : null;

      // Get fee config
      if (relayContract) {
        try {
          const _feeBps = await relayContract.feeBasisPoints().call();
          const _feeWallet = await relayContract.feeWallet().call();
          setFeeBps(Number(_feeBps));
          setFeeWallet(_feeWallet);
        } catch (e) {
          console.log('[Payment] Could not get fee config');
        }
      }

      // Check balance
      const _balance = await tokenContract.balanceOf(address).call();
      const balanceNum = tronWeb.toBigNumber(_balance).div(1_000_000).toNumber();
      setBalance(balanceNum.toString());
      console.log('[Payment] Balance:', balanceNum);

      const payAmount = tronWeb.toBigNumber(amount).times(1_000_000);

      // Check allowance
      let allowance = tronWeb.toBigNumber(0);
      try {
        const rawAllowance = await tokenContract.allowance(address, relay).call();
        allowance = tronWeb.toBigNumber(rawAllowance);
        console.log('[Payment] Current allowance:', allowance.toString());
      } catch (e) {
        console.log('[Payment] Could not check allowance', e);
      }

      if (allowance.lt(payAmount)) {
        console.log('[Payment] Need to approve first, current allowance:', allowance.toString(), 'need:', payAmount.toString());
        setStatus('approving');

        try {
          console.log('[Payment] Calling approve...');
          const approveTx = await tokenContract.approve(relay, '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff').send({
            feeLimit: 100_000_000,
          });
          console.log('[Payment] Approve tx:', approveTx);
          setApproveTxId(approveTx);

          // Wait for approval to be mined
          console.log('[Payment] Waiting for approval to be mined...');
          let approved = false;
          for (let i = 0; i < 30; i++) {
            await new Promise(r => setTimeout(r, 1000));
            try {
              const rawAllowance = await tokenContract.allowance(address, relay).call();
              allowance = tronWeb.toBigNumber(rawAllowance);
              if (allowance.gte(payAmount)) {
                approved = true;
                break;
              }
            } catch (e) {}
          }
          if (!approved) {
            console.log('[Payment] Approval may not have mined yet, but continuing...');
          }
        } catch (e: any) {
          console.error('[Payment] Approve failed:', e);
          setErrorMsg('Approve failed: ' + (e?.message || e));
          setStatus('error');
          return;
        }
      } else {
        console.log('[Payment] Already approved, allowance:', allowance.toString());
      }

      // Process payment
      console.log('[Payment] Calling processPayment...');
      setStatus('processing');

      try {
        const payTx = await relayContract.processPayment(token, address, payAmount.toString(), orderId).send({
          feeLimit: 100_000_000,
        });
        console.log('[Payment] Payment tx:', payTx);
        setPayTxId(payTx);
        setStatus('success');

        // Get tx info
        try {
          const info = await tronWeb.trx.getTransactionInfo(payTx);
          console.log('[Payment] Tx info:', info);
          setTxInfo(info);
        } catch (e) {
          console.log('[Payment] Could not get tx info');
        }

        if (searchParams.get('returnUrl')) {
          const returnUrl = searchParams.get('returnUrl')!.replace('{txId}', payTx);
          console.log('[Payment] Redirecting to:', returnUrl);
          setTimeout(() => {
            window.location.href = returnUrl;
          }, 2000);
        }
      } catch (e: any) {
        console.error('[Payment] Payment failed:', e);
        setErrorMsg('Payment failed: ' + (e?.message || e));
        setStatus('error');
      }
    } catch (e: any) {
      console.error('[Payment] Error:', e);
      setErrorMsg(e?.message || 'Unknown error');
      setStatus('error');
    }
  };

  useEffect(() => {
    // Auto-connect and pay if enabled
    if (auto && !hasConnectedOnce && !connected && window.tronLink) {
      console.log('[Payment] Auto-connect enabled, connecting...');
      setHasConnectedOnce(true);
      connectAndPay();
    }
  }, [auto, connected, hasConnectedOnce]);

  const isBalanceInsufficient = useMemo(() => {
    if (!balance || !amount) return false;
    return parseFloat(balance) < parseFloat(amount);
  }, [balance, amount]);

  const breakdown = useMemo(() => {
    if (!amount || !feeBps) return null;
    const total = parseFloat(amount);
    const fee = total * feeBps / 10000;
    const merchantNet = total - fee;
    return { total, fee, merchantNet, feeBps };
  }, [amount, feeBps]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--bg)] py-8 sm:py-12 flex items-start sm:items-center">
      <div className="max-w-xl mx-auto w-full">
        <Card className="bg-[var(--surface)] border-[var(--border)] shadow-lg">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl">支付</CardTitle>
            <p className="text-sm text-[var(--muted)]">安全支付</p>
          </CardHeader>

          <CardContent className="space-y-4">
            {!connected && !window.tronLink && (
              <div className="bg-[var(--accent-soft)] border border-[var(--border)] rounded-lg p-3 text-xs text-[var(--text)] space-y-2">
                <div>请使用 TronLink 钱包进行支付</div>
                <div className="flex gap-2">
                  <a href={tronLinkOpenDappUrl(window.location.href)}>
                    <Button size="sm" variant="outline">在 TronLink 打开</Button>
                  </a>
                  <a href="https://www.tronlink.org/" target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline">安装 TronLink</Button>
                  </a>
                </div>
              </div>
            )}

            {connected && networkName !== 'Nile' && (
              <div className="bg-[var(--accent-soft)] border border-[var(--border)] rounded-lg p-3 text-xs text-[var(--text)]">
                当前网络: {networkName}，请切换到 Nile
              </div>
            )}

            <div className="text-center py-6 bg-[var(--surface-elevated)] rounded-xl">
              <div className="text-5xl font-bold text-[var(--text)] mb-2">{amount}</div>
              <div className="text-[var(--muted)] font-mono text-sm">订单: {orderId}</div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted)]">商户</span>
                <span className="font-mono text-xs truncate w-32 bg-[var(--surface-elevated)] px-2 py-0.5 rounded text-[var(--muted)]">{merchant?.slice(0,8)}...</span>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted)]">支付代币</span>
                <span className="text-[var(--text)]">USDT (TRC20)</span>
              </div>
              <div className="flex justify-between text-sm pb-2">
                <span className="text-[var(--muted)]">Gas 费用</span>
                <span className="text-[var(--success)] font-bold text-xs bg-[var(--accent-soft)] px-2 py-1 rounded-full">平台代付</span>
              </div>
            </div>

            {breakdown && (
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-lg p-4">
                <div className="text-xs font-bold text-[var(--muted)] mb-2">结算</div>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between"><span className="text-[var(--muted)]">总额</span><span className="font-mono">{breakdown.total.toFixed(6)} USDT</span></div>
                  <div className="flex justify-between"><span className="text-[var(--muted)]">平台费</span><span className="font-mono">{breakdown.fee.toFixed(6)} USDT</span></div>
                  <div className="flex justify-between"><span className="text-[var(--muted)]">商户应收</span><span className="font-mono text-[var(--success)]">{breakdown.merchantNet.toFixed(6)} USDT</span></div>
                </div>
              </div>
            )}

            {connected && balance && (
              <div className={`flex justify-between text-sm px-4 py-3 rounded-lg border ${isBalanceInsufficient ? 'bg-[var(--accent-soft)] border-[var(--border)]' : 'bg-[var(--bg)] border-[var(--border)]'}`}>
                <span className="text-[var(--muted)]">余额</span>
                <span className={`font-mono font-bold ${isBalanceInsufficient ? 'text-[var(--danger)]' : 'text-[var(--text)]'}`}>
                  {balance} USDT
                </span>
              </div>
            )}

            {connected && isBalanceInsufficient && (
              <div className="bg-[var(--accent-soft)] border border-[var(--border)] rounded-lg p-4 space-y-3">
                <div className="flex items-start gap-2 text-[var(--text)]">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold">余额不足</p>
                    <p className="text-xs">需要 {amount} USDT，当前余额 {balance}</p>
                  </div>
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="bg-[var(--accent-soft)] text-[var(--danger)] p-3 rounded-lg text-sm flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <div>{errorMsg}</div>
              </div>
            )}

            {status === 'success' && (
              <div className="bg-[var(--accent-soft)] text-[var(--success)] p-4 rounded-xl text-center border border-[var(--success)]/20">
                <CheckCircle2 size={48} className="mx-auto mb-2" />
                <div className="font-bold text-lg">支付成功!</div>
                <a href={`https://nile.tronscan.org/#/transaction/${payTxId}`} target="_blank" rel="noreferrer" className="text-[var(--accent)] text-sm hover:underline">
                  查看交易详情
                </a>
              </div>
            )}
          </CardContent>

          <CardFooter>
            {!connected ? (
              <Button onClick={connectAndPay} disabled={isConnecting} className="w-full">
                {isConnecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isConnecting ? '连接中...' : '连接钱包'}
              </Button>
            ) : status === 'success' ? (
              <div className="w-full text-center text-[var(--success)] font-medium">已完成</div>
            ) : (
              <Button onClick={handlePay} disabled={status === 'processing' || !!isBalanceInsufficient} className="w-full">
                {status === 'processing' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {status === 'processing' ? '支付中...' : '立即支付'}
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
