import { useSearchParams } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CheckCircle2, XCircle, ArrowLeft, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PaymentResult() {
  const [searchParams] = useSearchParams();

  const status = searchParams.get('status');
  const amount = searchParams.get('amount');
  const orderId = searchParams.get('orderId');
  const txId = searchParams.get('txId');
  const errorMsg = searchParams.get('error');

  const openTronScan = () => {
    if (txId) {
      const url = `https://nile.tronscan.org/#/transaction/${txId}`;
      window.open(url, '_blank');
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--bg)] py-8 sm:py-12 flex items-start sm:items-center">
      <div className="max-w-xl mx-auto w-full">
        <Card className="bg-[var(--surface)] border-[var(--border)]">
          <CardHeader>
            <CardTitle className="tracking-wide">TronPay</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-6">
              {status === 'success' ? (
                <>
                  <CheckCircle2 className="w-16 h-16 text-[var(--success)] mx-auto mb-4" />
                  <div className="text-xl font-bold text-[var(--success)]">Payment Successful!</div>
                  <div className="text-2xl font-bold mt-2">{amount} USDT</div>
                  <div className="text-sm text-[var(--muted)] mt-2">Order: {orderId}</div>
                  
                  {txId && (
                    <div className="mt-4 p-3 bg-[var(--surface-elevated)] rounded-lg border border-[var(--border)]">
                      <div className="text-xs text-[var(--muted)] mb-1">Transaction Hash</div>
                      <div className="flex items-center justify-center gap-2">
                        <div className="font-mono text-xs break-all text-[var(--text)] flex-1">{txId}</div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigator.clipboard.writeText(txId)}
                          className="shrink-0"
                        >
                          Copy
                        </Button>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={openTronScan}
                        className="w-full mt-2"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View on TronScan
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <XCircle className="w-16 h-16 text-[var(--danger)] mx-auto mb-4" />
                  <div className="text-xl font-bold text-[var(--danger)]">Payment Failed</div>
                  {errorMsg && (
                    <div className="text-sm text-[var(--danger)] mt-2">{decodeURIComponent(errorMsg)}</div>
                  )}
                </>
              )}
            </div>

            <div className="pt-4">
              <a href="/merchant">
                <Button className="w-full">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Merchant
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
