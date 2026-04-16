const hre = require("hardhat");
require('dotenv').config();

async function main() {
  const { PRIVATE_KEY, TOKEN_ADDRESS, SIGNER_ADDRESS } = process.env;

  if (!TOKEN_ADDRESS || !SIGNER_ADDRESS) {
    console.error('Please set TOKEN_ADDRESS and SIGNER_ADDRESS in your environment');
    process.exit(1);
  }

  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);

  const MiningRewards = await hre.ethers.getContractFactory('MiningRewards');
  const mining = await MiningRewards.deploy(TOKEN_ADDRESS, SIGNER_ADDRESS);
  if (typeof mining.waitForDeployment === 'function') {
    await mining.waitForDeployment();
  } else if (typeof mining.deployed === 'function') {
    await mining.deployed();
  }

  let deployedAddress;
  if (typeof mining.getAddress === 'function') {
    deployedAddress = await mining.getAddress();
  } else if (mining.address) {
    deployedAddress = mining.address;
  } else if (mining.target) {
    deployedAddress = mining.target;
  }

  console.log('MiningRewards deployed to:', deployedAddress);

  // Optional: verify on block explorer if API key configured
  const POLYGONSCAN_API_KEY = process.env.POLYGONSCAN_API_KEY || '';
  if (POLYGONSCAN_API_KEY) {
    console.log('Attempting contract verification...');
    try {
      await hre.run('verify:verify', {
        address: deployedAddress,
        constructorArguments: [TOKEN_ADDRESS, SIGNER_ADDRESS],
      });
      console.log('Verification complete');
    } catch (err) {
      console.warn('Verification failed (you may need to run manually):', err.message || err);
    }
  } else {
    console.log('POLYGONSCAN_API_KEY not set; skipping verification');
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
