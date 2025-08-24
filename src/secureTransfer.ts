
  // secureTransfer.ts - Secure transfer module for TERMA token
  import { 
    Connection, 
    Keypair, 
    PublicKey, 
    clusterApiUrl 
  } from '@solana/web3.js';
  import { 
    getOrCreateAssociatedTokenAccount, 
    transfer 
  } from '@solana/spl-token';
  import * as fs from 'fs';
  import * as path from 'path';
  
  // Load whitelist
  const loadWhitelist = () => {
    const whitelistPath = path.resolve(__dirname, '../whitelist.json');
    if (!fs.existsSync(whitelistPath)) {
      throw new Error('Whitelist file not found.');
    }
    return JSON.parse(fs.readFileSync(whitelistPath, 'utf-8'));
  };
  
  // Check if address is whitelisted
  const isWhitelisted = (address: string): boolean => {
    const whitelist = loadWhitelist();
    return whitelist.addresses.includes(address);
  };
  
  // Check if transfer is allowed
  const isTransferAllowed = (from: string, to: string): boolean => {
    return isWhitelisted(from) || isWhitelisted(to);
  };
  
  // Secure transfer function
  export async function secureTransfer(
    connection: Connection,
    payer: Keypair,
    from: PublicKey,
    to: PublicKey,
    amount: number
  ): Promise<string> {
    // Load token info
    const tokenInfoPath = path.resolve(__dirname, '../token-info.json');
    const tokenInfo = JSON.parse(fs.readFileSync(tokenInfoPath, 'utf-8'));
    const mintAddress = new PublicKey(tokenInfo.mintAddress);
    
    // Check if transfer is allowed
    if (!isTransferAllowed(from.toString(), to.toString())) {
      throw new Error(`Transfer not allowed: ${from.toString()} to ${to.toString()} is not whitelisted`);
    }
    
    // Get source token account
    const fromTokenAccount = await getOrCreateAssociatedTokenAccount(
      connection,
      payer,
      mintAddress,
      from
    );
    
    // Get destination token account
    const toTokenAccount = await getOrCreateAssociatedTokenAccount(
      connection,
      payer,
      mintAddress,
      to
    );
    
    // Execute transfer
    const signature = await transfer(
      connection,
      payer,
      fromTokenAccount.address,
      toTokenAccount.address,
      from,
      amount * (10 ** tokenInfo.decimals)
    );
    
    return signature;
  }
  