import { JsonRpcProvider } from "ethers";

export async function fhevmMockCreateInstance(parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: { ACLAddress: `0x${string}`; InputVerifierAddress: `0x${string}`; KMSVerifierAddress: `0x${string}` };
}): Promise<any> {
  const { MockFhevmInstance } = await import("@fhevm/mock-utils");
  const provider = new JsonRpcProvider(parameters.rpcUrl);
  const instance = await MockFhevmInstance.create(provider, provider, {
    aclContractAddress: parameters.metadata.ACLAddress,
    chainId: parameters.chainId,
    gatewayChainId: 55815,
    inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
    kmsContractAddress: parameters.metadata.KMSVerifierAddress,
    verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
    verifyingContractAddressInputVerification: "0x812b06e1CDCE800494b79fFE4f925A504a9A9810",
  });
  return instance;
}

// 基础回退：当浏览器 CORS 阻止获取元数据时，仍允许创建可用的本地 mock 实例
export async function fhevmMockCreateInstanceBasic(parameters: { rpcUrl: string; chainId: number }): Promise<any> {
  const { MockFhevmInstance, FhevmMockProvider } = await import("@fhevm/mock-utils");
  const provider = new JsonRpcProvider(parameters.rpcUrl);
  // 使用缺省占位地址创建一个最简可用实例（仅用于前端本地开发回退）
  const instance = await MockFhevmInstance.create(provider as any, provider as any, {
    aclContractAddress: "0x0000000000000000000000000000000000000001",
    chainId: parameters.chainId,
    gatewayChainId: 55815,
    inputVerifierContractAddress: "0x0000000000000000000000000000000000000002",
    kmsContractAddress: "0x0000000000000000000000000000000000000003",
    verifyingContractAddressDecryption: "0x0000000000000000000000000000000000000004",
    verifyingContractAddressInputVerification: "0x0000000000000000000000000000000000000005",
  });
  return instance;
}


