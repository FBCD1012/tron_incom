// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable2Step.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title OptimizedPaymentVault
 * @dev 优化的支付金库合约 - 减少交易轮数，降低手续费
 * 
 * 核心优化：
 * - 用户只需一轮交易：授权+支付合并
 * - 资金存储在合约中，减少链上交互
 * - 支持批量提现到公司账户
 * - 使用存储优化减少 Gas 消耗
 */
contract OptimizedPaymentVault is Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // --- Custom Errors ---
    error InvalidCompanyWallet();
    error FeeTooHigh();
    error TokenNotSupported();
    error InvalidAmount();
    error InsufficientBalance();
    error InvalidMerchant();
    error NotAuthorized();

    // --- State Variables ---

    mapping(address => bool) public supportedTokens;
    address public companyWallet;
    uint256 public feeBasisPoints;
    uint256 public constant MAX_FEE_BASIS_POINTS = 1000; // 10%

    mapping(address => uint256) public tokenBalances; // 合约内各代币余额
    mapping(address => uint256) public merchantBalances; // 各商户应得金额

    // --- Events ---

    event PaymentReceived(
        string orderId,
        bytes32 indexed orderIdHash,
        address indexed payer,
        address indexed merchant,
        address token,
        uint256 totalAmount,
        uint256 merchantAmount,
        uint256 feeAmount
    );

    event FeeConfigUpdated(address newCompanyWallet, uint256 newFeeBasisPoints);
    event TokenWhitelistUpdated(address indexed token, bool status);
    event FundsDeposited(address indexed user, address token, uint256 amount);
    event MerchantBalanceUpdated(address indexed merchant, address token, uint256 amount);
    event CompanyWithdrawal(address indexed companyWallet, address token, uint256 amount);
    event MerchantWithdrawal(address indexed merchant, address token, uint256 amount);

    // --- Constructor ---

    constructor(
        address _companyWallet,
        uint256 _feeBasisPoints
    ) Ownable(msg.sender) {
        if (_companyWallet == address(0)) revert InvalidCompanyWallet();
        if (_feeBasisPoints > MAX_FEE_BASIS_POINTS) revert FeeTooHigh();

        companyWallet = _companyWallet;
        feeBasisPoints = _feeBasisPoints;
    }

    // --- Core Payment Logic ---

    /**
     * @notice 处理支付：用户直接转账到合约，合约存储资金
     * @dev 优化：用户只需一轮交易（授权+支付合并）
     * @param token 支付代币地址
     * @param merchant 商户标识（用于记录）
     * @param totalAmount 用户支付的总金额
     * @param orderId 订单唯一标识符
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

        uint256 _feeBasisPoints = feeBasisPoints;
        
        // 计算手续费
        uint256 feeAmount = (totalAmount * _feeBasisPoints) / 10000;
        
        uint256 merchantAmount;
        unchecked {
            merchantAmount = totalAmount - feeAmount;
        }

        // 从用户转账到合约
        IERC20(token).safeTransferFrom(msg.sender, address(this), totalAmount);

        // 更新合约内余额
        tokenBalances[token] += totalAmount;

        // 更新商户应得金额（存储在合约中）
        merchantBalances[merchant] += merchantAmount;

        emit PaymentReceived(
            orderId,
            keccak256(bytes(orderId)),
            msg.sender,
            merchant,
            token,
            totalAmount,
            merchantAmount,
            feeAmount
        );

        emit FundsDeposited(msg.sender, token, totalAmount);
        emit MerchantBalanceUpdated(merchant, token, merchantAmount);
    }

    // --- Withdrawal Functions ---

    /**
     * @notice 公司批量提现合约内资金
     * @dev 只有公司钱包或owner可以调用
     */
    function withdrawToCompany(address token, uint256 amount) external nonReentrant {
        if (msg.sender != companyWallet && msg.sender != owner()) revert NotAuthorized();
        if (tokenBalances[token] < amount) revert InsufficientBalance();

        tokenBalances[token] -= amount;
        IERC20(token).safeTransfer(companyWallet, amount);

        emit CompanyWithdrawal(companyWallet, token, amount);
    }

    /**
     * @notice 商户提现应得资金
     * @dev 商户可以提现自己的应得金额
     */
    function withdrawMerchantFunds(address token, uint256 amount) external nonReentrant {
        if (merchantBalances[msg.sender] < amount) revert InsufficientBalance();

        merchantBalances[msg.sender] -= amount;
        IERC20(token).safeTransfer(msg.sender, amount);

        emit MerchantWithdrawal(msg.sender, token, amount);
    }

    // --- Query Functions ---

    /**
     * @notice 查询合约内代币总余额
     */
    function getTotalBalance(address token) external view returns (uint256) {
        return tokenBalances[token];
    }

    /**
     * @notice 查询商户应得余额
     */
    function getMerchantBalance(address merchant, address token) external view returns (uint256) {
        return merchantBalances[merchant];
    }

    /**
     * @notice 批量查询多个商户余额
     */
    function getBatchMerchantBalances(address[] calldata merchants, address token) 
        external 
        view 
        returns (uint256[] memory balances) 
    {
        balances = new uint256[](merchants.length);
        for (uint256 i = 0; i < merchants.length; i++) {
            balances[i] = merchantBalances[merchants[i]];
        }
        return balances;
    }

    // --- Admin Functions ---

    function updateFeeConfig(address _newCompanyWallet, uint256 _newFeeBasisPoints) external onlyOwner {
        if (_newCompanyWallet == address(0)) revert InvalidCompanyWallet();
        if (_newFeeBasisPoints > MAX_FEE_BASIS_POINTS) revert FeeTooHigh();
        
        companyWallet = _newCompanyWallet;
        feeBasisPoints = _newFeeBasisPoints;

        emit FeeConfigUpdated(_newCompanyWallet, _newFeeBasisPoints);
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

    /**
     * @notice 紧急情况下提取合约内所有资金
     */
    function emergencyWithdraw(address token, uint256 amount) external onlyOwner {
        if (tokenBalances[token] < amount) revert InsufficientBalance();
        tokenBalances[token] -= amount;
        IERC20(token).safeTransfer(owner(), amount);
    }
}