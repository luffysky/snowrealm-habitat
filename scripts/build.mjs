import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist');
for(const dir of ['web','core','products']) await cp(dir,`dist/${dir}`,{recursive:true});
await writeFile('dist/index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/web/"><a href="/web/">SnowRealm Habitat preview</a>');

await mkdir('dist/web/vendor',{recursive:true});
await cp('node_modules/pixi.js/dist/pixi.min.js','dist/web/vendor/pixi.min.js');
