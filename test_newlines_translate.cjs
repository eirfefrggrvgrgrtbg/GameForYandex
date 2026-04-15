const https = require('https');
const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=en&dt=t&q=' + encodeURIComponent("Первый\n\nВторой");

https.get(url, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    const json = JSON.parse(body);
    const translated = json[0].map(x => x[0]).join('');
    console.log(translated.split('\n\n'));
  });
});
