import { bundledIntent, dstChainId, dstExecutor, dstSmartWalletAddress } from "./bery/constants";
import main from "./bery/main";

main(bundledIntent, dstExecutor, dstSmartWalletAddress, dstChainId);