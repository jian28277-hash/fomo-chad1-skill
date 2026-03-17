// FOMO Chad 交易执行脚本 - BNB Chain (BSC) 版本
// 使用 ethers.js 在 BSC 执行 Swap

const { ethers } = require('ethers');

// BNB Chain 配置
const BSC_RPC = process.env.BSC_RPC || 'https://bsc-dataseed.binance.org';
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// PancakeSwap V2 Router 地址 (BSC 主网)
const PANCAKESWAP_ROUTER = '0x10ED43C718714eb63d5aA57B78B54704E256024E';
const WBNB_ADDRESS = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c'; // BSC WBNB
const BUSD_ADDRESS = '0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56'; // BSC BUSD

// ERC20 ABI
const ERC20_ABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) external view returns (uint256)",
    "function balanceOf(address account) external view returns (uint256)",
    "function decimals() external view returns (uint8)",
    "function symbol() external view returns (string)"
];

// PancakeSwap Router ABI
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
        console.log(JSON.stringify({ error: "Usage: node swap_bsc.js <token_address> [amount_usd] [slippage_percent]" }));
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
        const provider = new ethers.JsonRpcProvider(BSC_RPC);
        const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        
        console.error(`Connected to BNB Chain with address: ${wallet.address}`);

        // 检查 BNB 余额
        const balance = await provider.getBalance(wallet.address);
        console.error(`BNB Balance: ${ethers.formatEther(balance)} BNB`);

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

        // 获取 BNB 价格 (使用 WBNB/BUSD 池子估算)
        const router = new ethers.Contract(PANCAKESWAP_ROUTER, ROUTER_ABI, wallet);
        
        let bnbPriceUsd = 600; // 默认价格，如果查询失败则使用
        try {
            const bnbPricePath = [WBNB_ADDRESS, BUSD_ADDRESS];
            const bnbPriceAmounts = await router.getAmountsOut(ethers.parseEther("1"), bnbPricePath);
            bnbPriceUsd = parseFloat(ethers.formatUnits(bnbPriceAmounts[1], 18));
        } catch (e) {
            console.error(`Warning: Could not fetch BNB price, using default $${bnbPriceUsd}`);
        }
        
        console.error(`BNB Price: $${bnbPriceUsd.toFixed(2)}`);

        // 计算需要发送的 BNB 数量
        const bnbAmount = (amountUsd / bnbPriceUsd).toFixed(18);
        const bnbAmountWei = ethers.parseEther(bnbAmount);
        
        // 检查余额是否足够
        if (balance < bnbAmountWei) {
            console.log(JSON.stringify({ 
                error: "Insufficient BNB balance",
                balance: ethers.formatEther(balance),
                required: bnbAmount
            }));
            process.exit(1);
        }
        
        console.error(`Buying ${tokenSymbol} with ${bnbAmount} BNB (~$${amountUsd})`);

        // 获取预期输出金额
        const path = [WBNB_ADDRESS, tokenAddress];
        let expectedOutput;
        
        try {
            const amountsOut = await router.getAmountsOut(bnbAmountWei, path);
            expectedOutput = amountsOut[1];
            console.error(`Expected output: ${ethers.formatUnits(expectedOutput, tokenDecimals)} ${tokenSymbol}`);
        } catch (e) {
            console.log(JSON.stringify({ error: "No liquidity pool found for this token on PancakeSwap" }));
            process.exit(1);
        }

        // 计算最小输出 (考虑滑点)
        const slippageBps = 10000 - (slippagePercent * 100);
        const minOutput = (expectedOutput * BigInt(slippageBps)) / BigInt(10000);
        
        console.error(`Min output (with ${slippagePercent}% slippage): ${ethers.formatUnits(minOutput, tokenDecimals)} ${tokenSymbol}`);

        // 执行交易
        const deadline = Math.floor(Date.now() / 1000) + 300;
        
        console.error("Sending transaction...");
        
        const tx = await router.swapExactETHForTokens(
            minOutput,
            path,
            wallet.address,
            deadline,
            { 
                value: bnbAmountWei,
                gasLimit: 300000
            }
        );

        console.error(`Transaction sent: ${tx.hash}`);
        console.error("Waiting for confirmation...");
        
        const receipt = await tx.wait();
        
        if (receipt.status === 1) {
            console.log(JSON.stringify({
                status: "success",
                chain: "bsc",
                token_address: tokenAddress,
                token_symbol: tokenSymbol,
                amount_usd: amountUsd,
                bnb_spent: bnbAmount,
                slippage_percent: slippagePercent,
                tx_hash: tx.hash,
                block_number: receipt.blockNumber,
                gas_used: receipt.gasUsed.toString(),
                explorer_url: `https://bscscan.com/tx/${tx.hash}`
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
