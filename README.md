# TronPay (tron_income)

基于 TRON 的支付 Demo，包含前端收银台、后端商户钱包生成服务，以及 Foundry 合约工程。

## 目录结构

```text
.
├── frontend/     # Vite + React 前端
├── backend/      # Express 后端（商户钱包创建等）
├── contracts/    # Foundry 合约工程
└── README.md
```

## 技术栈

- Frontend: React + TypeScript + Vite + Tailwind
- Backend: Node.js + Express + TronWeb
- Contract: Solidity + Foundry

## 环境要求

- Node.js >= 18
- pnpm >= 8
- Foundry（合约编译/测试）

## 快速开始

### 1) 安装依赖

在仓库根目录执行：

```bash
pnpm install
pnpm run install:all
```

### 2) 配置环境变量

后端读取的是根目录 `.env`，可参考下面最小配置：

```dotenv
# backend
PORT=8787
TRON_FULL_HOST=https://nile.trongrid.io
MERCHANT_KEY_ENCRYPTION_KEY=replace_with_strong_secret
ALLOW_PRIVATE_KEY_RESPONSE=true
COMPANY_WALLET=your_company_wallet_base58
FEE_WALLET=your_fee_wallet_base58

# scripts (deploy/withdraw 等会用到)
PRIVATE_KEY=your_private_key
TRON_PRO_API_KEY=
TOKEN_ADDRESS=
```

前端需要 `frontend/.env`：

```dotenv
VITE_CONTRACT_ADDRESS=
VITE_OPTIMIZED_VAULT_ADDRESS=
VITE_USDT_ADDRESS=
VITE_COMPANY_WALLET=
VITE_DEV_COMPANY_WALLET=
```

### 3) 启动开发环境

在根目录执行：

```bash
pnpm run dev
```

- 前端默认: `http://localhost:5173`
- 后端默认: `http://localhost:8787`

### 4) 页面路由

- `/` 首页
- `/merchant` 商户中心（创建钱包、生成支付链接）
- `/pay` 支付页（TronLink 支付）
- `/result` 支付结果页
- `/withdraw` 提现页

## 合约开发

在 `contracts/` 目录：

```bash
forge build
forge test
```

## 常用脚本（根目录执行）

```bash
# 部署 OptimizedPaymentVault（会读取 contracts/out 下编译产物）
node backend/scripts/deploy_and_setup.js

# 添加代币白名单
node backend/scripts/add_token_support.js

# 查询合约/商户余额
node backend/scripts/check_balances.js

# 公司钱包提现
node backend/scripts/company_withdraw.js
```

## 说明

- 当前代码以 Nile 测试网为主（默认 `https://nile.trongrid.io`）。
- 若切换主网，请同步修改 `.env` 与前端 `VITE_*` 配置。
