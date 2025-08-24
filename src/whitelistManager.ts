
  // whitelistManager.ts - Whitelist management for TERMA token
  import { 
    Connection, 
    Keypair, 
    PublicKey, 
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
  
  // Whitelist management class
  export class WhitelistManager {
    private whitelistedAddresses: Set<string>;
    private whitelistFilePath: string;
    private mintAddress: string;
  
    constructor(mintAddress: string) {
      this.mintAddress = mintAddress;
      this.whitelistedAddresses = new Set<string>();
      this.whitelistFilePath = path.resolve(__dirname, '../whitelist.json');
      this.loadWhitelist();
    }
  
    private loadWhitelist() {
      if (fs.existsSync(this.whitelistFilePath)) {
        const whitelistData = JSON.parse(fs.readFileSync(this.whitelistFilePath, 'utf-8'));
        this.whitelistedAddresses = new Set(whitelistData.addresses);
        console.log(`Loaded ${this.whitelistedAddresses.size} addresses from whitelist`);
      } else {
        // Initialize with creator's address
        const wallet = loadWallet();
        this.whitelistedAddresses.add(wallet.publicKey.toString());
        this.saveWhitelist();
        console.log('Created new whitelist with creator address');
      }
    }
  
    private saveWhitelist() {
      const whitelistData = {
        mintAddress: this.mintAddress,
        addresses: Array.from(this.whitelistedAddresses)
      };
      fs.writeFileSync(this.whitelistFilePath, JSON.stringify(whitelistData, null, 2), 'utf-8');
      console.log(`Saved ${this.whitelistedAddresses.size} addresses to whitelist`);
    }
  
    public isWhitelisted(address: string): boolean {
      return this.whitelistedAddresses.has(address);
    }
  
    public addToWhitelist(address: string) {
      if (this.isWhitelisted(address)) {
        console.log(`Address ${address} is already whitelisted`);
        return;
      }
  
      try {
        // Validate the address is a valid Solana public key
        new PublicKey(address);
        this.whitelistedAddresses.add(address);
        this.saveWhitelist();
        console.log(`Added ${address} to whitelist`);
      } catch (error) {
        console.error(`Invalid address: ${address}`);
        throw new Error(`Invalid address: ${address}`);
      }
    }
  
    public removeFromWhitelist(address: string) {
      if (!this.isWhitelisted(address)) {
        console.log(`Address ${address} is not whitelisted`);
        return;
      }
  
      this.whitelistedAddresses.delete(address);
      this.saveWhitelist();
      console.log(`Removed ${address} from whitelist`);
    }
  
    public getWhitelistedAddresses(): string[] {
      return Array.from(this.whitelistedAddresses);
    }
  
    // Function to check if a transfer is allowed
    public isTransferAllowed(from: string, to: string): boolean {
      // Always allow transfers from/to whitelisted addresses
      return this.isWhitelisted(from) || this.isWhitelisted(to);
    }
  }
  
  // Command line interface for whitelist management
  if (require.main === module) {
    const args = process.argv.slice(2);
    const command = args[0];
    const address = args[1];
    
    // Load token info
    const tokenInfoPath = path.resolve(__dirname, '../token-info.json');
    const tokenInfo = JSON.parse(fs.readFileSync(tokenInfoPath, 'utf-8'));
    
    const whitelistManager = new WhitelistManager(tokenInfo.mintAddress);
    
    switch (command) {
      case 'add':
        if (!address) {
          console.error('Address is required for add command');
          process.exit(1);
        }
        whitelistManager.addToWhitelist(address);
        break;
      case 'remove':
        if (!address) {
          console.error('Address is required for remove command');
          process.exit(1);
        }
        whitelistManager.removeFromWhitelist(address);
        break;
      case 'list':
        console.log('Whitelisted addresses:');
        whitelistManager.getWhitelistedAddresses().forEach(addr => {
          console.log(addr);
        });
        break;
      case 'check':
        if (!address) {
          console.error('Address is required for check command');
          process.exit(1);
        }
        console.log(`Address ${address} is ${whitelistManager.isWhitelisted(address) ? 'whitelisted' : 'not whitelisted'}`);
        break;
      default:
        console.log('Usage: npx ts-node src/whitelistManager.ts [add|remove|list|check] [address]');
        break;
    }
  }
  