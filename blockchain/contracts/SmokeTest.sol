// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title SmokeTest
/// @notice Minimal Phase-1 deployable contract (not the full SupplyChain).
contract SmokeTest {
    string public constant NAME = "ChainVerify SmokeTest";
    uint256 public value;
    address public deployer;

    event ValueSet(address indexed setter, uint256 newValue);

    constructor(uint256 initialValue) {
        deployer = msg.sender;
        value = initialValue;
    }

    function setValue(uint256 newValue) external {
        value = newValue;
        emit ValueSet(msg.sender, newValue);
    }

    function ping() external pure returns (string memory) {
        return "pong";
    }
}
