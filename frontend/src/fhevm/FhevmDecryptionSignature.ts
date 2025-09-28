import { ethers } from "ethers";

export type GenericStringStorage = {
  getItem: (k: string) => Promise<string | null> | string | null;
  setItem: (k: string, v: string) => Promise<void> | void;
  removeItem: (k: string) => Promise<void> | void;
};

type FhevmInstance = any;

export type EIP712Type = {
  domain: { chainId: number; name: string; verifyingContract: `0x${string}`; version: string };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  message: any;
  primaryType: string;
  types: { [key: string]: { name: string; type: string }[] };
};

export type FhevmDecryptionSignatureType = {
  publicKey: string;
  privateKey: string;
  signature: string;
  startTimestamp: number;
  durationDays: number;
  userAddress: `0x${string}`;
  contractAddresses: `0x${string}`[];
  eip712: EIP712Type;
};

function _timestampNow(): number { return Math.floor(Date.now() / 1000); }

class FhevmDecryptionSignatureStorageKey {
  #contractAddresses: `0x${string}`[];
  #userAddress: `0x${string}`;
  #publicKey: string | undefined;
  #key: string;
  constructor(instance: FhevmInstance, contractAddresses: string[], userAddress: string, publicKey?: string) {
    if (!ethers.isAddress(userAddress)) { throw new TypeError(`Invalid address ${userAddress}`); }
    const sorted = (contractAddresses as `0x${string}`[]).sort();
    const empty = instance.createEIP712(publicKey ?? ethers.ZeroAddress, sorted, 0, 0);
    const hash = ethers.TypedDataEncoder.hash(empty.domain, { UserDecryptRequestVerification: empty.types.UserDecryptRequestVerification }, empty.message);
    this.#contractAddresses = sorted; this.#userAddress = userAddress as `0x${string}`; this.#key = `${userAddress}:${hash}`;
  }
  get key() { return this.#key; }
}

export class FhevmDecryptionSignature {
  #publicKey: string;
  #privateKey: string;
  #signature: string;
  #startTimestamp: number;
  #durationDays: number;
  #userAddress: `0x${string}`;
  #contractAddresses: `0x${string}`[];
  #eip712: EIP712Type;

  private constructor(parameters: FhevmDecryptionSignatureType) {
    if (!FhevmDecryptionSignature.checkIs(parameters)) { throw new TypeError("Invalid FhevmDecryptionSignatureType"); }
    this.#publicKey = parameters.publicKey;
    this.#privateKey = parameters.privateKey;
    this.#signature = parameters.signature;
    this.#startTimestamp = parameters.startTimestamp;
    this.#durationDays = parameters.durationDays;
    this.#userAddress = parameters.userAddress;
    this.#contractAddresses = parameters.contractAddresses;
    this.#eip712 = parameters.eip712;
  }

