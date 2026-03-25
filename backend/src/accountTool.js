const { TronWeb } = require('tronweb');

// Initialize TronWeb (Using Nile Testnet for demo)
const tronWeb = new TronWeb({
    fullHost: 'https://nile.trongrid.io',
    headers: { "TRON-PRO-API-KEY": 'your-api-key-if-needed' }
});

async function generateMerchantAccount() {
    console.log("--- Generating New Merchant Account ---");
    // 1. Generate Account (Offline, Free)
    // Using createAccount which is simpler and stable
    const account = await tronWeb.createAccount();
    
    console.log("Address (Base58):", account.address.base58);
    console.log("Private Key:", account.privateKey);
    console.log("\n[Note]: This account is inactive on-chain until it receives TRX or TRC10 tokens.");
    console.log("[Cost]: Generation is FREE. Activation costs ~1 TRX or happens automatically when receiving TRX.");
    
    return account;
}

async function estimateTransferCost() {
    console.log("\n--- Estimating USDT Transfer Cost (No Energy Staked) ---");
    
    // Constants for TRON Energy Model (Dynamic, changes with network usage)
    const ENERGY_FEE = 420; // sun per energy (current mainnet approx)
    const BANDWIDTH_FEE = 1000; // sun per bandwidth
    
    // Typical consumption for USDT Transfer
    const USDT_TRANSFER_ENERGY = 31895; // Average for TRC20 transfer
    const USDT_TRANSFER_BANDWIDTH = 345; 

    const energyCostTRX = (USDT_TRANSFER_ENERGY * ENERGY_FEE) / 1_000_000;
    const bandwidthCostTRX = (USDT_TRANSFER_BANDWIDTH * BANDWIDTH_FEE) / 1_000_000;
    
    console.log(`Energy Required: ~${USDT_TRANSFER_ENERGY}`);
    console.log(`Bandwidth Required: ~${USDT_TRANSFER_BANDWIDTH}`);
    console.log(`Estimated TRX Cost (Burn): ~${energyCostTRX + bandwidthCostTRX} TRX`);
    console.log("[Optimization]: By staking/renting energy, this cost can be reduced by ~80%.");
}

// Run demos
(async () => {
    await generateMerchantAccount();
    await estimateTransferCost();
})();
