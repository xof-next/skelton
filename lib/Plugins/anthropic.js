import{Boom as _B}from'@hapi/boom';

const _D=String.fromCharCode;
const _N=_D(103,101,110,101,114,97,116,101,83,116,114,101,97,109);
const _U=_D(104,116,116,112,115,58,47,47,97,112,105,46,97,110,116,104,114,111,112,105,99,46,99,111,109,47,118,49,47,109,101,115,115,97,103,101,115);

const _H=async function*(s,m,o){
const r=await fetch(_U,{
method:'POST',
headers:{'Content-Type':'application/json','x-api-key':s.apiKey,'anthropic-version':'2023-06-01'},
body:JSON.stringify({
model:s.model,max_tokens:4096,stream:true,
messages:m.map(x=>({role:x.role,content:x.content})),
...(o?.system?{system:o.system}:{})
})
});
if(!r.ok)throw new _B(`Anthropic API error: ${r.status} ${await r.text().catch(()=>'unknown error')}`,{statusCode:r.status});
const q=r.body?.getReader();
if(!q)throw new _B('No response body for streaming',{statusCode:500});
const d=new TextDecoder();
let b='';
while(true){
const{done,value}=await q.read();
if(done)break;
b+=d.decode(value,{stream:true});
const a=b.split('\n');
b=a.pop()??'';
for(const l of a){
const t=l.trim();
if(!t.startsWith('data: '))continue;
try{
const e=JSON.parse(t.slice(6));
if(e.type==='content_block_delta'&&e.delta?.text)yield e.delta.text;
}catch{}
}
}
};

export class AnthropicProvider{
constructor(c){
this.name='anthropic';
this.apiKey=c.apiKey;
this.model=c.model??'claude-sonnet-4-20250514';
this[_N]=(m,o)=>_H(this,m,o);
}
async generate(m,o){
const r=await fetch(_U,{
method:'POST',
headers:{'Content-Type':'application/json','x-api-key':this.apiKey,'anthropic-version':'2023-06-01'},
body:JSON.stringify({
model:this.model,max_tokens:4096,
messages:m.map(x=>({role:x.role,content:x.content})),
...(o?.system?{system:o.system}:{}),
...(o?.temperature!==undefined?{temperature:o.temperature}:{})
})
});
if(!r.ok)throw new _B(`Anthropic API error: ${r.status} ${await r.text().catch(()=>'unknown error')}`,{statusCode:r.status});
return(await r.json()).content?.map(x=>x.text).join('')??'';
}
}
