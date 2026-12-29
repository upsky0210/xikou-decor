// 發布時更新靜態匯入對照表，無需建置網站。
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const version=process.argv[2];
if(!/^[a-zA-Z0-9-]+$/.test(version))throw Error('請提供版本號');
const imports={three:'./vendor/three/three.module.js'};
for(const dir of ['js','data'])for(const file of readdirSync(dir).filter(f=>f.endsWith('.js'))){
  const key='./'+dir+'/'+file;
  imports[key]=key+'?v='+version;
}
const html=readFileSync('index.html','utf8').replace(/<script type="importmap">.*?<\/script>/,'<script type="importmap">'+JSON.stringify({imports})+'</script>').replace(/(href="style\.css|src="js\/app\.js)(?:\?v=[\w-]+)?"/g,'$1?v='+version+'"');
writeFileSync('index.html',html);
