#!/bin/bash
# FOMO Chad 交易执行脚本
# 调用 Node.js 执行真实链上交易

CONTRACT_ADDRESS="$1"
AMOUNT="${2:-100}"
SLIPPAGE="${3:-10}"

if [ -z "$CONTRACT_ADDRESS" ]; then
    echo '{"error": "Missing contract address"}'
    exit 1
fi

# 验证地址格式
if [[ ! "$CONTRACT_ADDRESS" =~ ^0x[a-fA-F0-9]{40}$ ]]; then
    echo '{"error": "Invalid Base chain address format"}'
    exit 1
fi

# 检查 Node.js
if ! command -v node > /dev/null 2>&1; then
    echo '{"error": "Node.js not found. Please install Node.js"}'
    exit 1
fi

# 检查 ethers.js
if ! node -e "require('ethers')" 2>/dev/null; then
    echo '{"error": "ethers.js not found. Installing..."}'
    npm install -g ethers 2>/dev/null || {
        echo '{"error": "Failed to install ethers.js"}'
        exit 1
    }
fi

# 检查私钥
if [ -z "$PRIVATE_KEY" ]; then
    echo '{"error": "PRIVATE_KEY not set. Export your wallet private key first: export PRIVATE_KEY=0x..."}'
    exit 1
fi

# 执行交易
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
node "$SCRIPT_DIR/swap.js" "$CONTRACT_ADDRESS" "$AMOUNT" "$SLIPPAGE"
