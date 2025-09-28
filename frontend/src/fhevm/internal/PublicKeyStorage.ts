import { openDB, type IDBPDatabase, type DBSchema } from "idb";

interface PublicParamsDB extends DBSchema {
  paramsStore: {
    key: `0x${string}`;
    value: { poly_modulus_degree: number; coeff_modulus: string[]; plain_modulus: string };
  };
  publicKeyStore: {
    key: `0x${string}`;
    value: { publicKeyId: string; publicKey: Uint8Array };
  };
}

let __dbPromise: Promise<IDBPDatabase<PublicParamsDB>> | undefined = undefined;

async function _getDB(): Promise<IDBPDatabase<PublicParamsDB> | undefined> {
  if (__dbPromise) return __dbPromise;
  if (typeof window === "undefined") return undefined;
  __dbPromise = openDB<PublicParamsDB>("fhevm", 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("paramsStore")) db.createObjectStore("paramsStore", { keyPath: "acl" as any });
      if (!db.objectStoreNames.contains("publicKeyStore")) db.createObjectStore("publicKeyStore", { keyPath: "acl" as any });
    },
  }) as any;
  return __dbPromise;
}

type FhevmInstanceConfigPublicParams = Record<"2048", { poly_modulus_degree: number; coeff_modulus: string[]; plain_modulus: string }>;
type FhevmInstanceConfigPublicKey = { data: Uint8Array | null; id: string | null };

export async function publicKeyStorageGet(aclAddress: `0x${string}`): Promise<{ publicKey?: FhevmInstanceConfigPublicKey; publicParams: FhevmInstanceConfigPublicParams | null; }> {
  const db = await _getDB();
  if (!db) return { publicParams: null } as any;

  let storedPublicKey: { publicKeyId: string; publicKey: Uint8Array } | null = null;
  try {
    const pk = await (db as any).get("publicKeyStore", aclAddress);
    if (pk?.value) storedPublicKey = pk.value;
  } catch {}

  let storedPublicParams: { poly_modulus_degree: number; coeff_modulus: string[]; plain_modulus: string } | null = null;
  try {
    const pp = await (db as any).get("paramsStore", aclAddress);
    if (pp?.value) storedPublicParams = pp.value;
  } catch {}

  const publicKeyData = storedPublicKey?.publicKey;
  const publicKeyId = storedPublicKey?.publicKeyId;
  const publicParams = storedPublicParams ? { "2048": storedPublicParams } as FhevmInstanceConfigPublicParams : null;
  let publicKey: FhevmInstanceConfigPublicKey | undefined = undefined;
  if (publicKeyId && publicKeyData) publicKey = { id: publicKeyId, data: publicKeyData };

  return { ...(publicKey !== undefined && { publicKey }), publicParams } as any;
}

export async function publicKeyStorageSet(aclAddress: `0x${string}`, publicKey: { publicKeyId: string; publicKey: Uint8Array } | null, publicParams: { poly_modulus_degree: number; coeff_modulus: string[]; plain_modulus: string } | null) {
  const db = await _getDB();
  if (!db) return;
  if (publicKey) await (db as any).put("publicKeyStore", { acl: aclAddress, value: publicKey });
  if (publicParams) await (db as any).put("paramsStore", { acl: aclAddress, value: publicParams });
}


