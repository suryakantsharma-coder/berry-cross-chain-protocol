import type { TransactionReceipt } from "ethers";
import type { Provider } from "ethers";
import { Contract, ethers } from "ethers";
import type { BytesLike } from "ethers";
import type { Chain } from "viem";
import { SushiXSwapAbi } from "./ABI";
import { ArbitrumStargateConfig, BaseStargateConfig, getStargateAdapter, getStargateAdapterAddress, getStargateChainId, getStargateFee, getStargatePoolId } from "./adapters/StargateAdapter";
import chains from "../utils/networks";
import getProvider from "../utils/transport";
import type { Signer } from "ethers";
import type { BridgeParams } from "./types";
import { NATIVE_ADDRESS } from "./constants";

export async function bridge(dstChain: Chain, srcChain: Chain, amount: bigint, bundledIntent: BytesLike, signer: Signer, target: string, gasRequired: bigint): Promise<TransactionReceipt> {
    const sender = await signer.getAddress();
    // const payloadData = createPayloadData(target, 0n, bundledIntent);
    const payloadData = bundledIntent;
    // note: currently we cannot directly implement any intent using sushiXSwap, but sushiXSwap does have option to execute intent
    // but the target needs to to implement sgReceive function
    // const payloadData = "0x";
    // gasRequired = 0n;
    const stargateFeeResoponse = await getStargateFee(dstChain, srcChain, amount, sender, payloadData, gasRequired);
    const sushixswap = getSushiXSwap(signer, srcChain);
    const finalValue = stargateFeeResoponse.gasNeeded + amount;
    const txOptions = {
        value: finalValue * 105n / 100n // adding extra 5%
    }
    const bridgeParams = createBridgeParams(srcChain, dstChain, amount, stargateFeeResoponse.amountMin, sender, target, gasRequired);
    console.log({bridgeParams});
    const tx = await sushixswap.bridge(
        bridgeParams,
        sender, // _refundAddress
        "0x", // _swapPayload
        payloadData, // _payloadData
        txOptions
    );
    return await tx.wait();
}

function createBridgeParams(srcChain: Chain, dstChain: Chain, amount: bigint, amountMin: bigint, sender: string, target: string, gasRequired: bigint): BridgeParams {
    console.log("Creating Bridge Params");
    const stargateEncodedParams = createStargateAdapterParams(dstChain, amount, amountMin, target, gasRequired);
    console.log({stargateEncodedParams})
    return {
        refId: "0x0000",
        adapter: getStargateAdapterAddress(srcChain),
        tokenIn: NATIVE_ADDRESS,
        amountIn: amount,
        to: target,
        adapterData: stargateEncodedParams
    }
}

function createStargateAdapterParams(dstChain: Chain, amount: bigint, amountMin: bigint, target: string, gasRequired: bigint): BytesLike {
    console.log("Encoding Stargate Adapter data");
    return ethers.AbiCoder.defaultAbiCoder().encode(
        [
            "uint16",
            "address",
            "uint256",
            "uint256",
            "uint256",
            "uint256",
            "uint256",
            "address",
            "address",
            "uint256"
        ],
        [
            getStargateChainId(dstChain), // dstChainId - op
            NATIVE_ADDRESS, // token
            getStargatePoolId(), // srcPoolId
            getStargatePoolId(), // dstPoolId
            amount, // amount
            amountMin, // amountMin,
            0, // dustAmount
            target, // receiver
            target, // to
            gasRequired // gas
        ]
    )
}

function createPayloadData(target: string, gasLimit: bigint, data: BytesLike): BytesLike {
    return ethers.AbiCoder.defaultAbiCoder().encode(
        [
            "address",
            "uint256",
            "bytes"
        ],
        [
            target,
            gasLimit,
            data
        ]
    )
}

function getSushiXSwap(providerOrSigner: Provider | Signer, chain: Chain): Contract {
    const address = getSushiXSwapAddress(chain);
    const abi = SushiXSwapAbi;
    return new Contract(address, abi, providerOrSigner);
}

function getSushiXSwapAddress(chain: Chain): string {
    switch (chain.name) {
        case chains.base.name: return BaseStargateConfig.sushiXSwap;
        case chains.arbitrum.name: return ArbitrumStargateConfig.sushiXSwap;
        default: throw Error("Invalid Chain");
    }
}
