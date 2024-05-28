import { Wallet, getBytes, parseEther } from "ethers";
import { ZeroAddress } from "ethers";
import { AlchemyProvider } from "ethers";
import { Contract } from "ethers";
import type { BaseWallet } from "ethers";
import type { BerryBridgeParams, SafeTx } from "./types";
import {
    delegateCallOperation,
    privateKey,
    alchemyKey,
    baseAlchemyKey,
    sushixswapAddress,
    url,
    config,
    srcChainId
} from "./constants";
import type { BytesLike } from "ethers";
import { bridge } from "../SushiXSwap/SushiXSwap";
import { arbitrum, base } from "viem/chains";

const log = console.log;

export default async function main(
    bundledIntent: string,
    dstExecutor: string,
    dstSmartWalletAddress: string,
    dstChainId: number
): Promise<String> {
    if(alchemyKey === undefined) {
        throw Error("Define ALCHEMY_KEY in env.");
    }
    if(baseAlchemyKey === undefined) {
        throw Error("Define BASE_ALCHEMY_KEY in env.");
    }

    if(privateKey === undefined) {
        throw Error("Set PRIVATE_KEY in your env.");
    }

    // sign safe trx
    const provider = new AlchemyProvider(dstChainId, alchemyKey); // arbitrum
    const baseProvider = new AlchemyProvider(srcChainId, baseAlchemyKey); // base

    log("Provider Instance Created", {provider: await provider.getNetwork()});

    const signer = new Wallet(privateKey, provider); // ssigner connected to arbitrum

    const baseSigner = new Wallet(privateKey, baseProvider); // signer conncteed to base

    log("Signer Instance Created", {signer: await signer.getAddress()});

    // build message
    // executeIntents(bundledIntent);
    const executorInstance = new Contract(dstExecutor, executorAbi, signer);
    const {data: callableBundledIntent} = await executorInstance.executeIntents.populateTransaction(bundledIntent);

    log("Callable Bundled Message Created:", {callableBundledIntent})

    // build safe trx
    const smartContractData: SafeTx = {
        to: dstExecutor,
        value: 1, // needs to be calculatd based on intent requirement
        data: callableBundledIntent,
        operation: delegateCallOperation,
        safeTxGas: 0,
        baseGas: 0,
        gasPrice: 0,
        gasToken: ZeroAddress,
        refundReceiver: ZeroAddress
    }

    log("Safe TRX Message Created:", {smartContractData})

    const signature = await getSignature(dstSmartWalletAddress, smartContractData, signer); // signature valid for Arbitrum chain

    log("Signature Created:", {signature})

    smartContractData.signature = signature;

    log("Signed Safe TRX Message Created:", {smartContractData})

    const {safeTrxData, gasRequired} = await getCallData(dstSmartWalletAddress, smartContractData, signer);
    console.log({safeTrxData});
    // send bridge trx
    // this trx is madee on base, to bridge ETH from Base to Arbitrum
    const bridgeTrxHash = await bridge(arbitrum, base, parseEther("0.001"), safeTrxData, baseSigner, dstSmartWalletAddress, gasRequired);

    log("Bridge Transaction Confirmed:", {bridgeTrxHash})

    return "Ran successfully"
}

async function getCallData(smartWalletAddress: string, smartContractData: SafeTx, signer: BaseWallet): Promise<any> {
    log("Generating Signature");

    const dstSafeWallet = new Contract(smartWalletAddress, smartWalletAbi, signer);

    log("Destination Safe Wallet Instance Created", {safeAddress: await dstSafeWallet.getAddress()});

    const nonce = await dstSafeWallet.nonce.staticCall();

    log("Fetched nonce generated", {nonce});

    const {data: safeTrxData} = await dstSafeWallet.execTransaction.populateTransaction(
        smartContractData.to,
        smartContractData.value,
        smartContractData.data,
        smartContractData.operation,
        smartContractData.safeTxGas,
        smartContractData.baseGas,
        smartContractData.gasPrice,
        smartContractData.gasToken,
        smartContractData.refundReceiver,
        smartContractData.signature
    )

    const gasRequired = await dstSafeWallet.execTransaction.estimateGas(
        smartContractData.to,
        smartContractData.value,
        smartContractData.data,
        smartContractData.operation,
        smartContractData.safeTxGas,
        smartContractData.baseGas,
        smartContractData.gasPrice,
        smartContractData.gasToken,
        smartContractData.refundReceiver,
        smartContractData.signature
    );

    return {safeTrxData, gasRequired}
}

