// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockUSDT is ERC20 {
    constructor() ERC20("FBCD Token", "FBCD") {
        _mint(msg.sender, 10000000 * 10**6); // Mint initial supply
    }

    function decimals() public view virtual override returns (uint8) {
        return 6; // TRC20-USDT uses 6 decimals
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
