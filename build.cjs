const esbuild=require('esbuild')
const fs=require('node:fs')
const pkg=require('./package.json')
const options={bundle:true,format:'esm',target:'es2022',charset:'utf8',minify:true,legalComments:'inline'}
esbuild.buildSync({...options,entryPoints:['src/vendor.js'],outfile:'dist/q5l-fy6-three.js',
 banner:{js:'/*!\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'*/'}})
esbuild.buildSync({...options,entryPoints:['src/card.js'],outfile:'dist/audi-q5l-card.js',loader:{'.webp':'dataurl'},
 banner:{js:'/*! Audi Q5L Card '+pkg.version+' | See NOTICE.md for asset credits */'}})
