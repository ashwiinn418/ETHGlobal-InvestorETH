// The dashboard's only configuration: public values from the repo's .env, exposed by Vite as VITE_ variables.
function required(name: "VITE_ENS_ROOT_NAME" | "VITE_SEPOLIA_RPC_URL" | "VITE_MIRROR_NODE_URL"): string {
  const value = import.meta.env[name];
  if (!value) throw new Error(`Missing ${name} in .env`);
  return value;
}

export const config = {
  ensRootName: required("VITE_ENS_ROOT_NAME"),
  sepoliaRpcUrl: required("VITE_SEPOLIA_RPC_URL"),
  mirrorNodeUrl: required("VITE_MIRROR_NODE_URL").replace(/\/$/, ""),
};

// testnet.mirrornode.hedera.com -> testnet; used for HashScan links.
export const hederaNetwork = new URL(config.mirrorNodeUrl).hostname.split(".")[0] ?? "testnet";
