import { ethers } from "hardhat";

async function main() {
  console.log("Deploying ResumeNFT contract...");

  const ResumeNFT = await ethers.getContractFactory("ResumeNFT");
  const resumeNFT = await ResumeNFT.deploy();

  await resumeNFT.waitForDeployment();

  console.log(`ResumeNFT deployed to: ${await resumeNFT.getAddress()}`);
  console.log(`Transaction hash: ${resumeNFT.deploymentTransaction()?.hash}`);
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
