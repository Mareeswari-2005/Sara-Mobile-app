// setup.js - Run once to set up the environment
const fs = require('fs');
const crypto = require('crypto');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🚀 SARA Mobile App Setup\n');

function generateSecret() {
  return crypto.randomBytes(64).toString('hex');
}

async function setup() {
  try {
    // Check if .env exists
    if (fs.existsSync('.env')) {
      const answer = await askQuestion('.env file exists. Overwrite? (y/N): ');
      if (answer.toLowerCase() !== 'y') {
        console.log('Setup cancelled.');
        rl.close();
        return;
      }
    }

    const mongodbURI = await askQuestion('Enter MongoDB URI: ');
    const googleClientId = await askQuestion('Enter Google Client ID (optional): ');
    const googleClientSecret = await askQuestion('Enter Google Client Secret (optional): ');

    const envContent = `# SARA Mobile App Configuration
MONGODB_URI=${mongodbURI}
SESSION_SECRET=${generateSecret()}

# Google OAuth Configuration
GOOGLE_CLIENT_ID=${googleClientId || 'your-google-client-id-here'}
GOOGLE_CLIENT_SECRET=${googleClientSecret || 'your-google-client-secret-here'}

# App Settings
PORT=3000
NODE_ENV=development
`;

    fs.writeFileSync('.env', envContent);
    
    console.log('\n✅ Setup completed!');
    console.log('📁 .env file created');
    console.log('🔐 Session secret generated');
    console.log('\n🎯 Next steps:');
    console.log('   1. Add your logo as public/images/logo.png');
    console.log('   2. Run: npm install');
    console.log('   3. Run: npm start');
    console.log('   4. Open: http://localhost:3000/splash');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
  } finally {
    rl.close();
  }
}

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

setup();