async function getSignature(smartWalletAddress: string, smartContractData: SafeTx, signer: BaseWallet): Promise<string> {
    log("Generating Signature");

    const dstSafeWallet = new Contract(smartWalletAddress, smartWalletAbi, signer);

    log("Destination Safe Wallet Instance Created", {safeAddress: await dstSafeWallet.getAddress()});

    const nonce = await dstSafeWallet.nonce.staticCall();

    log("Fetched nonce generated", {nonce});

    const signingMessage = await dstSafeWallet.getTransactionHash.staticCall(
        smartContractData.to,
        smartContractData.value,
        smartContractData.data,
        smartContractData.operation,
        smartContractData.safeTxGas,
        smartContractData.baseGas,
        smartContractData.gasPrice,
        smartContractData.gasToken,
        smartContractData.refundReceiver,
        nonce
    );

    log("Signing Message generated", {signingMessage});

    const signatureRaw = await signer.signMessage(getBytes(signingMessage));

    const signature = signatureRaw.replace(/1b$/, '1f').replace(/1c$/, '20')

    log("Signature generated", {signature});

    return signature;
}

// async function bridgeTokens(dstAddrss: string, bridgeData: string, value: bigint, signer: BaseWallet): Promise<string> {
//     const sushixswapInstance = new Contract(sushixswapAddress, bridgeAbi, signer);

//     log("SushiXSwap Instance Created", {address: await sushixswapInstance.getAddress()});

//     const bridgeTrxData = {
//         to: sushixswapAddress,
//         data: bridgeData,
//         value: value,
//     }

//     log("SushiXSwap Bridge trx data Created", bridgeTrxData);

//     const bridgeTrx = await signer.sendTransaction(bridgeTrxData);

//     log("Bridge Transaction sent", {hash: bridgeTrx.hash});

//     await bridgeTrx.wait();

//     log("Bridge Transaction confirmed", {hash: bridgeTrx.hash});

//     return bridgeTrx.hash;
// }

const smartWalletAbi = [
    {"inputs":[{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"value","type":"uint256"},{"internalType":"bytes","name":"data","type":"bytes"},{"internalType":"enum Enum.Operation","name":"operation","type":"uint8"},{"internalType":"uint256","name":"safeTxGas","type":"uint256"},{"internalType":"uint256","name":"baseGas","type":"uint256"},{"internalType":"uint256","name":"gasPrice","type":"uint256"},{"internalType":"address","name":"gasToken","type":"address"},{"internalType":"address","name":"refundReceiver","type":"address"},{"internalType":"uint256","name":"_nonce","type":"uint256"}],"name":"getTransactionHash","outputs":[{"internalType":"bytes32","name":"","type":"bytes32"}],"stateMutability":"view","type":"function"},
    {"inputs":[],"name":"nonce","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
    {"inputs":[{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"value","type":"uint256"},{"internalType":"bytes","name":"data","type":"bytes"},{"internalType":"enum Enum.Operation","name":"operation","type":"uint8"},{"internalType":"uint256","name":"safeTxGas","type":"uint256"},{"internalType":"uint256","name":"baseGas","type":"uint256"},{"internalType":"uint256","name":"gasPrice","type":"uint256"},{"internalType":"address","name":"gasToken","type":"address"},{"internalType":"address payable","name":"refundReceiver","type":"address"},{"internalType":"bytes","name":"signatures","type":"bytes"}],"name":"execTransaction","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"payable","type":"function"}
]

const bridgeAbi = [
    {"inputs":[{"components":[{"internalType":"bytes2","name":"refId","type":"bytes2"},{"internalType":"address","name":"adapter","type":"address"},{"internalType":"address","name":"tokenIn","type":"address"},{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"bytes","name":"adapterData","type":"bytes"}],"internalType":"struct ISushiXSwapV2.BridgeParams","name":"_bridgeParams","type":"tuple"},{"internalType":"address","name":"_refundAddress","type":"address"},{"internalType":"bytes","name":"_swapPayload","type":"bytes"},{"internalType":"bytes","name":"_payloadData","type":"bytes"}],"name":"bridge","outputs":[],"stateMutability":"payable","type":"function"}
]

const executorAbi =
    [{"inputs":[{"internalType":"bytes","name":"bundledIntent","type":"bytes"}],"name":"executeIntents","outputs":[{"components":[{"internalType":"bool","name":"isSuccess","type":"bool"},{"internalType":"bytes","name":"returnData","type":"bytes"}],"internalType":"struct IntentExecutor.ReturnValue[10]","name":"","type":"tuple[10]"}],"stateMutability":"payable","type":"function"}];