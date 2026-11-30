'use strict';
/*
 * Adds a version to every script and style address in index.html, taken from the
 * file's content: node stamp.js
 * Browsers (and Cloudflare, which lets them keep files for hours) then fetch a
 * changed file at once instead of mixing old and new ones.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PUBLIC = path.join(__dirname, 'public');
const PAGE = path.join(PUBLIC, 'index.html');

/** The page as it should read for the current files. */
function stamped(html) {
  return html.replace(/(src|href)="(\/[\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, (all, attribute, file) => {
    // Line endings differ between computers, so they are left out of the version.
    const content = fs.readFileSync(path.join(PUBLIC, file), 'utf8').replace(/\r/g, '');
    const version = crypto.createHash('sha1').update(content).digest('hex').slice(0, 8);
    return `${attribute}="${file}?v=${version}"`;
  });
}

if (require.main === module) {
  fs.writeFileSync(PAGE, stamped(fs.readFileSync(PAGE, 'utf8')));
  console.log('index.html is up to date.');
}
module.exports = { stamped, PAGE };
