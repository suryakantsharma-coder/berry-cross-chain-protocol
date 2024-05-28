import type { Provider } from "ethers";
import { JsonRpcProvider } from "ethers";
import type { Chain } from "viem";
import chains from "./networks";

const baseRPC = "https://base.llamarpc.com";
const arbitrumRPC = "https://arbitrum.llamarpc.com";

function getRPCUrl(chain: Chain): string {
    switch (chain.name) {
        case chains.base.name: return baseRPC;
        case chains.arbitrum.name: return arbitrumRPC;
        default: throw Error("Invalid Chain");
    }
}

async function getProvider(chain: Chain): Promise<Provider> {
    return new JsonRpcProvider(getRPCUrl(chain), {name: chain.name, chainId: chain.id});
}

export default getProvider;