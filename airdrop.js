const { Connection, PublicKey, clusterApiUrl } = require('@solana/web3.js');

const pubkeyArg = process.argv[2];
if (!pubkeyArg) {
  console.log('Usage: node airdrop.js <F1Af3wPQzdd7vkbehFCLGGZVWCYV3QFkVda6hVLTXzK9>');
  process.exit(1);
}

(async () => {
  const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
  const pubkey = new PublicKey(pubkeyArg);
  console.log('Requesting airdrop...');
  const sig = await connection.requestAirdrop(pubkey, 5 * 1e9);
  await connection.confirmTransaction(sig, 'confirmed');
  console.log('Airdrop done:', sig);
})();
