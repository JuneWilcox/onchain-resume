import React, { useMemo, useState } from "react";
import { ethers } from "ethers";
import { useFhevm } from "../fhevm/useFhevm";
import { FhevmDecryptionSignature } from "../fhevm/FhevmDecryptionSignature";

type DeploymentInfo = {
  address: `0x${string}`;
  abi: any[];
};

// 由脚本生成
import { ResumeNFTABI } from "../abi/ResumeNFTABI";
import { ResumeNFTAddresses } from "../abi/ResumeNFTAddresses";

function getResumeByChainId(chainId: number | undefined): DeploymentInfo {
  const d = ResumeNFTAddresses.find((x) => x.chainId === chainId);
  if (!d) return { address: "0x0000000000000000000000000000000000000000", abi: ResumeNFTABI.abi } as DeploymentInfo;
  return { address: d.address as `0x${string}`, abi: ResumeNFTABI.abi };
}

// 样式常量
const styles = {
  container: {
    minHeight: '100vh',
    padding: '2rem 1rem',
    background: 'transparent',
    fontFamily: 'Inter, sans-serif',
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '2rem',
  },
  title: {
    color: 'white',
    fontSize: 'clamp(1.5rem, 5vw, 2.5rem)',
    fontWeight: '700',
    margin: '0 0 0.5rem 0',
    textShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 'clamp(0.9rem, 3vw, 1.1rem)',
    margin: '0',
    fontWeight: '400',
  },
  card: {
    background: 'rgba(255,255,255,0.95)',
    borderRadius: 'clamp(12px, 4vw, 20px)',
    padding: 'clamp(1rem, 4vw, 2rem)',
    marginBottom: '2rem',
    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255,255,255,0.2)',
  },
  cardTitle: {
    fontSize: 'clamp(1.2rem, 4vw, 1.5rem)',
    fontWeight: '600',
    color: '#2d3748',
    marginBottom: '1.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  buttonGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  button: {
    padding: 'clamp(0.75rem, 3vw, 1rem) clamp(1rem, 3vw, 1.5rem)',
    borderRadius: '12px',
    border: 'none',
    fontSize: 'clamp(0.9rem, 2.5vw, 1rem)',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    textAlign: 'left' as const,
    background: '#667eea',
    color: 'white',
    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
  },
  buttonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
    transform: 'none !important',
  },
  buttonHover: {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(102, 126, 234, 0.6)',
  },
  input: {
    padding: 'clamp(0.5rem, 2vw, 0.75rem) clamp(0.75rem, 2vw, 1rem)',
    borderRadius: '8px',
    border: '2px solid #e2e8f0',
    fontSize: 'clamp(0.9rem, 2.5vw, 1rem)',
    width: '100%',
    marginBottom: '1rem',
    transition: 'border-color 0.3s ease',
  },
  inputFocus: {
    borderColor: '#667eea',
    outline: 'none',
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1rem',
    marginBottom: '1rem',
  },
  infoItem: {
    background: '#f7fafc',
    padding: 'clamp(0.75rem, 2vw, 1rem)',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
  },
  infoLabel: {
    fontSize: 'clamp(0.75rem, 2vw, 0.875rem)',
    color: '#718096',
    marginBottom: '0.25rem',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 'clamp(0.8rem, 2.5vw, 0.9rem)',
    color: '#2d3748',
    fontFamily: 'monospace',
    wordBreak: 'break-all' as const,
  },
  status: {
    padding: 'clamp(0.75rem, 2vw, 1rem)',
    borderRadius: '8px',
    fontSize: 'clamp(0.8rem, 2.5vw, 0.9rem)',
    fontWeight: '500',
  },
  statusSuccess: {
    background: '#c6f6d5',
    color: '#22543d',
    border: '1px solid #9ae6b4',
  },
  statusError: {
    background: '#fed7d7',
    color: '#742a2a',
    border: '1px solid #feb2b2',
  },
  statusInfo: {
    background: '#bee3f8',
    color: '#2a4365',
    border: '1px solid #90cdf4',
  },
  tooltip: {
    fontSize: 'clamp(0.7rem, 2vw, 0.8rem)',
    color: '#718096',
    marginTop: '0.25rem',
    fontStyle: 'italic',
  }
};

