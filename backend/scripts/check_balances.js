const { TronWeb } = require('tronweb');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const PRIVATE_KEY = process.env.PRIVATE_KEY;
const VAULT_ADDRESS = 'TW4TWasJivjSibPcbBxWWWeDkw13Nmy4P1';
const USDT_ADDRESS = 'TWvbSER4vXDEMeqjdZo9ZGAmMTGn2EZ6eZ';
const COMPANY_WALLET = 'TPPn7ph3iincn6UVBanZ5AaXxtzKRfUaNt';

if (!PRIVATE_KEY) {
    console.error("❌ 请设置 PRIVATE_KEY 环境变量");
    process.exit(1);
}

const tronWeb = new TronWeb({
    fullHost: 'https://nile.trongrid.io',
    privateKey: PRIVATE_KEY
});

const abiPath = path.join(__dirname, '../../contracts/out/OptimizedPaymentVault.sol/OptimizedPaymentVault.json');
const abi = JSON.parse(fs.readFileSync(abiPath, 'utf8')).abi;

async function checkBalances() {
    try {
        console.log("🔍 正在查询合约余额...\n");
        
        const contract = await tronWeb.contract(abi, VAULT_ADDRESS);
        
        // 查询合约中的USDT余额
        const tokenContract = await tronWeb.contract([
            {
                "inputs": [{ "name": "who", "type": "address" }],
                "name": "balanceOf",
                "outputs": [{ "name": "", "type": "uint256" }],
                "type": "function"
            }
        ], USDT_ADDRESS);
        
        const actualBalance = await tokenContract.balanceOf(VAULT_ADDRESS).call();
        console.log("📊 合约实际USDT余额:", tronWeb.toBigNumber(actualBalance).div(1_000_000).toString(), "USDT");
        
        // 查询合约记录的余额
        const recordedBalance = await contract.tokenBalances(USDT_ADDRESS).call();
        console.log("📝 合约记录的余额:", tronWeb.toBigNumber(recordedBalance).div(1_000_000).toString(), "USDT");
        
        // 查询公司钱包地址
        const companyWallet = await contract.companyWallet().call();
        console.log("\n🏢 公司钱包地址:", tronWeb.address.fromHex(companyWallet));
        
        // 查询部署者地址
        const deployer = tronWeb.address.fromPrivateKey(PRIVATE_KEY);
        console.log("👤 部署者地址:", deployer);
        
        // 检查是否是公司钱包
        const isCompany = deployer === tronWeb.address.fromHex(companyWallet);
        console.log("✅ 是否是公司钱包:", isCompany);
        
        // 查询商户余额
        const merchantBalance = await contract.merchantBalances(deployer).call();
        console.log("\n💰 商户余额:", tronWeb.toBigNumber(merchantBalance).div(1_000_000).toString(), "USDT");
        
        console.log("\n📋 提现说明:");
        console.log("- 公司提现: 需要是公司钱包地址，且合约余额足够");
        console.log("- 商户提现: 需要有商户余额记录");
        
    } catch (error) {
        console.error("❌ 查询失败:", error);
    }
}

checkBalances();
