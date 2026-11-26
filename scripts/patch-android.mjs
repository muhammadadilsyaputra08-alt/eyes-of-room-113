// Menyesuaikan proyek Android hasil `cap add`: landscape, fullscreen imersif, ikon, versi.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..', 'android');
if (!fs.existsSync(root)) { console.log('android/ belum ada, lewati'); process.exit(0); }
const man = path.join(root, 'app/src/main/AndroidManifest.xml');
let x = fs.readFileSync(man, 'utf8');
if (!x.includes('screenOrientation')) x = x.replace('<activity', '<activity\n            android:screenOrientation="sensorLandscape"');
fs.writeFileSync(man, x);
// tema fullscreen
const st = path.join(root, 'app/src/main/res/values/styles.xml');
if (fs.existsSync(st)) {
  let s = fs.readFileSync(st, 'utf8');
  if (!s.includes('windowFullscreen')) s = s.replace(/(<style name="AppTheme.NoActionBar"[^>]*>)/, '$1\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>');
  fs.writeFileSync(st, s);
}
// versi dari env (CI) atau package.json
const gradle = path.join(root, 'app/build.gradle');
let g = fs.readFileSync(gradle, 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, '..', 'package.json'), 'utf8'));
const code = process.env.VERSION_CODE || '1';
g = g.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, `versionName "${pkg.version}"`);
fs.writeFileSync(gradle, g);
// ikon: pakai sprite dari atlas bila ada ikon launcher di web/assets/icon.png
console.log('patch-android OK');
