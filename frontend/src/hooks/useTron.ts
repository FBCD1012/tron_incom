import { useState, useEffect } from 'react';
import { create } from 'zustand';

const CONNECTED_KEY = 'tronpay_connected';

interface TronState {
  address: string | null;
  connected: boolean;
  tronWeb: any | null;
  nodeHost: string | null;
  networkName: 'Nile' | 'Shasta' | 'Mainnet' | 'Unknown';
  connectError: string;
  didUserConnect: boolean;
  setAddress: (address: string | null) => void;
  setConnected: (connected: boolean) => void;
  setTronWeb: (tronWeb: any) => void;
  setNodeHost: (nodeHost: string | null) => void;
  setNetworkName: (networkName: TronState['networkName']) => void;
  setConnectError: (connectError: string) => void;
  setDidUserConnect: (didUserConnect: boolean) => void;
}

const useTronStore = create<TronState>((set) => ({
  address: null,
  connected: false,
  tronWeb: null,
  nodeHost: null,
  networkName: 'Unknown',
  connectError: '',
  didUserConnect: false,
  setAddress: (address) => set({ address }),
  setConnected: (connected) => set({ connected }),
  setTronWeb: (tronWeb) => set({ tronWeb }),
  setNodeHost: (nodeHost) => set({ nodeHost }),
  setNetworkName: (networkName) => set({ networkName }),
  setConnectError: (connectError) => set({ connectError }),
  setDidUserConnect: (didUserConnect) => set({ didUserConnect }),
}));

function inferNetworkName(host?: any): TronState['networkName'] {
  if (typeof host !== 'string') return 'Unknown';
  const h = host.toLowerCase();
  if (!h) return 'Unknown';
  if (h.includes('nile')) return 'Nile';
  if (h.includes('shasta')) return 'Shasta';
  if (h.includes('trongrid')) return 'Mainnet';
  return 'Unknown';
}

