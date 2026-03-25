const { TronWeb } = require('tronweb');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// 配置
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const VAULT_ADDRESS = 'TW4TWasJivjSibPcbBxWWWeDkw13Nmy4P1';
const TOKEN_ADDRESS = 'TWvbSER4vXDEMeqjdZo9ZGAmMTGn2EZ6eZ';

if (!PRIVATE_KEY) {
    console.error("❌ 请设置 PRIVATE_KEY 环境变量");
    process.exit(1);
}

// TronWeb 初始化
const tronWeb = new TronWeb({
    fullHost: 'https://nile.trongrid.io',
    privateKey: PRIVATE_KEY
});

// 读取 ABI
const abiPath = path.join(__dirname, '../../contracts/out/OptimizedPaymentVault.sol/OptimizedPaymentVault.json');
const abi = JSON.parse(fs.readFileSync(abiPath, 'utf8')).abi;

async function addTokenSupport() {
    try {
        console.log("🔧 正在添加代币支持...");
        console.log("📍 合约地址:", VAULT_ADDRESS);
        console.log("🪙 代币地址:", TOKEN_ADDRESS);

        const contract = await tronWeb.contract(abi, VAULT_ADDRESS);

        // 添加代币支持
        const tx = await contract.setTokenWhitelist(TOKEN_ADDRESS, true).send({
            feeLimit: 100_000_000,
        });

        console.log("✅ 交易已发送:", tx);
        console.log("🎉 代币支持已添加!");

        // 验证
        const isSupported = await contract.supportedTokens(TOKEN_ADDRESS).call();
        console.log("🔍 验证结果 - 代币是否支持:", isSupported);

    } catch (error) {
        console.error("❌ 操作失败:", error);
    }
}

addTokenSupport();
