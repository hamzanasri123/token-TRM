import { 
  Connection, 
  Keypair, 
  PublicKey, 
  Transaction, 
  sendAndConfirmTransaction, 
  clusterApiUrl 
} from '@solana/web3.js';
import { 
  createMint, 
  getOrCreateAssociatedTokenAccount, 
  mintTo, 
  transfer, 
  Account, 
  getMint, 
  createSetAuthorityInstruction, 
  AuthorityType 
} from '@solana/spl-token';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

// Token parameters
const TOKEN_NAME = 'TERMA';
const TOKEN_SYMBOL = 'TRM';
const TOKEN_DECIMALS = 9;
const TOTAL_SUPPLY = 1_000_000_000 * (10 ** TOKEN_DECIMALS); 
// Load wallet from file
const loadWallet = (): Keypair => {
  const keypairFile = fs.readFileSync(path.resolve(__dirname, '../keys/wallet.json'), 'utf-8');
  const keypairData = JSON.parse(keypairFile);
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
};

// Helper function to confirm proceeding
async function confirmProceed(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise((resolve) => {
    rl.question(`${message} (y/n): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

// Create token on mainnet
async function deployTokenToMainnet() {
  try {
    console.log('=== TERMA TOKEN MAINNET DEPLOYMENT ===');
    console.log(`Token Name: ${TOKEN_NAME}`);
    console.log(`Token Symbol: ${TOKEN_SYMBOL}`);
    console.log(`Decimals: ${TOKEN_DECIMALS}`);
    console.log(`Total Supply: ${TOTAL_SUPPLY / (10 ** TOKEN_DECIMALS)}`);
    
    const proceed = await confirmProceed('Are you sure you want to deploy to MAINNET? This will cost real SOL.');
    if (!proceed) {
      console.log('Deployment cancelled.');
      return;
    }
    
    // Load wallet
    const wallet = loadWallet();
    console.log('Using wallet:', wallet.publicKey.toString());

    // Connect to Solana mainnet
    const connection = new Connection(clusterApiUrl('mainnet-beta'), 'confirmed');
    console.log('Connected to Solana mainnet-beta');

    // Check wallet balance before proceeding
    const balance = await connection.getBalance(wallet.publicKey);
    console.log(`Wallet balance: ${balance / 10**9} SOL`);
    
    if (balance < 10000000) { // 0.01 SOL minimum recommended
      console.warn('WARNING: Low wallet balance. Deployment might fail due to insufficient funds.');
      const continueAnyway = await confirmProceed('Continue with deployment despite low balance?');
      if (!continueAnyway) {
        console.log('Deployment cancelled due to low balance.');
        return;
      }
    }

    // Create the token mint
    console.log('Creating token mint on mainnet...');
    const mint = await createMint(
      connection,
      wallet,
      wallet.publicKey,
      wallet.publicKey,
      TOKEN_DECIMALS
    );
    console.log('Token mint created:', mint.toString());

    // Create an associated token account for the creator
    console.log('Creating token account for creator...');
    const tokenAccount: Account = await getOrCreateAssociatedTokenAccount(
      connection,
      wallet,
      mint,
      wallet.publicKey
    );
    console.log('Token account created:', tokenAccount.address.toString());

    // Mint the total supply to the creator's account
    console.log(`Minting ${TOTAL_SUPPLY / (10 ** TOKEN_DECIMALS)} tokens to creator...`);
    await mintTo(
      connection,
      wallet,
      mint,
      tokenAccount.address,
      wallet,
      TOTAL_SUPPLY
    );
    console.log('Tokens minted successfully');

    // Initialize whitelist
    const whitelistedAddresses = [
      wallet.publicKey.toString(),
      '8ZKS7UgQxAiQZ4ViC4ikkBQvwQj6iCKnGUVv9G6Xs47w',
      'GvctxcyCcbYqpbDZQYHxF5Wt3UD8ARFhKQ2LGMRWjE5B'
    ];
    
    // Save whitelist
    fs.writeFileSync(
      path.resolve(__dirname, '../whitelist.json'),
      JSON.stringify(whitelistedAddresses, null, 2),
      'utf-8'
    );
    console.log('Whitelist saved with', whitelistedAddresses.length, 'addresses');

    // Save token information to a file
    const tokenInfo = {
      name: TOKEN_NAME,
      symbol: TOKEN_SYMBOL,
      decimals: TOKEN_DECIMALS,
      totalSupply: TOTAL_SUPPLY / (10 ** TOKEN_DECIMALS),
      mintAddress: mint.toString(),
      creatorAddress: wallet.publicKey.toString(),
      creatorTokenAccount: tokenAccount.address.toString(),
      network: 'mainnet-beta',
      deploymentDate: new Date().toISOString()
    };

    fs.writeFileSync(
      path.resolve(__dirname, '../token-info.json'),
      JSON.stringify(tokenInfo, null, 2),
      'utf-8'
    );
    console.log('Token information saved to token-info.json');

    // Optional: Disable future minting
    const disableMintingOption = await confirmProceed('Do you want to disable future minting capability? This action CANNOT be undone!');
    if (disableMintingOption) {
      console.log('Revoking mint authority...');
      const transaction = new Transaction().add(
        createSetAuthorityInstruction(
          mint,
          wallet.publicKey,
          AuthorityType.MintTokens,
          null
        )
      );
      
      await sendAndConfirmTransaction(connection, transaction, [wallet]);
      console.log('Mint authority revoked successfully. No more tokens can be minted.');
    }

    console.log('=== DEPLOYMENT COMPLETE ===');
    console.log('Token Address:', mint.toString());
    console.log('Remember to update any frontends or applications with the new mainnet address.');
    
    return {
      mint,
      tokenAccount,
      wallet
    };
  } catch (error) {
    console.error('Error deploying token to mainnet:', error);
    throw error;
  }
}

// Run the token creation on mainnet
deployTokenToMainnet().then(() => {
  console.log('TERMA token deployed successfully to mainnet!');
  process.exit(0);
}).catch(err => {
  console.error('Failed to deploy token to mainnet:', err);
  process.exit(1);
});