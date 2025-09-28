import { isAddress, Eip1193Provider, JsonRpcProvider } from "ethers";
import { RelayerSDKLoader } from "./RelayerSDKLoader";
import { publicKeyStorageGet, publicKeyStorageSet } from "./PublicKeyStorage";

type FhevmRelayerStatusType = "sdk-loading" | "sdk-loaded" | "sdk-initializing" | "sdk-initialized" | "creating";

type FhevmInstance = any;
type FhevmWindowType = any;

class FhevmAbortError extends Error { constructor(message = "FHEVM operation was cancelled") { super(message); this.name = "FhevmAbortError"; } }

function isFhevmWindowType(w: any, trace?: (...args: any[]) => void): w is FhevmWindowType { return Boolean(w && w.relayerSDK); }

const isFhevmInitialized = (): boolean => { if (!isFhevmWindowType(window, console.log)) return false; return window.relayerSDK.__initialized__ === true; };

const fhevmLoadSDK = () => { const loader = new RelayerSDKLoader({ trace: console.log }); return loader.load(); };

const fhevmInitSDK = async () => { if (!isFhevmWindowType(window, console.log)) throw new Error("window.relayerSDK is not available"); const result = await window.relayerSDK.initSDK(); (window as any).relayerSDK.__initialized__ = result; if (!result) throw new Error("initSDK failed"); };

async function getChainId(providerOrUrl: Eip1193Provider | string): Promise<number> { if (typeof providerOrUrl === "string") { const provider = new JsonRpcProvider(providerOrUrl); return Number((await provider.getNetwork()).chainId); } const chainId = await providerOrUrl.request({ method: "eth_chainId" }); return Number.parseInt(chainId as string, 16); }

async function getWeb3Client(rpcUrl: string) { const rpc = new JsonRpcProvider(rpcUrl); try { const version = await rpc.send("web3_clientVersion", []); return version; } finally { rpc.destroy(); } }

async function tryFetchFHEVMHardhatNodeRelayerMetadata(rpcUrl: string): Promise<{ ACLAddress: `0x${string}`; InputVerifierAddress: `0x${string}`; KMSVerifierAddress: `0x${string}`; } | undefined> {
  const version = await getWeb3Client(rpcUrl);
  if (typeof version !== "string" || !version.toLowerCase().includes("hardhat")) { return undefined; }
  try { const rpc = new JsonRpcProvider(rpcUrl); try { const metadata = await rpc.send("fhevm_relayer_metadata", []); return metadata; } finally { rpc.destroy(); } } catch { return undefined; }
}

async function tryFetchFHEVMHardhatNodeRelayerMetadataFromProvider(provider: Eip1193Provider): Promise<{ ACLAddress: `0x${string}`; InputVerifierAddress: `0x${string}`; KMSVerifierAddress: `0x${string}`; } | undefined> {
  try {
    const version = await provider.request({ method: "web3_clientVersion" as any });
    if (typeof version !== "string" || !version.toLowerCase().includes("hardhat")) { return undefined; }
  } catch {
    // ignore
  }
  try {
    const metadata = (await provider.request({ method: "fhevm_relayer_metadata" as any })) as any;
    if (metadata && typeof metadata === "object") { return metadata; }
  } catch {}
  return undefined;
}

type MockResolveResult = { isMock: true; chainId: number; rpcUrl: string };
type GenericResolveResult = { isMock: false; chainId: number; rpcUrl?: string };
type ResolveResult = MockResolveResult | GenericResolveResult;

async function resolve(providerOrUrl: Eip1193Provider | string, mockChains?: Record<number, string>): Promise<ResolveResult> {
  const chainId = await getChainId(providerOrUrl);
  let rpcUrl = typeof providerOrUrl === "string" ? providerOrUrl : undefined;
  const _mockChains: Record<number, string> = { 31337: "http://localhost:8545", ...(mockChains ?? {}) };
  if (Object.hasOwn(_mockChains, chainId)) { if (!rpcUrl) { rpcUrl = _mockChains[chainId]; } return { isMock: true, chainId, rpcUrl: rpcUrl! }; }
  return { isMock: false, chainId, rpcUrl };
}

export const createFhevmInstance = async (parameters: { provider: Eip1193Provider | string; mockChains?: Record<number, string>; signal: AbortSignal; onStatusChange?: (status: FhevmRelayerStatusType) => void; }): Promise<FhevmInstance> => {
  const throwIfAborted = () => { if (signal.aborted) throw new FhevmAbortError(); };
  const notify = (status: FhevmRelayerStatusType) => { if (onStatusChange) onStatusChange(status); };
  const { signal, onStatusChange, provider: providerOrUrl, mockChains } = parameters;

  const { isMock, rpcUrl, chainId } = await resolve(providerOrUrl, mockChains);

  if (isMock) {
    let fhevmRelayerMetadata = rpcUrl ? await tryFetchFHEVMHardhatNodeRelayerMetadata(rpcUrl) : undefined;
    if (!fhevmRelayerMetadata && typeof providerOrUrl !== "string") {
      fhevmRelayerMetadata = await tryFetchFHEVMHardhatNodeRelayerMetadataFromProvider(providerOrUrl as Eip1193Provider);
    }
    if (fhevmRelayerMetadata) {
      notify("creating");
      const fhevmMock = await import("./mock/fhevmMock");
      const mockInstance = await fhevmMock.fhevmMockCreateInstance({ rpcUrl: rpcUrl!, chainId, metadata: fhevmRelayerMetadata });
      throwIfAborted();
      return mockInstance;
    }
    // 回退：在浏览器可能因 CORS 无法获取元数据，直接使用基础 Mock 创建
    try {
      notify("creating");
      const fhevmMock = await import("./mock/fhevmMock");
      if (typeof fhevmMock.fhevmMockCreateInstanceBasic === "function") {
        const basicInstance = await (fhevmMock as any).fhevmMockCreateInstanceBasic({ rpcUrl: rpcUrl!, chainId });
        throwIfAborted();
        return basicInstance;
      }
    } catch {}
  }

  throwIfAborted();

  if (!isFhevmWindowType(window, console.log)) { notify("sdk-loading"); await fhevmLoadSDK(); throwIfAborted(); notify("sdk-loaded"); }
  if (!isFhevmInitialized()) { notify("sdk-initializing"); await fhevmInitSDK(); throwIfAborted(); notify("sdk-initialized"); }

  const relayerSDK = (window as unknown as FhevmWindowType).relayerSDK;
  const aclAddress = relayerSDK.SepoliaConfig.aclContractAddress;
  if (typeof aclAddress !== "string" || !isAddress(aclAddress)) { throw new Error(`Invalid address: ${aclAddress}`); }

  const pub = await publicKeyStorageGet(aclAddress);
  throwIfAborted();

  notify("creating");
  const instance = await relayerSDK.createInstance({ ...relayerSDK.SepoliaConfig, network: providerOrUrl, publicKey: pub.publicKey, publicParams: pub.publicParams });
  await publicKeyStorageSet(aclAddress, instance.getPublicKey(), instance.getPublicParams(2048));
  throwIfAborted();
  return instance;
};