  get publicKey() { return this.#publicKey; }
  get privateKey() { return this.#privateKey; }
  get signature() { return this.#signature; }
  get userAddress() { return this.#userAddress; }
  get contractAddresses() { return this.#contractAddresses; }
  get startTimestamp() { return this.#startTimestamp; }
  get durationDays() { return this.#durationDays; }

  static checkIs(s: unknown): s is FhevmDecryptionSignatureType {
    if (!s || typeof s !== "object") return false;
    // @ts-ignore
    if (!("publicKey" in s && typeof s.publicKey === "string")) return false;
    // @ts-ignore
    if (!("privateKey" in s && typeof s.privateKey === "string")) return false;
    // @ts-ignore
    if (!("signature" in s && typeof s.signature === "string")) return false;
    // @ts-ignore
    if (!("startTimestamp" in s && typeof s.startTimestamp === "number")) return false;
    // @ts-ignore
    if (!("durationDays" in s && typeof s.durationDays === "number")) return false;
    // @ts-ignore
    if (!("contractAddresses" in s && Array.isArray(s.contractAddresses))) return false;
    // @ts-ignore
    if (!("userAddress" in s && typeof s.userAddress === "string" && s.userAddress.startsWith("0x"))) return false;
    // @ts-ignore
    if (!("eip712" in s && typeof s.eip712 === "object" && s.eip712 !== null)) return false;
    return true;
  }

  toJSON() {
    return {
      publicKey: this.#publicKey,
      privateKey: this.#privateKey,
      signature: this.#signature,
      startTimestamp: this.#startTimestamp,
      durationDays: this.#durationDays,
      userAddress: this.#userAddress,
      contractAddresses: this.#contractAddresses,
      eip712: this.#eip712,
    };
  }

  static fromJSON(json: unknown) {
    const data = typeof json === "string" ? JSON.parse(json) : json;
    return new FhevmDecryptionSignature(data as FhevmDecryptionSignatureType);
  }

  equals(s: FhevmDecryptionSignatureType) { return s.signature === this.#signature; }
  isValid(): boolean { return _timestampNow() < this.#startTimestamp + this.#durationDays * 24 * 60 * 60; }

  async saveToGenericStringStorage(storage: GenericStringStorage, instance: FhevmInstance, withPublicKey: boolean) {
    try {
      const value = JSON.stringify(this);
      const storageKey = new FhevmDecryptionSignatureStorageKey(instance, this.#contractAddresses, this.#userAddress, withPublicKey ? this.#publicKey : undefined);
      await storage.setItem(storageKey.key, value);
    } catch {
      // ignore
    }
  }

  static async loadFromGenericStringStorage(storage: GenericStringStorage, instance: FhevmInstance, contractAddresses: string[], userAddress: string, publicKey?: string): Promise<FhevmDecryptionSignature | null> {
    try {
      const storageKey = new FhevmDecryptionSignatureStorageKey(instance, contractAddresses, userAddress, publicKey);
      const result = await storage.getItem(storageKey.key);
      if (!result) return null;
      try {
        const kps = FhevmDecryptionSignature.fromJSON(result);
        if (!kps.isValid()) return null;
        return kps;
      } catch { return null; }
    } catch { return null; }
  }

  static async new(instance: FhevmInstance, contractAddresses: string[], publicKey: string, privateKey: string, signer: ethers.Signer): Promise<FhevmDecryptionSignature | null> {
    try {
      const userAddress = (await signer.getAddress()) as `0x${string}`;
      const startTimestamp = _timestampNow();
      const durationDays = 365;
      const eip712 = instance.createEIP712(publicKey, contractAddresses, startTimestamp, durationDays);
      const signature = await signer.signTypedData(eip712.domain, { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification }, eip712.message);
      return new FhevmDecryptionSignature({ publicKey, privateKey, contractAddresses: contractAddresses as `0x${string}`[], startTimestamp, durationDays, signature, eip712: eip712 as EIP712Type, userAddress });
    } catch { return null; }
  }

  static async loadOrSign(
    instance: FhevmInstance,
    contractAddresses: string[],
    signer: ethers.Signer,
    storage: GenericStringStorage,
    keyPair?: { publicKey: string; privateKey: string }
  ): Promise<FhevmDecryptionSignature | null> {
    const userAddress = (await signer.getAddress()) as `0x${string}`;
    const cached: FhevmDecryptionSignature | null = await FhevmDecryptionSignature.loadFromGenericStringStorage(storage, instance, contractAddresses, userAddress, keyPair?.publicKey);
    if (cached) return cached;
    const { publicKey, privateKey } = keyPair ?? (instance.generateKeypair ? instance.generateKeypair() : { publicKey: "", privateKey: "" });
    const sig = await FhevmDecryptionSignature.new(instance, contractAddresses, publicKey, privateKey, signer);
    if (!sig) return null;
    await sig.saveToGenericStringStorage(storage, instance, Boolean(keyPair?.publicKey));
    return sig;
  }
}

