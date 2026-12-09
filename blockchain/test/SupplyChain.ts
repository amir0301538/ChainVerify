import { expect } from "chai";
import { ethers } from "hardhat";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { SupplyChain } from "../typechain-types";

enum Role {
  NONE = 0,
  ADMIN = 1,
  MANUFACTURER = 2,
  DISTRIBUTOR = 3,
  RETAILER = 4,
}

describe("SupplyChain", () => {
  let supplyChain: SupplyChain;
  let admin: HardhatEthersSigner;
  let manufacturer: HardhatEthersSigner;
  let distributor: HardhatEthersSigner;
  let retailer: HardhatEthersSigner;
  let stranger: HardhatEthersSigner;

  const productId = ethers.id("CV-PRODUCT-001");
  const metadataHash = ethers.id("metadata-v1");
  const emptyHash = ethers.ZeroHash;

  beforeEach(async () => {
    [admin, manufacturer, distributor, retailer, stranger] = await ethers.getSigners();
    const factory = await ethers.getContractFactory("SupplyChain");
    supplyChain = (await factory.deploy()) as unknown as SupplyChain;
    await supplyChain.waitForDeployment();
  });

  it("deploys with deployer as admin", async () => {
    expect(await supplyChain.owner()).to.equal(admin.address);
    expect(await supplyChain.isParticipantAuthorized(admin.address)).to.equal(true);
    expect(await supplyChain.getParticipantRole(admin.address)).to.equal(Role.ADMIN);
  });

  it("authorizes participants", async () => {
    await expect(supplyChain.authorizeParticipant(manufacturer.address, Role.MANUFACTURER))
      .to.emit(supplyChain, "ParticipantAuthorized")
      .withArgs(manufacturer.address, Role.MANUFACTURER, admin.address);
    expect(await supplyChain.isParticipantAuthorized(manufacturer.address)).to.equal(true);
  });

  it("rejects zero address and invalid role on authorize", async () => {
    await expect(
      supplyChain.authorizeParticipant(ethers.ZeroAddress, Role.MANUFACTURER),
    ).to.be.revertedWithCustomError(supplyChain, "ZeroAddress");
    await expect(
      supplyChain.authorizeParticipant(manufacturer.address, Role.NONE),
    ).to.be.revertedWithCustomError(supplyChain, "InvalidRole");
  });

  it("rejects unauthorized participant administration", async () => {
    await expect(
      supplyChain
        .connect(stranger)
        .authorizeParticipant(manufacturer.address, Role.MANUFACTURER),
    ).to.be.revertedWithCustomError(supplyChain, "OwnableUnauthorizedAccount");
  });

  it("revokes participants", async () => {
    await supplyChain.authorizeParticipant(distributor.address, Role.DISTRIBUTOR);
    await expect(supplyChain.revokeParticipant(distributor.address))
      .to.emit(supplyChain, "ParticipantRevoked")
      .withArgs(distributor.address, admin.address);
    expect(await supplyChain.isParticipantAuthorized(distributor.address)).to.equal(false);
  });

  it("registers products as manufacturer", async () => {
    await supplyChain.authorizeParticipant(manufacturer.address, Role.MANUFACTURER);
    await expect(supplyChain.connect(manufacturer).registerProduct(productId, metadataHash))
      .to.emit(supplyChain, "ProductRegistered")
      .withArgs(productId, metadataHash, manufacturer.address);

    const product = await supplyChain.getProduct(productId);
    expect(product.exists).to.equal(true);
    expect(product.currentOwner).to.equal(manufacturer.address);
    expect(product.metadataHash).to.equal(metadataHash);
  });

  it("rejects duplicate product and empty metadata", async () => {
    await supplyChain.authorizeParticipant(manufacturer.address, Role.MANUFACTURER);
    await supplyChain.connect(manufacturer).registerProduct(productId, metadataHash);
    await expect(
      supplyChain.connect(manufacturer).registerProduct(productId, metadataHash),
    ).to.be.revertedWithCustomError(supplyChain, "ProductExists");
    await expect(
      supplyChain.connect(manufacturer).registerProduct(ethers.id("other"), emptyHash),
    ).to.be.revertedWithCustomError(supplyChain, "EmptyMetadataHash");
  });

  it("rejects unauthorized product registration", async () => {
    await expect(
      supplyChain.connect(stranger).registerProduct(productId, metadataHash),
    ).to.be.revertedWithCustomError(supplyChain, "NotAuthorized");

    await supplyChain.authorizeParticipant(distributor.address, Role.DISTRIBUTOR);
    await expect(
      supplyChain.connect(distributor).registerProduct(productId, metadataHash),
    ).to.be.revertedWithCustomError(supplyChain, "NotManufacturer");
  });

  async function seedProduct() {
    await supplyChain.authorizeParticipant(manufacturer.address, Role.MANUFACTURER);
    await supplyChain.authorizeParticipant(distributor.address, Role.DISTRIBUTOR);
    await supplyChain.authorizeParticipant(retailer.address, Role.RETAILER);
    await supplyChain.connect(manufacturer).registerProduct(productId, metadataHash);
  }

  it("initiates and completes transfer", async () => {
    await seedProduct();
    await expect(
      supplyChain.connect(manufacturer).transferProduct(productId, distributor.address),
    )
      .to.emit(supplyChain, "ProductTransferInitiated")
      .withArgs(productId, manufacturer.address, distributor.address);

    await expect(supplyChain.connect(distributor).receiveProduct(productId))
      .to.emit(supplyChain, "ProductReceived")
      .withArgs(productId, manufacturer.address, distributor.address);

    const product = await supplyChain.getProduct(productId);
    expect(product.currentOwner).to.equal(distributor.address);
    expect(product.pendingOwner).to.equal(ethers.ZeroAddress);
  });

  it("rejects unauthorized transfer and self-transfer", async () => {
    await seedProduct();
    await expect(
      supplyChain.connect(distributor).transferProduct(productId, retailer.address),
    ).to.be.revertedWithCustomError(supplyChain, "NotCurrentOwner");
    await expect(
      supplyChain.connect(manufacturer).transferProduct(productId, manufacturer.address),
    ).to.be.revertedWithCustomError(supplyChain, "SelfTransfer");
    await expect(
      supplyChain.connect(manufacturer).transferProduct(productId, stranger.address),
    ).to.be.revertedWithCustomError(supplyChain, "RecipientNotAuthorized");
  });

  it("blocks second transfer while pending", async () => {
    await seedProduct();
    await supplyChain.connect(manufacturer).transferProduct(productId, distributor.address);
    await expect(
      supplyChain.connect(manufacturer).transferProduct(productId, retailer.address),
    ).to.be.revertedWithCustomError(supplyChain, "TransferPending");
  });

  it("rejects unauthorized receipt", async () => {
    await seedProduct();
    await supplyChain.connect(manufacturer).transferProduct(productId, distributor.address);
    await expect(
      supplyChain.connect(retailer).receiveProduct(productId),
    ).to.be.revertedWithCustomError(supplyChain, "NotPendingOwner");
  });

  it("cancels pending transfer by owner or admin", async () => {
    await seedProduct();
    await supplyChain.connect(manufacturer).transferProduct(productId, distributor.address);
    await expect(supplyChain.connect(manufacturer).cancelPendingTransfer(productId))
      .to.emit(supplyChain, "ProductTransferCancelled")
      .withArgs(productId, manufacturer.address, distributor.address);

    await supplyChain.connect(manufacturer).transferProduct(productId, distributor.address);
    await expect(supplyChain.connect(admin).cancelPendingTransfer(productId))
      .to.emit(supplyChain, "ProductTransferCancelled");
  });

  it("blocks revoked participants from new operations", async () => {
    await seedProduct();
    await supplyChain.revokeParticipant(manufacturer.address);
    await expect(
      supplyChain.connect(manufacturer).registerProduct(ethers.id("p2"), metadataHash),
    ).to.be.revertedWithCustomError(supplyChain, "NotAuthorized");
    await expect(
      supplyChain.connect(manufacturer).transferProduct(productId, distributor.address),
    ).to.be.revertedWithCustomError(supplyChain, "NotAuthorized");
  });

  it("verifyProduct returns registration state", async () => {
    await seedProduct();
    const result = await supplyChain.verifyProduct(productId);
    expect(result.registered).to.equal(true);
    expect(result.metadataHash).to.equal(metadataHash);
    expect(result.currentOwner).to.equal(manufacturer.address);
  });
});
