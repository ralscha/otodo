const fs = require('node:fs');
const path = require('node:path');
const { version } = require('./package.json');

const target = path.join(__dirname, 'src/environments/environment.prod.ts');
const timestamp = Math.floor(Date.now() / 1000);
const source = fs.readFileSync(target, 'utf8');
const updated = source
  .replace(/version: '[^']*'/, `version: '${version}'`)
  .replace(/buildTimestamp: \d+/, `buildTimestamp: ${timestamp}`);
fs.writeFileSync(target, updated);
