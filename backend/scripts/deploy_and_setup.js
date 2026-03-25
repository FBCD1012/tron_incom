const { TronWeb } = require('tronweb');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// 配置
const TRON_FULL_HOST = 'https://nile.trongrid.io'; // 测试网 Nile
// const TRON_FULL_HOST = 'https://api.trongrid.io'; // 主网 Mainnet (上线时切换)

const PRIVATE_KEY = process.env.PRIVATE_KEY; // 部署者的私钥 (Owner)

if (!PRIVATE_KEY) {
    console.error("❌ 请在 .env 文件中配置 PRIVATE_KEY");
    process.exit(1);
}

const tronWeb = new TronWeb({
    fullHost: TRON_FULL_HOST,
    privateKey: PRIVATE_KEY,
    headers: process.env.TRON_PRO_API_KEY ? { "TRON-PRO-API-KEY": process.env.TRON_PRO_API_KEY } : undefined
});

function updateFrontendConfig(contractAddress, tokenAddress) {
    const configPath = path.resolve(__dirname, '../../frontend/src/contracts/config.ts');
    if (!fs.existsSync(configPath)) return;
    const content = fs.readFileSync(configPath, 'utf8');
    let updated = content.replace(
        /export const CONTRACT_ADDRESS = "[^"]*";/,
        `export const CONTRACT_ADDRESS = "${contractAddress}";`
    );
    if (tokenAddress) {
        updated = updated.replace(
            /export const USDT_ADDRESS = "[^"]*";/,
            `export const USDT_ADDRESS = "${tokenAddress}";`
        );
    }
    if (updated !== content) {
        fs.writeFileSync(configPath, updated, 'utf8');
    }
}

function readArtifact(relativePath) {
    const artifactPath = path.resolve(__dirname, relativePath);
    if (!fs.existsSync(artifactPath)) {
        console.error(`❌ 找不到编译文件: ${artifactPath}`);
        process.exit(1);
    }
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    return {
        abi: artifact.abi,
        bytecode: artifact.bytecode.object
    };
}

async function isContractAddress(address) {
    try {
        const info = await tronWeb.trx.getContract(address);
        return Boolean(info && info.bytecode);
    } catch {
        return false;
    }
}

async function main() {
    console.log("🚀 开始部署 OptimizedPaymentVault 合约...");
    console.log("🔗 网络:", TRON_FULL_HOST);
    console.log("👛 部署账户:", tronWeb.address.fromPrivateKey(PRIVATE_KEY));

    // 1. 读取 Foundry 编译后的 ABI 和 Bytecode
    const vaultArtifact = readArtifact('../../contracts/out/OptimizedPaymentVault.sol/OptimizedPaymentVault.json');
    const vaultAbi = vaultArtifact.abi;
    const vaultBytecode = vaultArtifact.bytecode;

    // 2. 构造构造函数参数
    // 参数: companyWallet (地址)
    const deployerAddress = tronWeb.address.fromPrivateKey(PRIVATE_KEY);

    const COMPANY_WALLET = process.env.COMPANY_WALLET || 'TPPn7ph3iincn6UVBanZ5AaXxtzKRfUaNt';
    const TOKEN_ADDRESS_ENV = process.env.TOKEN_ADDRESS;

    console.log(`⚙️  参数配置: CompanyWallet=${COMPANY_WALLET}`);
    let tokenAddress = TOKEN_ADDRESS_ENV;
    if (!tokenAddress || !(await isContractAddress(tokenAddress))) {
        if (tokenAddress) {
            console.log(`⚠️  TOKEN_ADDRESS 不是合约地址，将自动部署 MockUSDT 用于测试: ${tokenAddress}`);
        } else {
            console.log('ℹ️  未提供 TOKEN_ADDRESS，将自动部署 MockUSDT 用于测试');
        }

        const tokenArtifact = readArtifact('../../contracts/out/MockUSDT.sol/MockUSDT.json');
        const tokenContract = await tronWeb.contract().new({
            abi: tokenArtifact.abi,
            bytecode: tokenArtifact.bytecode,
            feeLimit: 1000000000,
            callValue: 0,
            userFeePercentage: 100,
            originEnergyLimit: 10000000,
            parameters: []
        });

        const tokenHex = tokenContract.address;
        const tokenBase58 = tronWeb.address.fromHex(tokenHex);
        tokenAddress = tokenBase58;
        console.log('✅ MockUSDT 部署成功!');
        console.log('🪙 Token(Base58):', tokenBase58);
        console.log('🪙 Token(Hex):', tokenHex);
    }

    console.log(`🪙  测试代币: Token=${tokenAddress}`);

    try {
        // 3. 部署合约
        const contract = await tronWeb.contract().new({
            abi: vaultAbi,
            bytecode: vaultBytecode,
            feeLimit: 1000000000, // 1000 TRX Limit (部署比较贵)
            callValue: 0,
            userFeePercentage: 0,
            originEnergyLimit: 10000000, // 设置开发者能提供的能量上限
            parameters: [COMPANY_WALLET, 100]
        });

        const vaultHex = contract.address;
        const vaultBase58 = tronWeb.address.fromHex(vaultHex);

        console.log("✅ 合约部署成功!");
        console.log("📍 合约地址(Base58):", vaultBase58);
        console.log("📄 合约地址(Hex):", vaultHex);

        updateFrontendConfig(vaultBase58, tokenAddress);
        console.log("🧩 已回填前端 CONTRACT_ADDRESS / USDT_ADDRESS");

        // 4. (可选) 如果部署时没设置成功，可以单独调用 updateSetting
        // console.log("🔧 正在更新用户资源消耗比例为 100%...");
        // await tronWeb.transactionBuilder.updateSetting(contract.address, 100, tronWeb.defaultAddress.base58);
        
        console.log("\n---------------------------------------------------");
        console.log("🎉 操作指南 - 平台代付 (Plan B) 生效确认:");
        console.log("1. 合约属性 'consume_user_resource_percent' 已设为 0（用户支付 0% Energy）。");
        console.log("2. 此时用户调用合约将优先消耗合约创建者（您）的能量。");
        console.log("3. ⚠️ 重要: 请确保您的部署账户持有足够的能量！");
        console.log("   - 推荐去 'JustLend DAO' 或 'TRON Energy Rental' 平台租赁能量。");
        console.log("   - 每天每笔交易预估消耗 65,000 Energy。");
        console.log("---------------------------------------------------");

    } catch (error) {
        console.error("❌ 部署失败:", error);
    }
}

main();
