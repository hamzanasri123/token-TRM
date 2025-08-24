import { Connection, clusterApiUrl } from '@solana/web3.js';

// Connect to the Solana devnet
const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');

// Test the connection
async function testConnection() {
  try {
    const version = await connection.getVersion();
    console.log('Connection to Solana established successfully!');
    console.log('Solana version:', version);
    
    const slot = await connection.getSlot();
    console.log('Current slot:', slot);
  } catch (error) {
    console.error('Error connecting to Solana:', error);
  }
}

testConnection();
