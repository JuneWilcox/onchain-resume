import "@fhevm/hardhat-plugin";
import "@nomicfoundation/hardhat-chai-matchers";
import "@nomicfoundation/hardhat-ethers";
import "@nomicfoundation/hardhat-verify";
import "@typechain/hardhat";
import "hardhat-deploy";
import "hardhat-gas-reporter";
import type { HardhatUserConfig } from "hardhat/config";
import { vars } from "hardhat/config";
import "solidity-coverage";
import "./tasks/ResumeNFT";

// Prefer environment variables (e.g. PowerShell: $env:MNEMONIC, $env:SEPOLIA_RPC_URL)
const ENV_MNEMONIC = process.env.MNEMONIC || process.env.WALLET_MNEMONIC;
const ENV_SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL;
const ENV_INFURA_API_KEY = process.env.INFURA_API_KEY;
const ENV_ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY;

const MNEMONIC: string = ENV_MNEMONIC ?? vars.get("MNEMONIC", "test test test test test test test test test test test junk");
const INFURA_API_KEY: string = ENV_INFURA_API_KEY ?? vars.get("INFURA_API_KEY", "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz");
const ETHERSCAN_API_KEY: string = ENV_ETHERSCAN_API_KEY ?? vars.get("ETHERSCAN_API_KEY", "");
const SEPOLIA_RPC_URL: string = ENV_SEPOLIA_RPC_URL ?? `https://sepolia.infura.io/v3/${INFURA_API_KEY}`;

const config: HardhatUserConfig = {
	defaultNetwork: "hardhat",
	namedAccounts: {
		deployer: 0,
	},
	etherscan: {
		apiKey: {
			sepolia: ETHERSCAN_API_KEY,
		},
	},
	gasReporter: {
		currency: "USD",
		enabled: process.env.REPORT_GAS ? true : false,
		excludeContracts: [],
	},
	networks: {
		hardhat: {
			accounts: { mnemonic: MNEMONIC },
			chainId: 31337,
		},
		localhost: {
			accounts: { mnemonic: MNEMONIC },
			chainId: 31337,
			url: "http://127.0.0.1:8545",
		},
		sepolia: {
			accounts: { mnemonic: MNEMONIC, path: "m/44'/60'/0'/0/", count: 10 },
			chainId: 11155111,
			url: SEPOLIA_RPC_URL,
		},
	},
	paths: {
		artifacts: "./artifacts",
		cache: "./cache",
		sources: "./contracts",
		tests: "./test",
	},
	solidity: {
		version: "0.8.27",
		settings: {
			metadata: { bytecodeHash: "none" },
			optimizer: { enabled: true, runs: 800 },
			evmVersion: "cancun",
		},
	},
	typechain: {
		outDir: "typechain-types",
		target: "ethers-v6",
	},
};

export default config;


