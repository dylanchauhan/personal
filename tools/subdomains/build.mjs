import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {sections} from './worker.mjs';
const dir='.cloudflare/output/v1';
const worker=dir+'/workers/default';
mkdirSync(worker+'/bundle',{recursive:true});
writeFileSync(dir+'/config.json',JSON.stringify({buildContext:{isPreview:false}}));
writeFileSync(worker+'/worker.config.json',JSON.stringify({
  name:'personal-subdomains',compatibilityDate:'2026-12-01',workersDev:false,previewUrls:false,
  triggers:sections.map(s=>({type:'fetch',pattern:s+'.dylanchauhan.com/*',zone:'dylanchauhan.com'})),
  manifest:{type:'complete',mainModule:'worker.mjs',modules:{'worker.mjs':{type:'esm'}}}
}));
copyFileSync(new URL('./worker.mjs',import.meta.url),worker+'/bundle/worker.mjs');
