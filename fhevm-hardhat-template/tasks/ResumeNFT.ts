import { FhevmType } from "@fhevm/hardhat-plugin";
import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";

task("resume:address", "Prints the ResumeNFT address")
  .addOptionalParam("address", "Optionally specify the ResumeNFT contract address")
  .setAction(async (args: TaskArguments, hre) => {
    const { deployments } = hre;
    const deployment = args.address ? { address: args.address } : await deployments.get("ResumeNFT");
    console.log(`ResumeNFT address is ${deployment.address}`);
  });

task("resume:mint", "Mint a resume NFT")
  .addParam("to", "receiver address")
  .addOptionalParam("did", "user DID", "")
  .addOptionalParam("uri", "metadata URI", "")
  .addParam("address", "ResumeNFT contract address")
  .setAction(async (args: TaskArguments, hre) => {
    const { ethers } = hre;
    const contract = await ethers.getContractAt("ResumeNFT", args.address);
    const tx = await contract.mintResume(args.to, args.did, args.uri);
    const receipt = await tx.wait();
    console.log(`tx: ${tx.hash} status=${receipt?.status}`);
  });

task("resume:endorse", "Endorse a resume by encrypted value")
  .addParam("address", "ResumeNFT contract address")
  .addParam("token", "token id")
  .addParam("value", "endorse value integer")
  .setAction(async (args: TaskArguments, hre) => {
    const { ethers, fhevm } = hre;
    await fhevm.initializeCLIApi();

    console.log(`ResumeNFT: ${args.address}`);

    const signers = await ethers.getSigners();
    const contract = await ethers.getContractAt("ResumeNFT", args.address);

    const v = parseInt(args.value);
    if (!Number.isInteger(v)) throw new Error("--value must be integer");

    const enc = await fhevm.createEncryptedInput(args.address, signers[0].address).add32(v).encrypt();
    const tx = await contract.connect(signers[0]).endorse(args.token, enc.handles[0], enc.inputProof);
    console.log(`Wait for tx: ${tx.hash}`);
    const receipt = await tx.wait();
    console.log(`status=${receipt?.status}`);

    const handle = await contract.getEncryptedEndorseCount(args.token);
    if (handle === ethers.ZeroHash) {
      console.log(`encrypted handle: ${handle}`);
      console.log("clear: 0");
      return;
    }

    const clear = await fhevm.userDecryptEuint(FhevmType.euint32, handle, args.address, signers[0]);
    console.log(`encrypted: ${handle}`);
    console.log(`clear: ${clear}`);
  });


