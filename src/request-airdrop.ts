import { 
    Connection, 
    Keypair, 
    LAMPORTS_PER_SOL, 
    clusterApiUrl 
  } from '@solana/web3.js';
  import * as fs from 'fs';
  import * as path from 'path';
  
  // Load wallet from file
  const loadWallet = (): Keypair => {
    const keypairFile = fs.readFileSync(path.resolve(__dirname, '../keys/wallet.json'), 'utf-8');
    const keypairData = JSON.parse(keypairFile);
    return Keypair.fromSecretKey(new Uint8Array(keypairData));
  };
  
  // Request airdrop from devnet faucet
  async function requestAirdrop() {
    try {
      // Load wallet
      const wallet = loadWallet();
      console.log('Wallet public key:', wallet.publicKey.toString());
  
      // Connect to Solana devnet
      const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
      console.log('Connected to Solana devnet');
  
      // Check current balance
      const initialBalance = await connection.getBalance(wallet.publicKey);
      console.log(`Initial wallet balance: ${initialBalance / LAMPORTS_PER_SOL} SOL`);
  
      // Request airdrop (2 SOL)
      console.log('Requesting airdrop of 2 SOL...');
      const signature = await connection.requestAirdrop(wallet.publicKey, 2 * LAMPORTS_PER_SOL);
      
      // Confirm transaction
      await connection.confirmTransaction(signature, 'confirmed');
      console.log('Airdrop confirmed with signature:', signature);
  
      // Check new balance
      const newBalance = await connection.getBalance(wallet.publicKey);
      console.log(`New wallet balance: ${newBalance / LAMPORTS_PER_SOL} SOL`);
  
      return newBalance;
    } catch (error) {
      console.error('Error requesting airdrop:', error);
      throw error;
    }
  }
  
  // Run the airdrop request
  requestAirdrop().then((balance) => {
    console.log(`Wallet funded successfully! Current balance: ${balance / LAMPORTS_PER_SOL} SOL`);
  }).catch(err => {
    console.error('Failed to fund wallet:', err);
  });
  