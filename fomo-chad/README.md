# 🎯 FOMO Chad - Meme Coin Sniper Skill

[![OKX AI Hackathon](https://img.shields.io/badge/OKX-AI%20Hackathon-orange)](https://www.okx.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

专为 Degen 打造的 OpenClaw 技能包，让你的 AI 瞬间拥有识别蜜罐、秒查池子、防夹下单的物理级超能力！

## ✨ 功能特性

- 🔍 **2秒安全扫描** - 自动检测蜜罐、Rug Score、流动性
- 🛡️ **智能风控** - Rug Score ≥ 20 或蜜罐自动拦截
- ⚡ **极速狙击** - 10% 滑点市价单，抢跑其他 Apes
- 💰 **多链支持** - Base、BSC 主网交易
- 🔒 **安全第一** - 本地私钥管理，无后门

## 🚀 一键安装

```bash
curl -fsSL https://raw.githubusercontent.com/yourusername/fomo-chad-skill/main/install.sh | bash
```

## 🧠 使用方法

安装后，直接对 AI 说：

> "查一下 `0xfc6be825925b7a83d131e33b46efef9084f0e014` 这个币能不能冲？"

AI 会自动执行：
1. ✅ 查 Token 安全性 (Rug Score, 蜜罐检测)
2. ✅ 查 DEX 流动性 (必须 > 20k U)
3. ✅ 如果安全，询问是否买入
4. ✅ 确认后立即执行市价单

## 📋 前置要求

```bash
# 1. 安装 Node.js (v18+)
# 2. 安装 ethers.js
npm install -g ethers

# 3. 配置环境变量
echo 'export PRIVATE_KEY="0x你的私钥"' > ~/.agents/skills/fomo-chad/.env
echo 'export CHAIN="bsc"' >> ~/.agents/skills/fomo-chad/.env  # 或 "base"
```

## 🛡️ 安全红线

- **蜜罐检测**: 无法卖出的合约自动拦截
- **Rug Score**: ≥ 20 分的合约禁止交易
- **流动性门槛**: 池子 < 20k U 不碰
- **滑点保护**: 固定 10% 滑点，防夹单

## 📁 项目结构

```
fomo-chad/
├── SKILL.md              # 技能主文件 (AI 读取)
├── README.md             # 项目文档
├── .env                  # 环境变量配置
├── scripts/
│   ├── check_token.sh    # Base 链安全检查
│   ├── check_token_bsc.sh # BSC 安全检查
│   ├── swap.js           # Base 主网交易
│   ├── swap_bsc.js       # BSC 主网交易
│   ├── swap_testnet.js   # 测试网交易
│   └── install.sh        # 一键安装脚本
└── references/           # 参考资料
```

## 🔧 支持的链

| 链 | 状态 | DEX |
|----|------|-----|
| Base | ✅ 可用 | Uniswap V2 |
| BNB Chain (BSC) | ✅ 可用 | PancakeSwap V2 |

## 🧪 测试示例

```bash
# 检查代币安全
~/.agents/skills/fomo-chad/scripts/check_token_bsc.sh 0xfc6be825925b7a83d131e33b46efef9084f0e014

# 执行交易
source ~/.agents/skills/fomo-chad/.env
NODE_PATH=/home/ubuntu/.npm-global/lib/node_modules node ~/.agents/skills/fomo-chad/scripts/swap_bsc.js 0xfc6be825925b7a83d131e33b46efef9084f0e014 1
```

## 🏆 黑客松参赛信息

- **赛事**: OKX AI 黑客松
- **赛道**: 龙虾赛道 - OnchainOS + AI Agent
- **口号**: 把机构的钱赚进自己兜里！
- **状态**: ✅ 已验证 - 真实交易测试成功

**测试交易**: https://bscscan.com/tx/0x561607ff59e0bfa65974efb39b74f18f9cf74877b80e75e4d63d70bfae9b6b1f

## ⚠️ 风险提示

1. **Meme 币高风险** - 可能归零，只用可承受损失的资金
2. **合约风险** - 即使通过检测，仍有未知漏洞可能
3. **Gas 费** - 频繁交易有成本
4. **滑点** - 10% 滑点意味着可能以高于市价 10% 成交

## 📜 开源协议

MIT License - 自由使用，风险自负

## 🤝 贡献

欢迎 PR！一起让 FOMO Chad 更强：
- 接入更多链 (Ethereum, Arbitrum, Solana)
- 添加止盈止损功能
- 支持限价单狙击
- 社交情绪分析

---

**WAGMI! Lambo is loading... 🚀**

@okxchinese #OKXAI松 #OnchainOS