export const App = () => {
  const [provider, setProvider] = useState<ethers.Eip1193Provider | undefined>(undefined);
  const [chainId, setChainId] = useState<number | undefined>(undefined);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | undefined>(undefined);
  const [userAddress, setUserAddress] = useState<`0x${string}` | undefined>(undefined);

  const { instance } = useFhevm({
    provider,
    chainId,
    enabled: true,
    initialMockChains: { 31337: "http://127.0.0.1:8545", 1337: "http://127.0.0.1:8545" },
  });

  const resume = useMemo(() => getResumeByChainId(chainId), [chainId]);

  const [tokenIdForQuery, setTokenIdForQuery] = useState<string>("1");
  const [countHandle, setCountHandle] = useState<string>("");
  const [clearCount, setClearCount] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<string>("");

  // 连接 MetaMask 钱包
  const connect = async () => {
    if (!window.ethereum) {
      setMessage("请先安装 MetaMask 钱包");
      return;
    }

    setIsLoading("connect");
    try {
      const eth = window.ethereum as unknown as ethers.Eip1193Provider;
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      const provider = new ethers.BrowserProvider(eth);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();
      setProvider(eth);
      setSigner(signer);
      setUserAddress((accounts[0] as `0x${string}`) ?? undefined);
      setChainId(Number(network.chainId));
      setMessage("✅ 钱包连接成功！");
    } catch (error) {
      setMessage("❌ 钱包连接失败");
      console.error(error);
    } finally {
      setIsLoading("");
    }
  };

  // 铸造简历 NFT
  const mint = async () => {
    if (!signer) return;

    setIsLoading("mint");
    try {
      const c = new ethers.Contract(resume.address, resume.abi, signer);
      const tx = await c.mintResume(await signer.getAddress(), "", "");
      setMessage(`⏳ 等待交易确认: ${tx.hash}`);
      const rc = await tx.wait();
      setMessage(`✅ 简历铸造成功！状态: ${rc?.status}`);
    } catch (error) {
      setMessage("❌ 铸造失败");
      console.error(error);
    } finally {
      setIsLoading("");
    }
  };

  // 背书功能
  const endorse = async (v: number) => {
    if (!instance || !signer) return;

    setIsLoading("endorse");
    try {
      const c = new ethers.Contract(resume.address, resume.abi, signer);
      const tokenId = BigInt(tokenIdForQuery || "1");
      const input = instance.createEncryptedInput(resume.address, (await signer.getAddress()) as `0x${string}`);
      input.add32(v);
      const enc = await input.encrypt();
      const tx = await c.endorse(tokenId, enc.handles[0], enc.inputProof);
      setMessage(`⏳ 等待背书交易确认: ${tx.hash}`);
      const rc = await tx.wait();
      setMessage(`✅ 背书成功！状态: ${rc?.status}`);
    } catch (error) {
      setMessage("❌ 背书失败");
      console.error(error);
    } finally {
      setIsLoading("");
    }
  };

  // 刷新加密句柄
  const refreshHandle = async () => {
    if (!signer) return;

    setIsLoading("refresh");
    try {
      const c = new ethers.Contract(resume.address, resume.abi, signer);
      const tokenId = BigInt(tokenIdForQuery || "1");
      const h = await c.getEncryptedEndorseCount(tokenId);
      setCountHandle(h);
      setMessage("✅ 句柄获取成功");
    } catch (error) {
      setMessage("❌ 获取句柄失败");
      console.error(error);
    } finally {
      setIsLoading("");
    }
  };

  // 解密背书数量
  const decrypt = async () => {
    if (!instance || !signer || !countHandle) return;

    setIsLoading("decrypt");
    try {
      const sig = await FhevmDecryptionSignature.loadOrSign(
        instance,
        [resume.address],
        signer,
        {
          async getItem(k: string) { return localStorage.getItem(k); },
          async setItem(k: string, v: string) { localStorage.setItem(k, v); },
          async removeItem(k: string) { localStorage.removeItem(k); }
        }
      );
      if (!sig) {
        setMessage("❌ 签名失败");
        return;
      }

      const res = await instance.userDecrypt(
        [{ handle: countHandle, contractAddress: resume.address }],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );
      setClearCount(String(res[countHandle] ?? ""));
      setMessage("✅ 解密成功！");
    } catch (error) {
      setMessage("❌ 解密失败");
      console.error(error);
    } finally {
      setIsLoading("");
    }
  };

  const getStatusStyle = () => {
    if (message.includes("✅")) return { ...styles.status, ...styles.statusSuccess };
    if (message.includes("❌")) return { ...styles.status, ...styles.statusError };
    if (message.includes("⏳")) return { ...styles.status, ...styles.statusInfo };
    return styles.status;
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>📄 简历 NFT 应用</h1>
        <p style={styles.subtitle}>基于 FHEVM 的隐私保护简历背书系统</p>
      </header>

      {/* 钱包连接和基础操作 */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>🔗 钱包连接</h2>
        <div style={styles.buttonGrid}>
          <button
            style={{
              ...styles.button,
              ...(isLoading === "connect" ? styles.buttonDisabled : {}),
              background: userAddress ? '#48bb78' : '#667eea'
            }}
            onClick={connect}
            disabled={isLoading === "connect"}
          >
            {isLoading === "connect" ? "⏳" : userAddress ? "✅" : "🔗"} 连接 MetaMask
          </button>
          <div style={styles.tooltip}>
            连接您的 MetaMask 钱包以开始使用应用
          </div>
        </div>

        {userAddress && (
          <div style={styles.buttonGrid}>
            <button
              style={{
                ...styles.button,
                ...(isLoading === "mint" ? styles.buttonDisabled : {}),
                background: '#9f7aea'
              }}
              onClick={mint}
              disabled={!signer || !resume.address || isLoading === "mint"}
            >
              {isLoading === "mint" ? "⏳" : "🏆"} 铸造简历 NFT
            </button>
            <div style={styles.tooltip}>
              为您的地址铸造一个新的简历 NFT 代币
            </div>
          </div>
        )}
      </div>

      {/* 背书操作 */}
      {userAddress && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>⭐ 背书操作</h2>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#2d3748' }}>
              简历 Token ID:
            </label>
            <input
              style={styles.input}
              placeholder="输入简历的 Token ID"
              value={tokenIdForQuery}
              onChange={(e) => setTokenIdForQuery(e.target.value)}
            />
          </div>

          <div style={styles.buttonGrid}>
            <button
              style={{
                ...styles.button,
                ...(isLoading === "endorse" ? styles.buttonDisabled : {}),
                background: '#ed8936'
              }}
              onClick={() => endorse(1)}
              disabled={!signer || !instance || isLoading === "endorse"}
            >
              {isLoading === "endorse" ? "⏳" : "👍"} 背书 +1
            </button>
            <div style={styles.tooltip}>
              为指定简历添加正面背书（隐私保护）
            </div>

            <button
              style={{
                ...styles.button,
                ...(isLoading === "refresh" ? styles.buttonDisabled : {}),
                background: '#4299e1'
              }}
              onClick={refreshHandle}
              disabled={!signer || isLoading === "refresh"}
            >
              {isLoading === "refresh" ? "⏳" : "🔄"} 刷新句柄
            </button>
            <div style={styles.tooltip}>
              获取当前简历的加密背书数量句柄
            </div>

            <button
              style={{
                ...styles.button,
                ...(isLoading === "decrypt" ? styles.buttonDisabled : {}),
                background: '#38a169'
              }}
              onClick={decrypt}
              disabled={!instance || !countHandle || isLoading === "decrypt"}
            >
              {isLoading === "decrypt" ? "⏳" : "🔓"} 解密数量
            </button>
            <div style={styles.tooltip}>
              解密并查看实际的背书数量
            </div>
          </div>
        </div>
      )}

      {/* 合约和用户信息 */}
      {userAddress && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>📊 合约信息</h2>
          <div style={styles.infoGrid}>
            <div style={styles.infoItem}>
              <div style={styles.infoLabel}>合约地址</div>
              <div style={styles.infoValue}>{resume.address}</div>
            </div>
            <div style={styles.infoItem}>
              <div style={styles.infoLabel}>用户地址</div>
              <div style={styles.infoValue}>{userAddress}</div>
            </div>
            <div style={styles.infoItem}>
              <div style={styles.infoLabel}>网络 ID</div>
              <div style={styles.infoValue}>{chainId || "未连接"}</div>
            </div>
          </div>

          {countHandle && (
            <div style={styles.infoGrid}>
              <div style={styles.infoItem}>
                <div style={styles.infoLabel}>加密句柄</div>
                <div style={styles.infoValue}>{countHandle}</div>
              </div>
              <div style={styles.infoItem}>
                <div style={styles.infoLabel}>解密数量</div>
                <div style={styles.infoValue}>{clearCount || "未解密"}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 状态消息 */}
      {message && (
        <div style={getStatusStyle()}>
          {message}
        </div>
      )}
    </div>
  );
};

declare global {
  interface Window {
    ethereum?: unknown;
  }
}


