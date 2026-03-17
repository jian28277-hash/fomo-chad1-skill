// FOMO Chad 交易执行脚本 - 真实链上交易
// 使用 ethers.js 在 Base 链执行 Swap

const { ethers } = require('ethers');

// Base 链配置
const BASE_RPC = process.env.BASE_RPC || 'https://mainnet.base.org';
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// Uniswap V2 Router 地址 (Base 链)
const UNISWAP_V2_ROUTER = '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24'; // BaseSwap Router
const WETH_ADDRESS = '0x4200000000000000000000000000000000000006'; // Base WETH
const USDC_ADDRESS = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'; // Base USDC

// ERC20 ABI
const ERC20_ABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) external view returns (uint256)",
    "function balanceOf(address account) external view returns (uint256)",
    "function decimals() external view returns (uint8)",
    "function symbol() external view returns (string)"
];

// Uniswap V2 Router ABI (简化版)
const ROUTER_ABI = [
    "function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)",
    "function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)",
    "function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)",
    "function getAmountsOut(uint amountIn, address[] calldata path) external view returns (uint[] memory amounts)",
    "function WETH() external pure returns (address)"
];

async function main() {
    const args = process.argv.slice(2);
    
    if (args.length < 1) {
        console.log(JSON.stringify({ error: "Usage: node swap.js <token_address> [amount_usd] [slippage_percent]" }));
        process.exit(1);
    }

    const tokenAddress = args[0];
    const amountUsd = parseFloat(args[1]) || 100;
    const slippagePercent = parseFloat(args[2]) || 10;

    if (!PRIVATE_KEY) {
        console.log(JSON.stringify({ error: "PRIVATE_KEY not set" }));
        process.exit(1);
    }

    try {
        // 连接 Provider
        const provider = new ethers.JsonRpcProvider(BASE_RPC);
        const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        
        console.error(`Connected to Base chain with address: ${wallet.address}`);

        // 获取代币信息
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
        let tokenSymbol, tokenDecimals;
        
        try {
            tokenSymbol = await tokenContract.symbol();
            tokenDecimals = await tokenContract.decimals();
        } catch (e) {
            console.log(JSON.stringify({ error: "Failed to read token info - invalid token address?" }));
            process.exit(1);
        }

        // 获取 ETH 价格 (使用 WETH/USDC 池子估算)
        const router = new ethers.Contract(UNISWAP_V2_ROUTER, ROUTER_ABI, wallet);
        
        // 估算 ETH 价格
        const ethPricePath = [WETH_ADDRESS, USDC_ADDRESS];
        const ethPriceAmounts = await router.getAmountsOut(ethers.parseEther("1"), ethPricePath);
        const ethPriceUsd = parseFloat(ethers.formatUnits(ethPriceAmounts[1], 6));
        
        console.error(`ETH Price: $${ethPriceUsd.toFixed(2)}`);

        // 计算需要发送的 ETH 数量
        const ethAmount = (amountUsd / ethPriceUsd).toFixed(18);
        const ethAmountWei = ethers.parseEther(ethAmount);
        
        console.error(`Buying ${tokenSymbol} with ${ethAmount} ETH (~$${amountUsd})`);

        // 获取预期输出金额
        const path = [WETH_ADDRESS, tokenAddress];
        const amountsOut = await router.getAmountsOut(ethAmountWei, path);
        const expectedOutput = amountsOut[1];
        
        console.error(`Expected output: ${ethers.formatUnits(expectedOutput, tokenDecimals)} ${tokenSymbol}`);

        // 计算最小输出 (考虑滑点)
        const slippageBps = 10000 - (slippagePercent * 100); // 10% 滑点 = 9000 bps
        const minOutput = (expectedOutput * BigInt(slippageBps)) / BigInt(10000);
        
        console.error(`Min output (with ${slippagePercent}% slippage): ${ethers.formatUnits(minOutput, tokenDecimals)} ${tokenSymbol}`);

        // 执行交易
        const deadline = Math.floor(Date.now() / 1000) + 300; // 5分钟过期
        
        console.error("Sending transaction...");
        
        const tx = await router.swapExactETHForTokens(
            minOutput,
            path,
            wallet.address,
            deadline,
            { 
                value: ethAmountWei,
                gasLimit: 300000 // 设置 gas 上限
            }
        );

        console.error(`Transaction sent: ${tx.hash}`);
        
        // 等待确认
        const receipt = await tx.wait();
        
        if (receipt.status === 1) {
            console.log(JSON.stringify({
                status: "success",
                chain: "base",
                token_address: tokenAddress,
                token_symbol: tokenSymbol,
                amount_usd: amountUsd,
                eth_spent: ethAmount,
                slippage_percent: slippagePercent,
                tx_hash: tx.hash,
                block_number: receipt.blockNumber,
                gas_used: receipt.gasUsed.toString(),
                explorer_url: `https://basescan.org/tx/${tx.hash}`
            }, null, 2));
        } else {
            console.log(JSON.stringify({ error: "Transaction failed", tx_hash: tx.hash }));
        }

    } catch (error) {
        console.log(JSON.stringify({ 
            error: error.message,
            code: error.code
        }));
        process.exit(1);
    }
}

main();
