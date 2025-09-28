type TraceType = (...args: unknown[]) => void;

function isFhevmWindowType(w: any, trace?: TraceType) {
  const ok = Boolean(w && w.relayerSDK);
  if (!ok && trace) trace("[RelayerSDKLoader] invalid window.relayerSDK");
  return ok;
}

export class RelayerSDKLoader {
  private _trace?: TraceType;
  private _sdkUrl: string;

  constructor(parameters?: { trace?: TraceType; sdkUrl?: string }) {
    this._trace = parameters?.trace;
    this._sdkUrl = parameters?.sdkUrl ?? "https://unpkg.com/@zama-fhe/relayer-sdk/dist/browser/global.min.js";
  }

  public load(): Promise<void> {
    if (typeof window === "undefined") return Promise.reject(new Error("only in browser"));
    const SDK_CDN_URL = this._sdkUrl;
    if ("relayerSDK" in window) {
      if (!isFhevmWindowType(window, this._trace)) throw new Error("Unable to load FHEVM Relayer SDK");
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const existingScript = document.querySelector(`script[src="${SDK_CDN_URL}"]`);
      if (existingScript) {
        if (!isFhevmWindowType(window, this._trace)) reject(new Error("Relayer SDK invalid on window"));
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = SDK_CDN_URL;
      script.type = "text/javascript";
      script.async = true;
      script.onload = () => {
        if (!isFhevmWindowType(window, this._trace)) {
          reject(new Error(`Relayer SDK loaded from ${SDK_CDN_URL} but invalid window object.`));
        }
        resolve();
      };
      script.onerror = () => reject(new Error(`Failed to load Relayer SDK from ${SDK_CDN_URL}`));
      document.head.appendChild(script);
    });
  }
}


