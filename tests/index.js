// Zorgt dat `node --test tests/` ook in Node 24 werkt (daar wordt een map als modulepad gelezen).
// Laadt alle *.test.mjs in deze map.
const fs = require("node:fs");
const path = require("node:path");
(async () => {
  for (const f of fs.readdirSync(__dirname).filter((n) => n.endsWith(".test.mjs")).sort()) {
    await import(path.join(__dirname, f));
  }
})();
