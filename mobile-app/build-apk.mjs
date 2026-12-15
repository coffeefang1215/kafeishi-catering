import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const env = {
  ...process.env,
  JAVA_HOME: 'E:\\android-tools\\jdk17',
  ANDROID_HOME: 'E:\\android-tools\\sdk',
  ANDROID_SDK_ROOT: 'E:\\android-tools\\sdk',
  ANDROID_USER_HOME: 'E:\\android-tools\\.android',
  GRADLE_USER_HOME: 'E:\\android-tools\\.gradle',
};
env.Path = `${env.JAVA_HOME}\\bin;${env.ANDROID_HOME}\\platform-tools;${env.Path || process.env.Path || ''}`;

execSync('node sync-web.mjs', { cwd: __dirname, stdio: 'inherit', env });
execSync('npx.cmd cap sync android', { cwd: __dirname, stdio: 'inherit', env });
execSync('gradlew.bat assembleDebug --no-daemon', {
  cwd: path.join(__dirname, 'android'),
  stdio: 'inherit',
  env,
});

const apkSrc = path.join(__dirname, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const apkDst = path.resolve(__dirname, '..', '咖飞狮商家后台.apk');
fs.copyFileSync(apkSrc, apkDst);
console.log('[build-apk] APK updated at:', apkDst);
