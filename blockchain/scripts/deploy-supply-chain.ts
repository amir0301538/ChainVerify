import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  const factory = await ethers.getContractFactory("SupplyChain");
  const contract = await factory.deploy();
  const tx = contract.deploymentTransaction();
  const receipt = await tx?.wait();
  const address = await contract.getAddress();

  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "SupplyChain.sol",
    "SupplyChain.json",
  );
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  const result = {
    contract: "SupplyChain",
    address,
    deployer: deployer.address,
    txHash: tx?.hash ?? null,
    receiptStatus: receipt?.status ?? null,
    blockNumber: receipt?.blockNumber ?? null,
    chainId: Number(network.chainId),
    network: "localhost",
    deployedAt: new Date().toISOString(),
    abi: artifact.abi,
  };

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "supplychain-localhost.json"),
    JSON.stringify(result, null, 2),
  );

  // Backend-accessible ABI + address (no secrets)
  const backendAbiDir = path.join(__dirname, "..", "..", "backend", "src", "blockchain", "abi");
  fs.mkdirSync(backendAbiDir, { recursive: true });
  fs.writeFileSync(
    path.join(backendAbiDir, "SupplyChain.json"),
    JSON.stringify({ contractName: "SupplyChain", abi: artifact.abi }, null, 2),
  );
  fs.writeFileSync(
    path.join(backendAbiDir, "deployment.json"),
    JSON.stringify(
      {
        address,
        chainId: Number(network.chainId),
        network: "localhost",
        deploymentBlock: receipt?.blockNumber ?? 0,
        deployer: deployer.address,
        txHash: tx?.hash ?? null,
        updatedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  );

  console.log(JSON.stringify({ ...result, abi: `[${artifact.abi.length} entries]` }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
