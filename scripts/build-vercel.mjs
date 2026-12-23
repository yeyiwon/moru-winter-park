import {buildRevision} from './build-revision.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {preloadModules,productionAsset,releaseServiceWorker,stampReleaseHTML} from './production-assets.mjs';
const output='web-dist';fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});for(const entry of fs.readdirSync('dist')){if(['server','.openai'].includes(entry))continue;fs.cpSync(path.join('dist',entry),path.join(output,entry),{recursive:true});}
function optimize(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())optimize(file);else if(entry.name!=='sw.js'&&['.js','.css'].includes(path.extname(file)))fs.writeFileSync(file,productionAsset(fs.readFileSync(file,'utf8'),path.extname(file)));}}
optimize(output);
const page=path.join(output,'index.html'),module=name=>{const file=path.join(output,name);return fs.existsSync(file)?fs.readFileSync(file,'utf8'):undefined;};
fs.writeFileSync(page,preloadModules(fs.readFileSync(page,'utf8'),module));
const files=Object.fromEntries(fs.readdirSync(output,{recursive:true}).filter(name=>!(/\.(m4a|mp3)$/.test(name))&&fs.statSync(path.join(output,name)).isFile()).map(name=>['/'+name,fs.readFileSync(path.join(output,name))]));
const worker=releaseServiceWorker(fs.readFileSync(path.join(output,'sw.js'),'utf8'),files);
fs.writeFileSync(path.join(output,'index.html'),stampReleaseHTML(fs.readFileSync(path.join(output,'index.html'),'utf8'),worker));
fs.writeFileSync(path.join(output,'sw.js'),productionAsset(worker,'.js'));
console.log('Built Vercel web assets.');

fs.writeFileSync(path.join(output,'release.json'),JSON.stringify({revision:buildRevision(),apiOrigin:'https://bits-yeiwon-knowledge.expert-bass-1722.chatgpt.site'}));
