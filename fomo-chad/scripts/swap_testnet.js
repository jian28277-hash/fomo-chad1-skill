// FOMO Chad 交易执行脚本 - 测试网版本
// 使用 Base Sepolia 测试网进行测试

const { ethers } = require('ethers');

// Base Sepolia 测试网配置
const BASE_SEPOLIA_RPC = 'https://sepolia.base.org';
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// Base Sepolia Uniswap V2 Router (使用测试网地址或通用 Router)
const UNISWAP_V2_ROUTER = '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24';
const WETH_ADDRESS = '0x4200000000000000000000000000000000000006';

// ERC20 ABI
const ERC20_ABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) external view returns (uint256)",
    "function balanceOf(address account) external view returns (uint256)",
    "function decimals() external view returns (uint8)",
    "function symbol() external view returns (string)"
];

const ROUTER_ABI = [
    "function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)",
    "function getAmountsOut(uint amountIn, address[] calldata path) external view returns (uint[] memory amounts)",
    "function WETH() external pure returns (address)"
];

async function main() {
    const args = process.argv.slice(2);
    
    if (args.length < 1) {
        console.log(JSON.stringify({ 
            error: "Usage: node swap_testnet.js <token_address> [amount_eth] [slippage_percent]" 
        }));
        process.exit(1);
    }

    const tokenAddress = args[0];
    const amountEth = args[1] || '0.001'; // 默认 0.001 ETH (测试网)
    const slippagePercent = parseFloat(args[2]) || 10;

    if (!PRIVATE_KEY) {
        console.log(JSON.stringify({ 
            error: "PRIVATE_KEY not set",
            hint: "Get testnet ETH from https://www.coinbase.com/faucets/base-sepolia-faucet"
        }));
        process.exit(1);
    }

    try {
        const provider = new ethers.JsonRpcProvider(BASE_SEPOLIA_RPC);
        const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        
        console.error(`🧪 TESTNET MODE - Base Sepolia`);
        console.error(`Wallet: ${wallet.address}`);

        // 检查余额
        const balance = await provider.getBalance(wallet.address);
        console.error(`ETH Balance: ${ethers.formatEther(balance)} ETH`);

        if (balance < ethers.parseEther(amountEth)) {
            console.log(JSON.stringify({ 
                error: "Insufficient ETH balance",
                balance: ethers.formatEther(balance),
                required: amountEth,
                faucet: "https://www.coinbase.com/faucets/base-sepolia-faucet"
            }));
            process.exit(1);
        }

        // 获取代币信息
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
        let tokenSymbol, tokenDecimals;
        
        try {
            tokenSymbol = await tokenContract.symbol();
            tokenDecimals = await tokenContract.decimals();
        } catch (e) {
            console.log(JSON.stringify({ error: "Failed to read token info" }));
            process.exit(1);
        }

        console.error(`Token: ${tokenSymbol} (${tokenAddress})`);

        const router = new ethers.Contract(UNISWAP_V2_ROUTER, ROUTER_ABI, wallet);
        const ethAmountWei = ethers.parseEther(amountEth);
        
        // 获取预期输出
        const path = [WETH_ADDRESS, tokenAddress];
        let expectedOutput;
        
        try {
            const amountsOut = await router.getAmountsOut(ethAmountWei, path);
            expectedOutput = amountsOut[1];
            console.error(`Expected: ${ethers.formatUnits(expectedOutput, tokenDecimals)} ${tokenSymbol}`);
        } catch (e) {
            console.error("No liquidity pool found for this token");
            console.log(JSON.stringify({ 
                error: "No liquidity pool",
                token: tokenAddress,
                hint: "This token may not have a DEX pool on Base Sepolia"
            }));
            process.exit(1);
        }

        // 计算最小输出
        const slippageBps = 10000 - (slippagePercent * 100);
        const minOutput = (expectedOutput * BigInt(slippageBps)) / BigInt(10000);
        
        console.error(`Min output (${slippagePercent}% slippage): ${ethers.formatUnits(minOutput, tokenDecimals)} ${tokenSymbol}`);

        // 执行交易
        const deadline = Math.floor(Date.now() / 1000) + 300;
        
        console.error("Sending transaction...");
        
        const tx = await router.swapExactETHForTokens(
            minOutput,
            path,
            wallet.address,
            deadline,
            { 
                value: ethAmountWei,
                gasLimit: 300000
            }
        );

        console.error(`TX Hash: ${tx.hash}`);
        console.error("Waiting for confirmation...");
        
        const receipt = await tx.wait();
        
        if (receipt.status === 1) {
            console.log(JSON.stringify({
                status: "success",
                network: "base_sepolia",
                token_address: tokenAddress,
                token_symbol: tokenSymbol,
                eth_spent: amountEth,
                slippage_percent: slippagePercent,
                tx_hash: tx.hash,
                block_number: receipt.blockNumber,
                gas_used: receipt.gasUsed.toString(),
                explorer_url: `https://sepolia.basescan.org/tx/${tx.hash}`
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
