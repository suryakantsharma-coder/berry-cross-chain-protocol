import type { BytesLike } from "ethers";
import type { AddressLike } from "ethers";

export interface StargateTeleportParams {
    dstChainId: number; // stargate dst chain id
    token: AddressLike; // token getting bridged
    srcPoolId: bigint; // stargate src pool id
    dstPoolId: bigint; // stargate dst pool id
    amount: bigint; // amount to bridge
    amountMin: bigint; // amount to bridge minimum
    dustAmount: bigint; // native token to be received on dst chain
    receiver: AddressLike; // detination address for sgReceive
    to: AddressLike; // address for fallback tranfers on sgReceive
    gas: bigint; // extra gas to be sent for dst chain operations
}

export interface BridgeParams {
    refId: BytesLike;
    adapter: AddressLike;
    tokenIn: AddressLike;
    amountIn: bigint;
    to: AddressLike;
    adapterData: BytesLike;
}

export interface PayloadData {
    target: AddressLike;
    gasLimit: bigint;
    targetData: BytesLike;
}