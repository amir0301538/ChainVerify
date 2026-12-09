import { expect } from "chai";
import { ethers } from "hardhat";

describe("SmokeTest", () => {
  it("deploys and pings", async () => {
    const factory = await ethers.getContractFactory("SmokeTest");
    const contract = await factory.deploy(7);
    await contract.waitForDeployment();
    expect(await contract.value()).to.equal(7n);
    expect(await contract.ping()).to.equal("pong");
    expect(await contract.NAME()).to.equal("ChainVerify SmokeTest");
  });

  it("updates value", async () => {
    const factory = await ethers.getContractFactory("SmokeTest");
    const contract = await factory.deploy(1);
    await contract.waitForDeployment();
    await (await contract.setValue(99)).wait();
    expect(await contract.value()).to.equal(99n);
  });
});
