// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MiningRewards (DEPRECATED)
 * @notice This contract is DEPRECATED. Mining rewards are now processed off-chain.
 * Users should call the backend API instead: POST /api/mine/claim
 * 
 * The off-chain mechanism works as follows:
 * 1. User clicks "Claim" button
 * 2. Frontend sends request to /api/mine/claim with user's wallet address
 * 3. Backend checks cooldown (24 hours)
 * 4. If eligible, backend sends tokens directly from mother wallet to user
 * 5. Backend records the claim and sets cooldown in database
 * 
 * Tokens are sent immediately upon successful claim.
 * Cooldown takes effect after tokens are received.
 */

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract MiningRewards is Ownable, ReentrancyGuard, Pausable {
    using ECDSA for bytes32;

    address public token;
    address public signer;
    mapping(address => uint256) public lastClaim;
    mapping(bytes32 => bool) public usedMessages;

    uint256 public constant COOLDOWN_PERIOD = 24 hours;
    uint256 public constant SIGNATURE_EXPIRY = 1 hours; // Signatures expire after 1 hour

    event Claimed(address indexed user, uint256 amount, uint256 timestamp);

    constructor(address _token, address _signer) {
        require(_token != address(0), "Token address cannot be zero");
        require(_signer != address(0), "Signer address cannot be zero");
        token = _token;
        signer = _signer;
    }

    modifier validSignature(uint256 timestamp) {
        require(block.timestamp <= timestamp + SIGNATURE_EXPIRY, "Signature expired");
        require(block.timestamp >= timestamp, "Signature from future");
        _;
    }

    function claim(
        uint256 amount,
        uint256 nonce,
        uint256 timestamp,
        bytes calldata signature
    ) external nonReentrant whenNotPaused validSignature(timestamp) {
        // DEPRECATED: Claims are now processed off-chain
        // Users should call the backend API instead: POST /api/mine/claim
        // Tokens are sent directly from the mother wallet to the user's address
        revert("On-chain claiming is disabled. Use off-chain mechanism via /api/mine/claim");
    }

    // Function to update signer (only owner)
    function setSigner(address _signer) external onlyOwner {
        require(_signer != address(0), "Signer address cannot be zero");
        signer = _signer;
    }

    // Function to update token (only owner)
    function setToken(address _token) external onlyOwner {
        require(_token != address(0), "Token address cannot be zero");
        token = _token;
    }

    // Pause the contract (only owner)
    function pause() external onlyOwner {
        _pause();
    }

    // Unpause the contract (only owner)
    function unpause() external onlyOwner {
        _unpause();
    }
}