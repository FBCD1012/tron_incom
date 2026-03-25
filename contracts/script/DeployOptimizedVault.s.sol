// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/OptimizedPaymentVault.sol";

contract DeployOptimizedVault is Script {
    function run() external {
        address companyWallet = 0x416b9E6f9a9f2d5E0A8b0f5D0E5F6C8a9d8d7d99; // TPPn7ph3iincn6UVBanZ5AaXxtzKRfUaNt
        uint256 feeBps = 100; // 1% 手续费

        vm.startBroadcast();

        OptimizedPaymentVault vault = new OptimizedPaymentVault(
            companyWallet,
            feeBps
        );

        console.log("OptimizedPaymentVault deployed at:", address(vault));
        console.log("Company Wallet:", companyWallet);
        console.log("Fee Basis Points:", feeBps);
    }
}