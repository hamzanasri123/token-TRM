import { 
    Connection, 
    Keypair, 
    PublicKey, 
    clusterApiUrl 
  } from '@solana/web3.js';
  import { 
    getOrCreateAssociatedTokenAccount,
    getAccount,
    getMint
  } from '@solana/spl-token';
  import * as fs from 'fs';
  import * as path from 'path';
  import { WhitelistManager } from './whitelistManager';
  
  // Load wallet from file
  const loadWallet = (): Keypair => {
    const keypairFile = fs.readFileSync(path.resolve(__dirname, '../keys/wallet.json'), 'utf-8');
    const keypairData = JSON.parse(keypairFile);
    return Keypair.fromSecretKey(new Uint8Array(keypairData));
  };
  
  // Load token info
  const loadTokenInfo = () => {
    const tokenInfoPath = path.resolve(__dirname, '../token-info.json');
    if (!fs.existsSync(tokenInfoPath)) {
      throw new Error('Token info file not found. Please create the token first.');
    }
    return JSON.parse(fs.readFileSync(tokenInfoPath, 'utf-8'));
  };
  
  // Test token functionality
  async function testTokenFunctionality() {
    try {
      console.log('=== TESTING TERMA TOKEN FUNCTIONALITY ===');
      
      // Load wallet and token info
      const wallet = loadWallet();
      const tokenInfo = loadTokenInfo();
      const mintAddress = new PublicKey(tokenInfo.mintAddress);
      
      console.log('Using wallet:', wallet.publicKey.toString());
      console.log('Token mint address:', mintAddress.toString());
      
      // Connect to Solana devnet
      const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
      console.log('Connected to Solana devnet');
      
      // Test 1: Verify token creation and mint info
      console.log('\n=== Test 1: Verify Token Creation ===');
      const mintInfo = await getMint(connection, mintAddress);
      
      console.log('Token Decimals:', mintInfo.decimals);
      console.log('Token Supply:', Number(mintInfo.supply) / (10 ** mintInfo.decimals));
      console.log('Mint Authority:', mintInfo.mintAuthority?.toString() || 'None');
      console.log('Freeze Authority:', mintInfo.freezeAuthority?.toString() || 'None');
      
      if (
        mintInfo.decimals === tokenInfo.decimals &&
        Number(mintInfo.supply) === tokenInfo.totalSupply * (10 ** tokenInfo.decimals)
      ) {
        console.log('✅ Token creation verified successfully');
      } else {
        console.log('❌ Token verification failed');
        console.log('Expected supply:', tokenInfo.totalSupply);
        console.log('Actual supply:', Number(mintInfo.supply) / (10 ** mintInfo.decimals));
      }
      
      // Test 2: Verify token balance in creator's account
      console.log('\n=== Test 2: Verify Token Balance ===');
      const tokenAccount = await getOrCreateAssociatedTokenAccount(
        connection,
        wallet,
        mintAddress,
        wallet.publicKey
      );
      
      const accountInfo = await getAccount(connection, tokenAccount.address);
      console.log('Creator token balance:', Number(accountInfo.amount) / (10 ** mintInfo.decimals));
      
      if (Number(accountInfo.amount) === tokenInfo.totalSupply * (10 ** tokenInfo.decimals)) {
        console.log('✅ Token balance verification successful');
      } else {
        console.log('❌ Token balance verification failed');
      }
      
      // Test 3: Verify whitelist functionality
      console.log('\n=== Test 3: Verify Whitelist Functionality ===');
      const whitelistManager = new WhitelistManager(tokenInfo.mintAddress);
      
      // Check if creator is whitelisted
      const creatorWhitelisted = whitelistManager.isWhitelisted(wallet.publicKey.toString());
      console.log('Creator whitelisted:', creatorWhitelisted);
      
      // Get all whitelisted addresses
      const whitelistedAddresses = whitelistManager.getWhitelistedAddresses();
      console.log('Number of whitelisted addresses:', whitelistedAddresses.length);
      console.log('Whitelisted addresses:', whitelistedAddresses);
      
      if (creatorWhitelisted && whitelistedAddresses.length >= 1) {
        console.log('✅ Whitelist functionality verified successfully');
      } else {
        console.log('❌ Whitelist functionality verification failed');
      }
      
      // Test 4: Verify transfer permission logic
      console.log('\n=== Test 4: Verify Transfer Permission Logic ===');
      
      // Test case 1: Transfer between whitelisted addresses
      const testCase1From = wallet.publicKey.toString(); // Creator (whitelisted)
      const testCase1To = whitelistedAddresses[1] || wallet.publicKey.toString(); // Another whitelisted address
      const testCase1Result = whitelistManager.isTransferAllowed(testCase1From, testCase1To);
      console.log('Transfer between whitelisted addresses allowed:', testCase1Result);
      
      // Test case 2: Transfer from whitelisted to non-whitelisted
      const testCase2From = wallet.publicKey.toString(); // Creator (whitelisted)
      const testCase2To = 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH'; // Random address (not whitelisted)
      const testCase2Result = whitelistManager.isTransferAllowed(testCase2From, testCase2To);
      console.log('Transfer from whitelisted to non-whitelisted allowed:', testCase2Result);
      
      // Test case 3: Transfer from non-whitelisted to whitelisted
      const testCase3From = 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH'; // Random address (not whitelisted)
      const testCase3To = wallet.publicKey.toString(); // Creator (whitelisted)
      const testCase3Result = whitelistManager.isTransferAllowed(testCase3From, testCase3To);
      console.log('Transfer from non-whitelisted to whitelisted allowed:', testCase3Result);
      
      // Test case 4: Transfer between non-whitelisted addresses
      const testCase4From = 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH'; // Random address (not whitelisted)
      const testCase4To = '5YNmS1R9nNSCDzb5a7mMJ1dwK9uHeAAF4CmPEwKgVWr8'; // Another random address (not whitelisted)
      const testCase4Result = whitelistManager.isTransferAllowed(testCase4From, testCase4To);
      console.log('Transfer between non-whitelisted addresses allowed:', testCase4Result);
      
      if (
        testCase1Result === true &&
        testCase2Result === true &&
        testCase3Result === true &&
        testCase4Result === false
      ) {
        console.log('✅ Transfer permission logic verified successfully');
      } else {
        console.log('❌ Transfer permission logic verification failed');
      }
      
      console.log('\n=== ALL TESTS COMPLETED ===');
      const testsSuccessful = 
        mintInfo.decimals === tokenInfo.decimals &&
        Number(mintInfo.supply) === tokenInfo.totalSupply * (10 ** tokenInfo.decimals) &&
        Number(accountInfo.amount) === tokenInfo.totalSupply * (10 ** tokenInfo.decimals) &&
        creatorWhitelisted && 
        whitelistedAddresses.length >= 1 &&
        testCase1Result === true &&
        testCase2Result === true &&
        testCase3Result === true &&
        testCase4Result === false;
      
      if (testsSuccessful) {
        console.log('🎉 All tests passed successfully! The TERMA token is ready for deployment.');
      } else {
        console.log('❌ Some tests failed. Please review the issues before deployment.');
      }
      
      return testsSuccessful;
    } catch (error) {
      console.error('Error testing token functionality:', error);
      throw error;
    }
  }
  
  // Run the tests
  testTokenFunctionality().then((success) => {
    if (success) {
      console.log('TERMA token functionality verified successfully!');
      process.exit(0);
    } else {
      console.error('TERMA token functionality verification failed!');
      process.exit(1);
    }
  }).catch(err => {
    console.error('Failed to test token functionality:', err);
    process.exit(1);
  });
  