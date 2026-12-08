const fs = require('fs'), path = require('path');
const { run } = require('./harness');
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort()) require(path.join(__dirname, f));
run(process.argv[2]);
