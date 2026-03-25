// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PaymentRelay.sol";
import "./mocks/MockUSDT.sol";

contract PaymentRelayTest is Test {
    PaymentRelay public relay;
    MockUSDT public usdt;
    MockUSDT public fakeToken;

    address public owner;
    address public user;
    address public merchant;
    address public feeWallet;

    uint256 public constant FEE_BPS = 100; // 1%

    function setUp() public {
        owner = address(this);
        user = address(0x1);
        merchant = address(0x2);
        feeWallet = address(0x3);

        // Deploy Mock USDT
        usdt = new MockUSDT();
        fakeToken = new MockUSDT();

        // Deploy PaymentRelay
        relay = new PaymentRelay(feeWallet, FEE_BPS);
        
        // Add USDT to whitelist
        relay.setTokenWhitelist(address(usdt), true);

        // Setup User with funds
        usdt.mint(user, 1000 * 10**6); // 1000 USDT
        fakeToken.mint(user, 1000 * 10**6);
        
        // Label addresses
        vm.label(user, "User");
        vm.label(merchant, "Merchant");
        vm.label(feeWallet, "FeeWallet");
        vm.label(address(relay), "PaymentRelay");
        vm.label(address(usdt), "USDT");
    }

    function test_ProcessPayment() public {
        uint256 paymentAmount = 100 * 10**6; // 100 USDT
        uint256 expectedFee = (paymentAmount * FEE_BPS) / 10000;
        uint256 expectedMerchantAmount = paymentAmount - expectedFee;

        // User approves relay
        vm.prank(user);
        usdt.approve(address(relay), paymentAmount);

        // Execute payment
        vm.prank(user);
        relay.processPayment(address(usdt), merchant, paymentAmount, "ORDER_123");

        // Verify balances
        assertEq(usdt.balanceOf(user), 900 * 10**6);
        assertEq(usdt.balanceOf(merchant), expectedMerchantAmount);
        assertEq(usdt.balanceOf(feeWallet), expectedFee);
    }

    function test_RevertIf_TokenNotWhitelisted() public {
        uint256 paymentAmount = 100 * 10**6;

        vm.prank(user);
        fakeToken.approve(address(relay), paymentAmount);

        vm.prank(user);
        vm.expectRevert(PaymentRelay.TokenNotSupported.selector);
        relay.processPayment(address(fakeToken), merchant, paymentAmount, "FAKE_ORDER");
    }

    function test_RevertIf_Paused() public {
        relay.pause();

        uint256 paymentAmount = 100 * 10**6;
        vm.prank(user);
        usdt.approve(address(relay), paymentAmount);

        vm.prank(user);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        relay.processPayment(address(usdt), merchant, paymentAmount, "ORDER_PAUSED");
    }

    function test_UpdateFeeConfig() public {
        address newWallet = address(0x4);
        uint256 newFee = 200; // 2%

        relay.updateFeeConfig(newWallet, newFee);

        assertEq(relay.feeWallet(), newWallet);
        assertEq(relay.feeBasisPoints(), newFee);
    }
}
