import type { Chain } from "viem";
import getProvider from "../../utils/transport";
import {Contract} from "ethers";
import type { Provider } from "ethers";
import { StargateAdapterAbi, StargateLibraryAbi } from "../ABI";
import type { AddressLike } from "ethers";
import chains from "../../utils/networks";
import type { BytesLike } from "ethers";

interface StargateFeeReesponse {
    amountMin: bigint;
    gasNeeded: bigint;
}

export async function getStargateFee(dstChain: Chain, srcChain: Chain, amount: bigint, sender: AddressLike, bundledIntent: BytesLike, gasRequired: bigint): Promise<StargateFeeReesponse> {
    const dstProvider = await getProvider(dstChain);
    const srcProvider = await getProvider(srcChain);

    // get stargate contracts
    const dstStargateLibrary = getStargateLibrary(dstProvider, dstChain);
    const dstStargateAdapter = getStargateAdapter(dstProvider, dstChain);

    const srcStargateLibrary = getStargateLibrary(srcProvider, srcChain);
    const srcStargateAdapter = getStargateAdapter(srcProvider, srcChain);

    // calculate fees
    const feeResponse = await srcStargateLibrary
        .getFees(
            getStargatePoolId(), // srcPoolId
            getStargatePoolId(), // dstPoolId
            getStargateChainId(dstChain), // dstChainId
            await srcStargateAdapter.getAddress(), // from
            amount // amountSD
        );

    // calculate minimum amount
    const amountMin = amount - feeResponse.eqFee - feeResponse.protocolFee;

    // get gas fee needed
    const gasFeeResponse = await srcStargateAdapter.getFee(
        getStargateChainId(dstChain), // dst chain ID
        1,
        sender,
        gasRequired, // extra gas to send
        0, // dust amount
        bundledIntent
    );

    return {amountMin, gasNeeded: gasFeeResponse[0]}
}

export function getStargateLibrary(provider: Provider, chain: Chain): Contract {
    const address = getStargateLibraryAddress(chain);
    const abi = StargateLibraryAbi;
    return new Contract(address, abi, provider);
}

export function getStargateLibraryAddress(chain: Chain): string {
    switch(chain.name) {
        case chains.base.name: return BaseStargateConfig.stargateLibrary;
        case chains.arbitrum.name: return ArbitrumStargateConfig.stargateLibrary;
        default: throw Error("Invalid Chain");
    }
}

export function getStargateAdapter(provider: Provider, chain: Chain): Contract {
    const address = getStargateAdapterAddress(chain);
    const abi = StargateAdapterAbi;
    return new Contract(address, abi, provider);
}

export function getStargateAdapterAddress(chain: Chain): string {
    switch(chain.name) {
        case chains.base.name: return BaseStargateConfig.stargateAdapter;
        case chains.arbitrum.name: return ArbitrumStargateConfig.stargateAdapter;
        default: throw Error("Invalid Chain");
    }
}

export function getStargateChainId(chain: Chain): number {
    switch(chain.name) {
        case chains.base.name: return BaseStargateConfig.chainId;
        case chains.arbitrum.name: return ArbitrumStargateConfig.chainId;
        default: throw Error("Invalid Chain");
    }
}

export function getStargatePoolId(): number {
    return EthTokenStargateConfig.poolId;
}

export const EthereumStargateConfig = {
    chainId: 101,
    stargateAdapter: "0xD408a20f1213286fB3158a2bfBf5bFfAca8bF269",
    sushiXSwap: "0x804b526e5bf4349819fe2db65349d0825870f8ee",
    stargateLibrary: "0x8C3085D9a554884124C998CDB7f6d7219E9C1e6F"
}

export const BaseStargateConfig = {
    chainId: 184,
    stargateAdapter: "0xD408a20f1213286fB3158a2bfBf5bFfAca8bF269",
    sushiXSwap: "0x804b526e5bf4349819fe2db65349d0825870f8ee",
    stargateLibrary: "0x9d1b1669c73b033dfe47ae5a0164ab96df25b944"
}

export const ArbitrumStargateConfig = {
    chainId: 110,
    stargateAdapter: "0xFF51a7C624Eb866917102707F3dA8bFb99Db8692",
    sushiXSwap: "0x804b526e5bf4349819fe2db65349d0825870f8ee",
    stargateLibrary: "0x1cF31666c06ac3401ed0C1c6346C4A9425dd7De4"
}

export const EthTokenStargateConfig = {
    poolId: 13
}

// // chain IDs
// Ethereum: 101

// BNB: 102

// Avalanche: 106

// Polygon: 109

// Arbitrum: 110

// Optimism: 111

// Fantom: 112

// Metis: 151

// Base: 184

// Linea: 183

// Kava: 177

// Mantle: 181

// // pool IDs
// USDC: 1

// USDT: 2

// DAI: 3

// FRAX: 7

// USDD: 11

// ETH: 13

// sUSD: 14

// LUSD: 15

// MAI: 16

// METIS: 17

// metis.USDT: 19

// mETH: 22

// const 

// Ethereum	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0xD408a20f1213286fB3158a2bfBf5bFfAca8bF269

// 0xFF51a7C624Eb866917102707F3dA8bFb99Db8692

// BSC	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0xFF51a7C624Eb866917102707F3dA8bFb99Db8692

// 0xbF3B71decBCEFABB3210B9D8f18eC22e0556f5F0

// Avalanche	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0xFF51a7C624Eb866917102707F3dA8bFb99Db8692

// 0xbF3B71decBCEFABB3210B9D8f18eC22e0556f5F0

// Polygon	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0x1719DEf1BF8422a777f2442bcE704AC4Fb20c7f0

// 0x1B4eb3e90dA47ff898d2cda40B5750721886E850

// Arbitrum	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0xFF51a7C624Eb866917102707F3dA8bFb99Db8692

// 0x454714482cA38fBBcE7fC76D96Ba1CE2028A4fF6

// Optimism	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0xA62eC622DbA415Aa94110739B1f951B1202Cf322

// 0xbF3B71decBCEFABB3210B9D8f18eC22e0556f5F0

// Base	
// 0x804b526e5bf4349819fe2db65349d0825870f8ee

// 0xD408a20f1213286fB3158a2bfBf5bFfAca8bF269

// 0xFF51a7C624Eb866917102707F3dA8bFb99Db8692

// Fantom	
// 0x804b526e5bF4349819fe2Db65349d0825870F8Ee

// 0xbF3B71decBCEFABB3210B9D8f18eC22e0556f5F0

// 0x454714482cA38fBBcE7fC76D96Ba1CE2028A4fF6

// Linea	
// 0x804b526e5bF4349819fe2Db65349d0825870F8Ee

// 0xA62eC622DbA415Aa94110739B1f951B1202Cf322

// 0xbF3B71decBCEFABB3210B9D8f18eC22e0556f5F0

// Kava	
// 0xD5607d184b1D6ecbA94A07c217497FE9346010D9

// 0x891f29AA86aB4E1F4798795378B5E763aA232EF6

// 0xEfb2b93B2a039A227459AAD0572a019Aba8eA69d

// Metis	
// 0x804b526e5bF4349819fe2Db65349d0825870F8Ee

// 0xDf1cfEc0DCF05bf647FbfbE12ea550Baa102E195