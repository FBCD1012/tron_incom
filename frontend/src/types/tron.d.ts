interface TronWeb {
  ready: boolean;
  defaultAddress: {
    base58: string;
    hex: string;
  };
  contract: (abi: any[], address: string) => any;
  toSun: (amount: number) => number;
  fromSun: (amount: number) => number;
  toHex: (str: string) => string;
  isAddress: (address: string) => boolean;
  fullNode: {
    host: string;
  };
  solidityNode: {
    host: string;
  };
  eventServer: {
    host: string;
  };
}

interface Window {
  tronWeb?: TronWeb;
  tronLink?: {
    request: (args: { method: string; params?: any }) => Promise<any>;
  };
  ethereum?: any;
}
