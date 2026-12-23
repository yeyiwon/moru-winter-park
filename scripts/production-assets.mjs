import {createHash} from 'node:crypto';
import {transformSync} from 'esbuild';
// Both deployments publish the same modules. Local names are shortened
// (57 KB less gzip); module-level names stay for diagnostics, shaders and content are untouched.
export function productionAsset(source,extension){
 if(!['.js','.css'].includes(extension))return source;
 return transformSync(source,{loader:extension==='.css'?'css':'js',target:'es2022',minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:true,legalComments:'inline'}).code;
}

export function releaseServiceWorker(source,files){
 // Hosting may copy authoring notes too; only shipped runtime formats define a release.
 const hashes=Object.fromEntries(Object.entries(files).filter(([name])=>name!=='/sw.js'&&name!=='/release.json'&&/\.(?:html|css|js|json|webmanifest|txt|svg|ico|woff2|jpg|jpeg|png|webp)$/.test(name)).sort(([a],[b])=>a.localeCompare(b)).map(([name,bytes])=>[name,createHash('sha256').update(bytes).digest('hex')]));
 if(hashes['/index.html'])hashes['/']=hashes['/index.html'];
 const id=createHash('sha256').update(JSON.stringify(hashes)).digest('hex').slice(0,20);
 return source.replace(/const CACHE=[^;]+;/,`const CACHE='winterlight-${id}';`).replace('const INTEGRITY={};','const INTEGRITY='+JSON.stringify(hashes)+';');
}

// Sites may append its authentication scripts to HTML. A release stamp verifies
// the app version without depending on provider-owned injected bytes.
export function stampReleaseHTML(html,worker){
 const id=worker.match(/const CACHE='([^']+)'/)[1];
 return html.replace('</head>',`<meta name="winter-release" content="${id}"></head>`);
}

// The browser otherwise finds ~230 modules one import level at a time, a network round trip per level.
// Lists every statically imported module, nearest first; `read` returns undefined for a missing file.
export function preloadModules(html,read){
 const origin='https://build.local',seen=new Set(),order=[];
 let queue=[...html.matchAll(/<script\b[^>]*type="module"[^>]*\bsrc="([^"]+)"/g)].map(m=>new URL(m[1],origin+'/'));
 const entries=new Set(queue.map(String));
 while(queue.length){const next=[];
  for(const url of queue){if(url.origin!==origin||seen.has(url.href))continue;seen.add(url.href);const source=read(url.pathname);
   if(source===undefined)throw Error('Imported module is missing: '+url.pathname);
   if(!entries.has(url.href))order.push(url.pathname+url.search);
   for(const m of source.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s*(?:[\w$*{}\s,]+?from\s*)?["']([^"'\n]+)["']/g))if(/^\.{0,2}\//.test(m[1]))next.push(new URL(m[1],url));
  }queue=next;}
 return html.replace('</head>',order.map(p=>`<link rel="modulepreload" href="${p}">`).join('')+'</head>');
}
