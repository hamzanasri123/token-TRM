import { Keypair } from '@solana/web3.js';
import * as fs from 'fs';
import * as path from 'path';

// Generate a new keypair
const keypair = Keypair.generate();

// Convert the keypair to a JSON string
const privateKey = JSON.stringify(Array.from(keypair.secretKey));

// Define the path to save the keypair
const keyPath = path.resolve(__dirname, '../keys/wallet.json');

// Save the keypair to a file
fs.writeFileSync(keyPath, privateKey, 'utf-8');

console.log(`Wallet keypair generated and saved to ${keyPath}`);
console.log(`Public Key: ${keypair.publicKey.toString()}`);
