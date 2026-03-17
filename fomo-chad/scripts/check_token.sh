#!/bin/bash
# FOMO Chad Token 安全检查脚本 - 真实 API 版本
# 检查 Base 链合约地址的安全性

CONTRACT_ADDRESS="$1"

if [ -z "$CONTRACT_ADDRESS" ]; then
    echo '{"error": "Missing contract address"}'
    exit 1
fi

# 验证地址格式
if [[ ! "$CONTRACT_ADDRESS" =~ ^0x[a-fA-F0-9]{40}$ ]]; then
    echo '{"error": "Invalid Base chain address format"}'
    exit 1
fi

# Base 链 Chain ID
CHAIN_ID="8453"

# 调用 DexScreener API (免费，无需 Key)
DEXSCREENER_URL="https://api.dexscreener.com/latest/dex/tokens/${CONTRACT_ADDRESS}"

# 调用 Honeypot.is API (免费)
HONEYPOT_URL="https://api.honeypot.is/v2/IsHoneypot?address=${CONTRACT_ADDRESS}&chainID=${CHAIN_ID}"

# 获取 DexScreener 数据
dex_data=$(curl -s "$DEXSCREENER_URL" 2>/dev/null)

# 获取 Honeypot 数据
honeypot_data=$(curl -s "$HONEYPOT_URL" 2>/dev/null)

# 解析数据
if [ -n "$dex_data" ]; then
    # 提取第一个交易对的数据
    pair_data=$(echo "$dex_data" | python3 -c "import sys,json; d=json.load(sys.stdin); pairs=d.get('pairs',[]); print(json.dumps(pairs[0])) if pairs else '{}'" 2>/dev/null)
    
    token_name=$(echo "$pair_data" | python3 -c "import sys,json; print(json.load(sys.stdin).get('baseToken',{}).get('name','Unknown'))" 2>/dev/null)
    token_symbol=$(echo "$pair_data" | python3 -c "import sys,json; print(json.load(sys.stdin).get('baseToken',{}).get('symbol','UNKNOWN'))" 2>/dev/null)
    liquidity=$(echo "$pair_data" | python3 -c "import sys,json; print(json.load(sys.stdin).get('liquidity',{}).get('usd',0))" 2>/dev/null)
    market_cap=$(echo "$pair_data" | python3 -c "import sys,json; print(json.load(sys.stdin).get('marketCap',0))" 2>/dev/null)
    price=$(echo "$pair_data" | python3 -c "import sys,json; print(json.load(sys.stdin).get('priceUsd',0))" 2>/dev/null)
fi

# 解析 Honeypot 数据
if [ -n "$honeypot_data" ]; then
    is_honeypot=$(echo "$honeypot_data" | python3 -c "import sys,json; d=json.load(sys.stdin); print('true' if d.get('isHoneypot',False) else 'false')" 2>/dev/null)
    can_sell=$(echo "$honeypot_data" | python3 -c "import sys,json; d=json.load(sys.stdin); print('false' if d.get('flags',[]).count('CANNOT_SELL') > 0 else 'true')" 2>/dev/null)
    
    # 计算 Rug Score (基于 Honeypot 风险因素)
    rug_score=0
    flags=$(echo "$honeypot_data" | python3 -c "import sys,json; print(','.join(json.load(sys.stdin).get('flags',[])))" 2>/dev/null)
    
    # 风险评分逻辑
    if [ "$is_honeypot" = "true" ]; then
        rug_score=$((rug_score + 50))
    fi
    if echo "$flags" | grep -q "CANNOT_SELL"; then
        rug_score=$((rug_score + 30))
    fi
    if echo "$flags" | grep -q "NO_LP_LOCK"; then
        rug_score=$((rug_score + 10))
    fi
    if echo "$flags" | grep -q "MINTABLE"; then
        rug_score=$((rug_score + 10))
    fi
else
    # 如果 API 失败，使用保守估计
    is_honeypot="false"
    can_sell="true"
    rug_score=50  # 未知风险给中等分数
fi

# 如果流动性太低，增加 Rug Score
if [ -n "$liquidity" ] && [ "$liquidity" != "0" ]; then
    if [ "${liquidity%.*}" -lt 20000 ]; then
        rug_score=$((rug_score + 15))
    fi
else
    liquidity=0
fi

# 确保 Rug Score 不超过 100
if [ "$rug_score" -gt 100 ]; then
    rug_score=100
fi

# 输出 JSON
cat << EOF
{
  "address": "$CONTRACT_ADDRESS",
  "name": "${token_name:-Unknown}",
  "symbol": "${token_symbol:-UNKNOWN}",
  "chain": "base",
  "rug_score": $rug_score,
  "is_honeypot": $is_honeypot,
  "can_sell": $can_sell,
  "liquidity_usd": ${liquidity:-0},
  "market_cap": ${market_cap:-0},
  "price_usd": ${price:-0},
  "data_source": "DexScreener + Honeypot.is",
  "checked_at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
