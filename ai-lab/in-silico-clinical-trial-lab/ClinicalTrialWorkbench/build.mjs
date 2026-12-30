import {compileTemplate} from 'vue/compiler-sfc'
import {build} from 'esbuild'
import {mkdir,cp,writeFile,readFile} from 'node:fs/promises'
await mkdir('dist',{recursive:true})
for(const s of ['assets','data'])await cp(s,'dist/'+s,{recursive:true})
for(const s of ['index.html','workbench.css']) await cp('src/'+s,'dist/'+s)
await build({entryPoints:['src/app.js'],bundle:true,plugins:[{name:'templates',setup(b){b.onLoad({filter:/[.]html$/},async({path})=>{let r=compileTemplate({filename:path,id:'trial',source:await readFile(path,'utf8'),transformAssetUrls:false});if(r.errors.length)throw r.errors[0];return {contents:r.code}})}}],outfile:'dist/workbench.js',minify:true,target:['es2020'],legalComments:'eof',define:{'process.env.NODE_ENV':'"production"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'}})
let notes=[await readFile('vendor/pdf-licences.txt','utf8')]
for(const pkg of ['vue','primevue','@primevue/core','@primevue/icons','@primeuix/utils','@primeuix/styled','@primeuix/styles','chart.js','@kurkle/color','papaparse']) {
 for(const name of ['LICENSE','LICENSE.md','LICENSE.txt','LICENSE.MD']){
  try{notes.push(pkg+'\n'+await readFile('node_modules/'+pkg+'/'+name,'utf8'));break}catch{}
 }
}
await writeFile('dist/assets/notices.txt',notes.join('\n\n'))

// Bundle the identical page for offline use. Keep the configuration readable
// above all bundled assets. User imports and selections are never included.
const page=await readFile('dist/index.html','utf8')
const config=JSON.parse(page.match(/<script id="trial-config" type="application\/json">([\s\S]*?)<\/script>/)[1])
const embedded={}
for(const path of new Set(config.models.flatMap(m=>m.files))){
 if(!/^\.\/data\/[a-zA-Z0-9_.-]+\.csv$/.test(path))throw Error('Use a CSV in ./data/ for a bundled model.')
 embedded[path]=await readFile(path,'utf8')
}
const inline=async(file,mime)=>'data:'+mime+';base64,'+(await readFile('assets/'+file)).toString('base64')
const emblem=await inline('brand.svg','image/svg+xml')
const welcomeArt=await inline('HDT.webp','image/webp')
let css=await readFile('dist/workbench.css','utf8')
for(const [file,mime] of [['Inter.woff2','font/woff2'],['DMSans_700Bold.ttf','font/ttf'],['cortex.webp','image/webp'],['participant-figures.png','image/png'],['clinical-digital-twins.png','image/png']]){
 css=css.replaceAll('./assets/'+file,await inline(file,mime))
}
const js=(await readFile('dist/workbench.js','utf8')).replaceAll('./assets/brand.svg',emblem).replaceAll('./assets/HDT.webp',welcomeArt).replace(/<\/script/gi,'<\\/script')
const legal=notes.concat([await readFile('assets/fonts-license.txt','utf8')]).join('\n\n').replace(/<\/script/gi,'<\\/script')
const file=page.replace(/<link rel="icon"[\s\S]*?<\/head>/,()=>'<link rel="icon" href="'+emblem+'">\n<style>'+css+'</style>\n</head>')
 .replace('</body>',()=>[
  '<script type="application/json" id="embedded-data">'+JSON.stringify(embedded).replaceAll('<','\\u003c')+'</script>',
  '<script>\n'+js+'\n</script>',
  '<script type="text/plain" id="licences">\n'+legal+'\n</script>',
  '</body>'
 ].join('\n'))
await writeFile('dist/ClinicalTrialWorkbench.html',file)
