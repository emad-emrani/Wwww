import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const modelsDir = path.resolve('public/models');
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
  console.log('Created public/models directory. Place .glb files here for auto-optimization.');
  process.exit(0);
}

const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.glb') && !f.endsWith('.opt.glb'));
for (const file of files) {
  const input = path.join(modelsDir, file);
  const tempOutput = path.join(modelsDir, file.replace('.glb', '.opt.glb'));
  console.log(`Optimizing ${file} (simplifying high-poly mesh & computing normals)...`);
  try {
    execSync(`npx @gltf-transform/cli optimize "${input}" "${tempOutput}" --simplify --simplify-error 0.01`, { stdio: 'inherit' });
    fs.renameSync(tempOutput, input);
    console.log(`Successfully optimized ${file}`);
  } catch (err) {
    console.warn(`Skipped CLI optimization for ${file}:`, err.message);
  }
}
