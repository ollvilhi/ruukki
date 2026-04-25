const fs = require("fs");
const path = require("path");

const rootDir = path.join(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const docsDir = path.join(rootDir, "docs");

function copyDirectory(src, dest) {
  fs.mkdirSync(dest, { recursive: true });

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  fs.rmSync(docsDir, { recursive: true, force: true });
  copyDirectory(publicDir, docsDir);

  // Helpottaa Pages-julkaisua, jos repo kayttaa tiedostoja jotka alkavat alaviivalla.
  fs.writeFileSync(path.join(docsDir, ".nojekyll"), "\n", "utf8");

  console.log(`Rakennettu: ${docsDir}`);
}

main();
