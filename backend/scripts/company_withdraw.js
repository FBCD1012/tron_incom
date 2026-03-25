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

async function companyWithdraw() {
    try {
        const deployer = tronWeb.address.fromPrivateKey(PRIVATE_KEY);
        console.log("👤 当前钱包地址:", deployer);
        console.log("🏢 公司钱包地址:", COMPANY_WALLET);
        console.log("📝 合约地址:", VAULT_ADDRESS);
        
        console.log("\n🔍 正在查询合约余额...");
        const contract = await tronWeb.contract(abi, VAULT_ADDRESS);
        
        // 查询合约余额
        const tokenContract = await tronWeb.contract([
            {
                "inputs": [{ "name": "who", "type": "address" }],
                "name": "balanceOf",
                "outputs": [{ "name": "", "type": "uint256" }],
                "type": "function"
            }
        ], USDT_ADDRESS);
        
        const actualBalance = await tokenContract.balanceOf(VAULT_ADDRESS).call();
        const balance = tronWeb.toBigNumber(actualBalance).div(1_000_000).toNumber();
        console.log("📊 合约USDT余额:", balance, "USDT");
        
        if (balance === 0) {
            console.log("\n❌ 合约余额为0，无法提现！");
            return;
        }
        
        // 检查是否是公司钱包或owner
        const owner = await contract.owner().call();
        const isOwner = deployer === tronWeb.address.fromHex(owner);
        const isCompany = deployer === COMPANY_WALLET;
        
        console.log("\n权限检查:");
        console.log("- 是否是公司钱包:", isCompany);
        console.log("- 是否是合约Owner:", isOwner);
        
        if (!isCompany && !isOwner) {
            console.log("\n❌ 当前钱包既不是公司钱包也不是合约Owner，无法提现！");
            console.log("💡 请使用公司钱包或Owner钱包进行提现。");
            return;
        }
        
        console.log("\n💰 正在提现全部余额...");
        const amount = tronWeb.toBigNumber(balance).times(1_000_000);
        
        const tx = await contract.withdrawToCompany(USDT_ADDRESS, amount.toString()).send({
            feeLimit: 100_000_000,
        });
        
        console.log("✅ 提现交易已发送:", tx);
        console.log("🔗 查看交易: https://nile.tronscan.org/#/transaction/" + tx);
        
    } catch (error) {
        console.error("❌ 提现失败:", error);
    }
}

companyWithdraw();
