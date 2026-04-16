import { ethers } from 'hardhat';

type DeployResult = {
  address: string;
  owner: string;
};

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);

  const AkofaRewards = await ethers.getContractFactory('AkofaRewards');
  const akofa = (await AkofaRewards.deploy()) as any;

  await akofa.deployed();

  const result: DeployResult = {
    address: akofa.address,
    owner: await akofa.owner(),
  };

  console.log('AkofaRewards deployed at:', result.address);
  console.log('AkofaRewards owner:', result.owner);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
