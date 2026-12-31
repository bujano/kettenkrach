const fs=require('fs'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const js=['engine.js','save.js','net.js','art.js','main.js'].map(r).join('\n').replace(/<\/script/g,'<\\/script');
let h=r('page.html').replace('/*CSS*/',()=>r('style.css')).replace('/*JS*/',()=>js);
fs.writeFileSync(__dirname+'/../index.html',h);console.log(h.length);
