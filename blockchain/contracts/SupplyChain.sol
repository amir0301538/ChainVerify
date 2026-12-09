// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title SupplyChain
/// @notice ChainVerify Phase-2 product authenticity and ownership transfers.
contract SupplyChain is Ownable {
    enum ParticipantRole {
        NONE,
        ADMIN,
        MANUFACTURER,
        DISTRIBUTOR,
        RETAILER
    }

    struct Product {
        bytes32 productId;
        bytes32 metadataHash;
        address manufacturer;
        address currentOwner;
        address pendingOwner;
        bool exists;
        uint256 registeredAt;
    }

    mapping(address => ParticipantRole) private _roles;
    mapping(bytes32 => Product) private _products;

    event ParticipantAuthorized(
        address indexed participant,
        ParticipantRole role,
        address indexed admin
    );
    event ParticipantRevoked(address indexed participant, address indexed admin);
    event ProductRegistered(
        bytes32 indexed productId,
        bytes32 metadataHash,
        address indexed manufacturer
    );
    event ProductTransferInitiated(
        bytes32 indexed productId,
        address indexed from,
        address indexed to
    );
    event ProductReceived(
        bytes32 indexed productId,
        address indexed from,
        address indexed to
    );
    event ProductTransferCancelled(
        bytes32 indexed productId,
        address indexed cancelledBy,
        address pendingOwner
    );

    error ZeroAddress();
    error InvalidRole();
    error NotAuthorized();
    error NotManufacturer();
    error ProductExists();
    error ProductNotFound();
    error EmptyMetadataHash();
    error NotCurrentOwner();
    error TransferPending();
    error NoPendingTransfer();
    error NotPendingOwner();
    error SelfTransfer();
    error RecipientNotAuthorized();

    constructor() Ownable(msg.sender) {
        _roles[msg.sender] = ParticipantRole.ADMIN;
        emit ParticipantAuthorized(msg.sender, ParticipantRole.ADMIN, msg.sender);
    }

    function authorizeParticipant(
        address participant,
        ParticipantRole role
    ) external onlyOwner {
        if (participant == address(0)) revert ZeroAddress();
        if (
            role != ParticipantRole.ADMIN &&
            role != ParticipantRole.MANUFACTURER &&
            role != ParticipantRole.DISTRIBUTOR &&
            role != ParticipantRole.RETAILER
        ) {
            revert InvalidRole();
        }
        _roles[participant] = role;
        emit ParticipantAuthorized(participant, role, msg.sender);
    }

    function revokeParticipant(address participant) external onlyOwner {
        if (participant == address(0)) revert ZeroAddress();
        if (participant == owner()) revert NotAuthorized();
        _roles[participant] = ParticipantRole.NONE;
        emit ParticipantRevoked(participant, msg.sender);
    }

    function isParticipantAuthorized(address participant) public view returns (bool) {
        return _roles[participant] != ParticipantRole.NONE;
    }

    function getParticipantRole(address participant) external view returns (ParticipantRole) {
        return _roles[participant];
    }

    function registerProduct(bytes32 productId, bytes32 metadataHash) external {
        if (!isParticipantAuthorized(msg.sender)) revert NotAuthorized();
        if (_roles[msg.sender] != ParticipantRole.MANUFACTURER) revert NotManufacturer();
        if (metadataHash == bytes32(0)) revert EmptyMetadataHash();
        if (_products[productId].exists) revert ProductExists();

        _products[productId] = Product({
            productId: productId,
            metadataHash: metadataHash,
            manufacturer: msg.sender,
            currentOwner: msg.sender,
            pendingOwner: address(0),
            exists: true,
            registeredAt: block.timestamp
        });

        emit ProductRegistered(productId, metadataHash, msg.sender);
    }

    function transferProduct(bytes32 productId, address newOwner) external {
        Product storage product = _products[productId];
        if (!product.exists) revert ProductNotFound();
        if (!isParticipantAuthorized(msg.sender)) revert NotAuthorized();
        if (msg.sender != product.currentOwner) revert NotCurrentOwner();
        if (product.pendingOwner != address(0)) revert TransferPending();
        if (newOwner == address(0)) revert ZeroAddress();
        if (newOwner == msg.sender) revert SelfTransfer();
        if (!isParticipantAuthorized(newOwner)) revert RecipientNotAuthorized();

        product.pendingOwner = newOwner;
        emit ProductTransferInitiated(productId, msg.sender, newOwner);
    }

    function receiveProduct(bytes32 productId) external {
        Product storage product = _products[productId];
        if (!product.exists) revert ProductNotFound();
        if (product.pendingOwner == address(0)) revert NoPendingTransfer();
        if (msg.sender != product.pendingOwner) revert NotPendingOwner();
        if (!isParticipantAuthorized(msg.sender)) revert NotAuthorized();

        address previousOwner = product.currentOwner;
        product.currentOwner = msg.sender;
        product.pendingOwner = address(0);
        emit ProductReceived(productId, previousOwner, msg.sender);
    }

    function cancelPendingTransfer(bytes32 productId) external {
        Product storage product = _products[productId];
        if (!product.exists) revert ProductNotFound();
        if (product.pendingOwner == address(0)) revert NoPendingTransfer();

        bool isAdmin = msg.sender == owner();
        bool isOwner = msg.sender == product.currentOwner;
        if (!isAdmin && !isOwner) revert NotAuthorized();

        address pending = product.pendingOwner;
        product.pendingOwner = address(0);
        emit ProductTransferCancelled(productId, msg.sender, pending);
    }

    function getProduct(
        bytes32 productId
    )
        external
        view
        returns (
            bytes32 id,
            bytes32 metadataHash,
            address manufacturer,
            address currentOwner,
            address pendingOwner,
            bool exists,
            uint256 registeredAt
        )
    {
        Product storage product = _products[productId];
        return (
            product.productId,
            product.metadataHash,
            product.manufacturer,
            product.currentOwner,
            product.pendingOwner,
            product.exists,
            product.registeredAt
        );
    }

    function verifyProduct(
        bytes32 productId
    ) external view returns (bool registered, bytes32 metadataHash, address currentOwner) {
        Product storage product = _products[productId];
        return (product.exists, product.metadataHash, product.currentOwner);
    }
}
