const https = require('https');
https.get('https://raw.githubusercontent.com/hufrea/testdpi/v0.17.3/README.md', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => console.log(data));
});
