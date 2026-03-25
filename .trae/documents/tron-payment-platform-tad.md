## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[React前端应用]
    B --> C[Supabase后端服务]
    C --> D[TRON区块链网络]
    C --> E[x402支付协议]
    C --> F[中继器智能合约]
    
    subgraph "前端层"
        B
    end
    
    subgraph "后端服务层"
        C
        E
    end
    
    subgraph "区块链层"
        D
        F
    end
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + TailwindCSS@3 + Vite
- **初始化工具**: vite-init
- **后端**: Supabase (PostgreSQL + Authentication + Real-time)
- **区块链**: TRON网络 + TronWeb.js
- **支付协议**: x402协议集成
- **智能合约**: Solidity (兼容TRON虚拟机)

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 商户首页，收款码生成 |
| /pay/:orderId | 支付页面，用户扫码支付 |
| /dashboard | 商户管理后台 |
| /admin | 平台管理后台 |
| /login | 商户登录页面 |
| /register | 商户注册页面 |

## 4. API定义

### 4.1 支付相关API

**创建收款订单**
```
POST /api/orders/create
```

请求参数：
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| amount | number | 是 | 收款金额 |
| currency | string | 是 | 币种(USDT/TRX) |
| merchant_id | string | 是 | 商户ID |

响应参数：
| 参数名 | 类型 | 描述 |
|--------|------|------|
| order_id | string | 订单ID |
| qr_code | string | 二维码数据 |
| payment_address | string | 收款地址 |

### 4.2 支付状态查询API

**查询订单状态**
```
GET /api/orders/:orderId/status
```

响应参数：
| 参数名 | 类型 | 描述 |
|--------|------|------|
| status | string | 订单状态 |
| tx_hash | string | 交易哈希 |
| confirmed_amount | number | 确认金额 |

### 4.3 商户管理API

**获取商户信息**
```
GET /api/merchant/profile
```

**发起提现**
```
POST /api/merchant/withdraw
```

请求参数：
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| amount | number | 是 | 提现金额 |
| address | string | 是 | 提现地址 |

## 5. 服务器架构图

```mermaid
graph TD
    A[前端应用] --> B[API网关层]
    B --> C[业务逻辑层]
    C --> D[数据访问层]
    D --> E[(Supabase数据库)]
    C --> F[区块链交互层]
    F --> G[TRON网络]
    F --> H[中继器合约]
    
    subgraph "后端服务"
        B
        C
        D
        F
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    MERCHANT ||--o{ ORDER : creates
    ORDER ||--o{ TRANSACTION : contains
    MERCHANT ||--o{ WITHDRAWAL : requests
    
    MERCHANT {
        uuid id PK
        string email
        string wallet_address
        decimal fee_rate
        string status
        timestamp created_at
    }
    
    ORDER {
        uuid id PK
        uuid merchant_id FK
        decimal amount
        string currency
        string payment_address
        string status
        decimal fee_amount
        timestamp created_at
    }
    
    TRANSACTION {
        uuid id PK
        uuid order_id FK
        string tx_hash
        decimal amount
        decimal gas_fee
        string status
        timestamp confirmed_at
    }
    
    WITHDRAWAL {
        uuid id PK
        uuid merchant_id FK
        decimal amount
        string target_address
        string status
        timestamp created_at
    }
```

### 6.2 数据定义语言

**商户表 (merchants)**
```sql
-- 创建商户表
CREATE TABLE merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    wallet_address VARCHAR(100) UNIQUE NOT NULL,
    fee_rate DECIMAL(5,4) DEFAULT 0.003,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_merchants_wallet_address ON merchants(wallet_address);
CREATE INDEX idx_merchants_status ON merchants(status);
```

**订单表 (orders)**
```sql
-- 创建订单表
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    amount DECIMAL(18,8) NOT NULL CHECK (amount > 0),
    currency VARCHAR(10) NOT NULL CHECK (currency IN ('USDT', 'TRX')),
    payment_address VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'expired')),
    fee_amount DECIMAL(18,8) NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '1 hour'
);

-- 创建索引
CREATE INDEX idx_orders_merchant_id ON orders(merchant_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
```

**交易记录表 (transactions)**
```sql
-- 创建交易记录表
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id),
    tx_hash VARCHAR(100) UNIQUE NOT NULL,
    amount DECIMAL(18,8) NOT NULL,
    gas_fee DECIMAL(18,8) NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed')),
    confirmed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_transactions_order_id ON transactions(order_id);
CREATE INDEX idx_transactions_tx_hash ON transactions(tx_hash);
CREATE INDEX idx_transactions_status ON transactions(status);
```

**权限设置**
```sql
-- 授予匿名用户基本读取权限
GRANT SELECT ON merchants TO anon;
GRANT SELECT ON orders TO anon;
GRANT SELECT ON transactions TO anon;

-- 授予认证用户完整权限
GRANT ALL PRIVILEGES ON merchants TO authenticated;
GRANT ALL PRIVILEGES ON orders TO authenticated;
GRANT ALL PRIVILEGES ON transactions TO authenticated;
```

## 7. 智能合约设计

### 7.1 中继器合约
```solidity
contract PaymentRelay {
    // 一次性处理支付和手续费
    function processPayment(
        address token,
        uint256 amount,
        address merchant,
        uint256 feeAmount,
        address feeCollector
    ) external {
        // 1. 从用户收取总金额（金额+手续费）
        // 2. 分配资金到商户和平台
        // 3. 只产生一次gas费
    }
}
```

### 7.2 x402集成
- 支持HTTP 402状态码响应
- 集成TransferWithAuthorization标准
- 实现无感支付体验
- 支持USDT/TRX等TRON生态代币