// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable2Step.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PaymentRelay
 * @dev 针对 TRON (TRC20-USDT) 和 EVM 链优化的支付分账合约。
 * 优化点：
 * - 使用 Custom Errors 节省 Gas
 * - 使用 Calldata 避免内存复制
 * - 安全的 Unchecked Math
 */
contract PaymentRelay is Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // --- Custom Errors ---
    error InvalidFeeWallet();
    error FeeTooHigh();
    error TokenNotSupported();
    error InvalidMerchant();
    error InvalidAmount();

    // --- State Variables ---

    mapping(address => bool) public supportedTokens;
    address public feeWallet;
    uint256 public feeBasisPoints;
    uint256 public constant MAX_FEE_BASIS_POINTS = 1000; // 10%

    // --- Events ---

    event PaymentProcessed(
        string orderId,
        bytes32 indexed orderIdHash,
        address indexed payer,
        address indexed merchant,
        address token,
        uint256 totalAmount,
        uint256 merchantAmount,
        uint256 feeAmount
    );

    event FeeConfigUpdated(address newFeeWallet, uint256 newFeeBasisPoints);
    event TokenWhitelistUpdated(address indexed token, bool status);

    // --- Constructor ---

    constructor(
        address _feeWallet,
        uint256 _feeBasisPoints
    ) Ownable(msg.sender) {
        if (_feeWallet == address(0)) revert InvalidFeeWallet();
        if (_feeBasisPoints > MAX_FEE_BASIS_POINTS) revert FeeTooHigh();

        feeWallet = _feeWallet;
        feeBasisPoints = _feeBasisPoints;
    }

    // --- Core Logic ---

    /**
     * @notice 处理支付：转移用户代币，扣除手续费，剩余部分转给商户。
     * @dev 用户必须先授权 (Approve) 此合约。
     * @param token 支付代币地址 (必须在白名单中)。
     * @param merchant 商户钱包地址。
     * @param totalAmount 用户支付的总金额。
     * @param orderId 订单唯一标识符 (Calldata 优化)。
     */
    function processPayment(
        address token,
        address merchant,
        uint256 totalAmount,
        string calldata orderId
    ) external nonReentrant whenNotPaused {
        if (!supportedTokens[token]) revert TokenNotSupported();
        if (merchant == address(0)) revert InvalidMerchant();
        if (totalAmount == 0) revert InvalidAmount();

        // 缓存存储变量到栈，节省 Gas
        uint256 _feeBasisPoints = feeBasisPoints;
        
        // 计算手续费
        // 注意：如果 totalAmount 非常大 (接近 uint256 最大值)，这里可能会溢出。
        // Solidity 0.8+ 默认会检查溢出并回滚，这符合预期行为。
        uint256 feeAmount = (totalAmount * _feeBasisPoints) / 10000;
        
        uint256 merchantAmount;
        // 安全的减法，因为 feeAmount 是 totalAmount 的一部分 (max 10%)
        unchecked {
            merchantAmount = totalAmount - feeAmount;
        }

        // 执行转账
        // 1. 转账手续费 (直接从用户转出)
        if (feeAmount > 0) {
            address _feeWallet = feeWallet; // 读取缓存或再次读取存储(视编译器优化而定，显式读取更清晰)
            IERC20(token).safeTransferFrom(msg.sender, _feeWallet, feeAmount);
        }

        // 2. 转账剩余金额给商户 (直接从用户转出)
        if (merchantAmount > 0) {
            IERC20(token).safeTransferFrom(msg.sender, merchant, merchantAmount);
        }

        emit PaymentProcessed(
            orderId,
            keccak256(bytes(orderId)), // 索引哈希
            msg.sender,
            merchant,
            token,
            totalAmount,
            merchantAmount,
            feeAmount
        );
    }

    // --- Admin Functions ---

    function updateFeeConfig(address _newFeeWallet, uint256 _newFeeBasisPoints) external onlyOwner {
        if (_newFeeWallet == address(0)) revert InvalidFeeWallet();
        if (_newFeeBasisPoints > MAX_FEE_BASIS_POINTS) revert FeeTooHigh();

        feeWallet = _newFeeWallet;
        feeBasisPoints = _newFeeBasisPoints;

        emit FeeConfigUpdated(_newFeeWallet, _newFeeBasisPoints);
    }

    function setTokenWhitelist(address token, bool status) external onlyOwner {
        if (token == address(0)) revert TokenNotSupported();
        supportedTokens[token] = status;
        emit TokenWhitelistUpdated(token, status);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function recoverToken(address token, uint256 amount) external onlyOwner {
        IERC20(token).safeTransfer(msg.sender, amount);
    }
}
