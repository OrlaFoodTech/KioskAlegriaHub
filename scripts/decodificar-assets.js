// Quando o projeto chega em um único arquivo de texto, as imagens vêm em base64 (*.b64).
// Este script roda no npm install e recria os arquivos .png/.gif. Se não houver *.b64, não faz nada.
const fs = require('fs');
const path = require('path');

function varrer(dir) {
  if (!fs.existsSync(dir)) return;
  for (const nome of fs.readdirSync(dir)) {
    const p = path.join(dir, nome);
    if (fs.statSync(p).isDirectory()) varrer(p);
    else if (p.endsWith('.b64')) {
      const bytes = Buffer.from(fs.readFileSync(p, 'utf8').replace(/\s+/g, ''), 'base64');
      fs.writeFileSync(p.slice(0, -4), bytes);
      console.log('asset decodificado:', path.basename(p.slice(0, -4)), bytes.length, 'bytes');
    }
  }
}
varrer(path.join(__dirname, '..', 'assets'));
