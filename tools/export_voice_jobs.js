// data.js + voice.js 를 읽어 생성할 음성 목록(tools/voice_jobs.json)을 만듭니다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console }; vm.createContext(ctx);
for (const f of ['js/data.js', 'js/voice.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const jobs = vm.runInContext('voiceJobs()', ctx);
const styles = vm.runInContext('VOICE_STYLE', ctx);
fs.writeFileSync(path.join(__dirname, 'voice_jobs.json'), JSON.stringify({ styles, jobs }, null, 1));
console.log(`voice_jobs.json: ${jobs.length} clips`);
