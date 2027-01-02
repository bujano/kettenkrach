const fs=require('fs'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const js=['engine.js','save.js','net.js','art.js','main.js'].map(r).join('\n').replace(/<\/script/g,'<\\/script');
let h=r('page.html').replace('/*CSS*/',()=>r('style.css')).replace('/*JS*/',()=>js);
const ver=require('crypto').createHash('sha256').update(h).digest('hex').slice(0,10);h=h.replace('/*VERSION*/',ver);fs.writeFileSync(__dirname+'/../version.txt',ver);
fs.writeFileSync(__dirname+'/../index.html',h);console.log(h.length);