export function useTron() {
  const {
    address,
    connected,
    tronWeb,
    nodeHost,
    networkName,
    connectError,
    didUserConnect,
    setAddress,
    setConnected,
    setTronWeb,
    setNodeHost,
    setNetworkName,
    setConnectError,
    setDidUserConnect
  } = useTronStore();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const remembered = localStorage.getItem(CONNECTED_KEY) === 'true';
    setDidUserConnect(remembered);

    let intervalId: ReturnType<typeof setInterval> | null = null;

    const syncFromWindow = () => {
      console.log('[useTron] Checking TronLink injection...');

      if (!window.tronLink) {
        console.log('[useTron] TronLink not detected');
        return false;
      }

      if (window.tronWeb && window.tronWeb.ready) {
        console.log('[useTron] TronWeb is ready');
        setTronWeb(window.tronWeb);
        const host = window.tronWeb.fullNode?.host;
        setNodeHost(host || null);
        setNetworkName(inferNetworkName(host));

        if (remembered) {
          const addr = window.tronWeb.defaultAddress?.base58;
          if (addr) {
            setAddress(addr);
            setConnected(true);
            console.log('[useTron] Auto-connected to:', addr);
          }
        } else {
          setAddress(null);
          setConnected(false);
        }
        return true;
      } else {
        console.log('[useTron] TronWeb not ready yet, waiting...');
        let tries = 0;
        intervalId = setInterval(() => {
          tries++;
          console.log(`[useTron] Retry ${tries}/10: TronWeb ready = ${window.tronWeb?.ready}`);

          if (window.tronWeb && window.tronWeb.ready) {
            console.log('[useTron] TronWeb ready after retry');
            clearInterval(intervalId!);
            intervalId = null;
            setTronWeb(window.tronWeb);
            const host = window.tronWeb.fullNode?.host;
            setNodeHost(host || null);
            setNetworkName(inferNetworkName(host));

            if (remembered) {
              const addr = window.tronWeb.defaultAddress?.base58;
              if (addr) {
                setAddress(addr);
                setConnected(true);
                console.log('[useTron] Auto-connected to:', addr);
              }
            } else {
              setAddress(null);
              setConnected(false);
            }
          }
          if (tries > 10) {
            console.log('[useTron] Max retries reached, giving up');
            clearInterval(intervalId!);
            intervalId = null;
          }
        }, 500);
      }
    };

    syncFromWindow();
    setIsReady(true);

    // Track last processed message to prevent duplicate processing
    let lastProcessedAction = '';
    let lastProcessTime = 0;

    const onMessage = (e: MessageEvent) => {
      // Only handle messages from TronLink
      const isTronLinkMsg = e.data?.isTronLink || e.data?.source === 'contentScript';
      if (!isTronLinkMsg) return;

      // Deduplicate: skip if same action within 1 second
      const action = e.data?.message?.action || '';
      const now = Date.now();
      if (action === lastProcessedAction && now - lastProcessTime < 1000) {
        return;
      }

      console.log('[useTron] Message received:', e.data);
      if (e.data.message && e.data.message.action == "setAccount") {
         lastProcessedAction = 'setAccount';
         lastProcessTime = now;
         console.log('[useTron] Account changed');
         if (window.tronWeb && localStorage.getItem(CONNECTED_KEY) === 'true') {
            const addr = window.tronWeb.defaultAddress?.base58;
            setAddress(addr);
            setConnected(!!addr);
            console.log('[useTron] Updated address:', addr);
         }
      }
      if (e.data.message && e.data.message.action == "setNode") {
        lastProcessedAction = 'setNode';
        lastProcessTime = now;
        console.log('[useTron] Node changed');
        if (window.tronWeb) {
            setTronWeb(window.tronWeb);
            const host = window.tronWeb.fullNode?.host;
            setNodeHost(host || null);
            setNetworkName(inferNetworkName(host));
            console.log('[useTron] Updated network:', host);
        }
      }
    };
    window.addEventListener('message', onMessage);

    return () => {
      if (intervalId) clearInterval(intervalId);
      window.removeEventListener('message', onMessage);
    };

  }, []);

  const connect = async () => {
    setConnectError('');
    console.log('[useTron] connect() called');

    if (!window.tronLink) {
      console.error('[useTron] TronLink not detected');
      setConnectError('TronLink not detected. Please install TronLink extension.');
      window.open('https://www.tronlink.org/', '_blank');
      return;
    }

    try {
      console.log('[useTron] Requesting account access...');
      await window.tronLink.request({ method: 'tron_requestAccounts' });
      console.log('[useTron] Account access granted');

      localStorage.setItem(CONNECTED_KEY, 'true');
      setDidUserConnect(true);

      // Debug: Log TronWeb state immediately
      console.log('[useTron] TronWeb state immediately after auth:', {
        exists: !!window.tronWeb,
        ready: window.tronWeb?.ready,
        defaultAddress: window.tronWeb?.defaultAddress,
        base58: window.tronWeb?.defaultAddress?.base58
      });

      // Try to connect directly without waiting
      if (window.tronWeb && window.tronWeb.defaultAddress?.base58) {
        const addr = window.tronWeb.defaultAddress.base58;
        setTronWeb(window.tronWeb);
        setAddress(addr);
        setConnected(true);
        const host = window.tronWeb.fullNode?.host;
        setNodeHost(host || null);
        setNetworkName(inferNetworkName(host));
        console.log('[useTron] Successfully connected to:', addr);
        return;
      }
      
      // If not ready immediately, wait and retry
      console.log('[useTron] TronWeb not ready, waiting...');
      await new Promise(r => setTimeout(r, 2000));
      
      console.log('[useTron] TronWeb state after wait:', {
        exists: !!window.tronWeb,
        ready: window.tronWeb?.ready,
        defaultAddress: window.tronWeb?.defaultAddress,
        base58: window.tronWeb?.defaultAddress?.base58
      });
      
      if (window.tronWeb && window.tronWeb.defaultAddress?.base58) {
        const addr = window.tronWeb.defaultAddress.base58;
        setTronWeb(window.tronWeb);
        setAddress(addr);
        setConnected(true);
        const host = window.tronWeb.fullNode?.host;
        setNodeHost(host || null);
        setNetworkName(inferNetworkName(host));
        console.log('[useTron] Successfully connected to:', addr);
        return;
      }
      
      console.error('[useTron] Failed to get wallet address');
    } catch (e: any) {
      console.error('[useTron] Connection error:', e);
      const msg = e?.message || e?.data?.message || 'Failed to connect wallet';
      setConnectError(msg);
    }
  };

  const disconnect = () => {
    localStorage.removeItem(CONNECTED_KEY);
    setDidUserConnect(false);
    setAddress(null);
    setConnected(false);
  };

  return {
    address,
    connected,
    tronWeb,
    connect,
    disconnect,
    isReady,
    nodeHost,
    networkName,
    connectError,
    didUserConnect,
    hasEvmWallet: Boolean(window.ethereum)
  };
}
