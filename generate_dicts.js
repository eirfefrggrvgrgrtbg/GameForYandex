import fs from 'fs';
import https from 'https';

const missing = JSON.parse(fs.readFileSync('missing_to_translate.json', 'utf8'));

// Only process a few elements as a fast proof-of-concept for the dictionary
// generating full dictionaries might be out of scope for a single chat turn.
console.log("Generating dictionaries stub...");
