import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const factory = await ethers.getContractFactory("SmokeTest");
  const contract = await factory.deploy(42);
  const tx = contract.deploymentTransaction();
  const receipt = await contract.deploymentTransaction()?.wait();
  const address = await contract.getAddress();

  const result = {
    contract: "SmokeTest",
    address,
    deployer: deployer.address,
    txHash: tx?.hash ?? null,
    receiptStatus: receipt?.status ?? null,
    blockNumber: receipt?.blockNumber ?? null,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployedAt: new Date().toISOString(),
  };

  console.log(JSON.stringify(result, null, 2));

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, "localhost.json");
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
  console.log("Wrote", outFile);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
