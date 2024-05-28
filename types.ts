export interface SafeTx extends Object {
    to: string;
    value: number;
    data: string,
    operation: number,
    safeTxGas: number,
    baseGas: number,
    gasPrice: number,
    gasToken: string,
    refundReceiver: string,
    signature?: string
}

export interface BerryBridgeParams {
    signature: string;
    targetWallet: string;
    targetChain: string;
    srcHash: string;
    srcChain: string;
    isSmartWalletDepoly: boolean;
    smartContractData: SafeTx;
}