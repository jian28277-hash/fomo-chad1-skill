#!/bin/bash
# FOMO Chad Skill 一键安装脚本

set -e

echo "🎯 FOMO Chad Skill 安装器"
echo "=========================="

# 检查 OpenClaw 环境
SKILL_DIR="$HOME/.agents/skills/fomo-chad"

if [ -d "$SKILL_DIR" ]; then
    echo "📦 发现已安装版本，备份中..."
    mv "$SKILL_DIR" "$SKILL_DIR.backup.$(date +%Y%m%d%H%M%S)"
fi

# 创建目录
mkdir -p "$SKILL_DIR/scripts"
mkdir -p "$SKILL_DIR/references"

echo "📥 下载 FOMO Chad Skill..."

# 下载文件 (假设从 GitHub raw 下载)
BASE_URL="https://raw.githubusercontent.com/yourusername/fomo-chad-skill/main"

curl -fsSL "$BASE_URL/SKILL.md" -o "$SKILL_DIR/SKILL.md" 2>/dev/null || echo "⚠️ 下载 SKILL.md 失败"
curl -fsSL "$BASE_URL/scripts/check_token.sh" -o "$SKILL_DIR/scripts/check_token.sh" 2>/dev/null || echo "⚠️ 下载 check_token.sh 失败"
curl -fsSL "$BASE_URL/scripts/check_token_bsc.sh" -o "$SKILL_DIR/scripts/check_token_bsc.sh" 2>/dev/null || echo "⚠️ 下载 check_token_bsc.sh 失败"
curl -fsSL "$BASE_URL/scripts/swap.js" -o "$SKILL_DIR/scripts/swap.js" 2>/dev/null || echo "⚠️ 下载 swap.js 失败"
curl -fsSL "$BASE_URL/scripts/swap_bsc.js" -o "$SKILL_DIR/scripts/swap_bsc.js" 2>/dev/null || echo "⚠️ 下载 swap_bsc.js 失败"
curl -fsSL "$BASE_URL/scripts/swap_testnet.js" -o "$SKILL_DIR/scripts/swap_testnet.js" 2>/dev/null || echo "⚠️ 下载 swap_testnet.js 失败"

# 设置权限
chmod +x "$SKILL_DIR/scripts/"*.sh 2>/dev/null || true

# 检查依赖
echo "🔍 检查依赖..."

if ! command -v node > /dev/null 2>&1; then
    echo "⚠️ 未找到 Node.js"
    echo "   请安装: https://nodejs.org/"
fi

if ! npm list -g ethers > /dev/null 2>&1; then
    echo "📦 安装 ethers.js..."
    npm install -g ethers 2>/dev/null || {
        echo "⚠️ 安装 ethers.js 失败，请手动安装: npm install -g ethers"
    }
fi

# 创建 .env 模板
if [ ! -f "$SKILL_DIR/.env" ]; then
    cat > "$SKILL_DIR/.env" << 'EOF'
# FOMO Chad 环境变量配置

# 选择链: base 或 bsc
export CHAIN="bsc"

# Base 链配置
export BASE_RPC="https://mainnet.base.org"

# BNB Chain (BSC) 配置
export BSC_RPC="https://bsc-dataseed.binance.org"

# 钱包私钥 (⚠️ 只使用小资金测试钱包！)
# export PRIVATE_KEY="0x你的私钥"
EOF
fi

echo ""
echo "✅ FOMO Chad Skill 安装完成！"
echo ""
echo "📁 安装路径: $SKILL_DIR"
echo ""
echo "⚙️  下一步配置:"
echo "   1. 编辑配置文件: nano $SKILL_DIR/.env"
echo "   2. 设置你的私钥: export PRIVATE_KEY='0x...'"
echo "   3. 选择链: export CHAIN='bsc' 或 'base'"
echo ""
echo "🧠 使用方法:"
echo "   对 AI 说: '查一下 0x... 这个币能不能冲？'"
echo ""
echo "🔒 安全提示:"
echo "   - 私钥只存储在本地 .env 文件"
echo "   - 建议使用专门的小资金钱包"
echo "   - 首次使用先用 1 美元测试"
echo ""
echo "WAGMI! 🚀"
