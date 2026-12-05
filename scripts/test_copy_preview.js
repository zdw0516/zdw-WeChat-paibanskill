const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const {spawnSync} = require('node:child_process');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wechat-copy-'));

async function exercise(script, mode) {
  const originals = [
    {textContent:'长段落', css:{fontSize:'16px',lineHeight:'30.4px',textAlign:'left',direction:'ltr'}},
    {textContent:'文末说明', css:{fontSize:'13px',lineHeight:'normal',textAlign:'start',direction:'ltr'}},
    {textContent:'过低行高', css:{fontSize:'16px',lineHeight:'1.9px',textAlign:'end',direction:'rtl'}},
    {textContent:'居中', css:{fontSize:'18px',lineHeight:'28px',textAlign:'center',direction:'ltr'}},
  ];
  const targets = originals.map(()=>({style:{}}));
  const clone = {querySelectorAll:()=>targets, get innerHTML(){return targets.map((t,i)=>`<p style="line-height:${t.style.lineHeight};text-align:${t.style.textAlign};">${originals[i].textContent}</p>`).join('');}};
  const article = {innerText:'长段落 文末说明 过低行高 居中',querySelectorAll:()=>originals,cloneNode:()=>clone};
  const button = {addEventListener(n,h){this.handler=h;}};
  const status = {};
  const oldRange = {};
  const selection = {ranges:[oldRange],get rangeCount(){return this.ranges.length;},getRangeAt(i){return this.ranges[i];},removeAllRanges(){this.ranges=[];},addRange(r){this.ranges.push(r);}};
  let copied, listener, legacyCalls=0, prevented=false;
  const document = {
    getElementById:id=>({'wechat-article-content':article,'copy-rich-article':button,'copy-rich-status':status}[id]),
    createRange:()=>({selectNodeContents(n){assert.equal(n,article);}}),
    addEventListener(n,cb){assert.equal(n,'copy');listener=cb;},
    removeEventListener(n,cb){assert.equal(cb,listener);listener=null;},
    execCommand(){legacyCalls++; if(mode==='fail')return false; copied={}; listener({clipboardData:{setData(k,v){copied[k]=v;}},preventDefault(){prevented=true;}});return true;}
  };
  let apiCalls=0;
  vm.runInNewContext(script, {document,Blob,window:{getComputedStyle:n=>n.css,getSelection:()=>selection,ClipboardItem:class{constructor(items){this.items=items;}}},navigator:{clipboard:{async write(items){apiCalls++;if(mode!=='modern')throw Error('denied');copied={};for(const [k,v]of Object.entries(items[0].items))copied[k]=await v.text();}}}});
  await button.handler();
  assert.equal(button.disabled,false);
  assert.equal(apiCalls,1);
  assert.equal(selection.ranges[0],oldRange);
  assert.equal(listener == null,true);
  if(mode==='fail'){assert.match(status.textContent,/失败/);return;}
  assert.match(status.textContent,/已复制/);
  assert.equal(copied['text/plain'],article.innerText);
  assert.equal(copied['text/html'],clone.innerHTML);
  assert.equal(targets[0].style.lineHeight,'30.40px');
  assert.equal(targets[1].style.textAlign,'left');
  assert.equal(targets[1].style.lineHeight,'23.40px');
  assert.equal(targets[2].style.lineHeight,'28.80px');
  assert.equal(targets[2].style.textAlign,'left');
  assert.equal(targets[3].style.textAlign,'center');
  assert.ok(!copied['text/html'].includes('copy-rich-article'));
  assert.equal(legacyCalls,mode==='modern'?0:1);
  if(mode!=='modern')assert.equal(prevented,true);
}
(async()=>{
try {
 fs.writeFileSync(path.join(root,'source.md'),'# 标题\n\n正文 **重点**。\n');
 const args=['--md',path.join(root,'source.md'),'--preset','academic','--output-dark-preview',path.join(root,'dark.html')];
 const result=spawnSync(process.execPath,[path.join(__dirname,'render.js'),...args],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const html=fs.readFileSync(path.join(root,'article-preview.html'),'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 for(const mode of ['modern','fallback','fail'])await exercise(script,mode);
 const body=fs.readFileSync(path.join(root,'article-body.html'),'utf8');
 assert.ok(!/<(?:script|style|button)\b/.test(body));
 assert.ok(body.includes('&quot;Songti SC&quot;'),'font family quotes not escaped');
 assert.ok(!fs.readFileSync(path.join(root,'dark.html'),'utf8').includes('copy-rich-article'));
 console.log('PASS: modern clipboard, denied-API fallback, total failure, normalized line-height/alignment, HTML escaping, preview isolation');
}finally{fs.rmSync(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
