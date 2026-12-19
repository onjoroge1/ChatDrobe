// A device clock that is wrong by minutes must not lock out a paying member, and the
// correction must never let a proof outlive its real, server-signed expiry.
const test=require('node:test'),assert=require('node:assert/strict');
const {generateKeyPairSync,sign,createHash,webcrypto}=require('node:crypto');
const {create}=require('../extension/billing-client.js'),verifier=require('../extension/entitlement.js');
const hash=v=>createHash('sha256').update(v).digest('hex');
function fixture(skewMs){
 let server=1700000000000;const local=()=>server-skewMs;
 const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),storageData={},alarms=new Map();
 const token=device=>{const iat=Math.floor(server/1000),body=[{alg:'ES256',typ:'JWT',kid:'k'},{iss:'chatdrobe-billing-test',aud:'chatdrobe-extension',sub:hash('m'),did:hash(device),environment:'test',plan:'plus',accessSource:'stripe_test',iat,exp:iat+600}].map(v=>Buffer.from(JSON.stringify(v)).toString('base64url')).join('.');return body+'.'+sign('sha256',Buffer.from(body),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url');};
 let offline=false;
 const fetcher=async(url,o)=>{if(offline)throw Error('offline');const a=new URL(url).searchParams.get('action'),c=o.headers.Authorization.slice(7);const r=a==='start'?{code:'ABCDE-12345-ABCDE-12345',expiresAt:server/1000+600,verificationUrl:'https://www.chatdrobe.com/account/#link=ABCDE-12345-ABCDE-12345'}:a==='poll'?{linked:true,account:{email:'m@example.test'}}:a==='entitlement'?{account:{email:'m@example.test'},token:token(c),billingEnabled:true}:{ok:true};return new Response(JSON.stringify(r),{status:200});};
 const client=create({storage:{get:async k=>({[k]:structuredClone(storageData[k])}),set:async v=>Object.assign(storageData,structuredClone(v))},alarms:{create:async(k,v)=>alarms.set(k,v),clear:async k=>alarms.delete(k)},fetcher,config:{billingOrigin:'https://www.chatdrobe.com',entitlementKey:{keyId:'k',publicJwk:publicKey.export({format:'jwk'})}},extensionId:'a'.repeat(32),now:local,cryptoApi:webcrypto,verify:verifier.verify});
 return {client,alarms,local,advance:ms=>{server+=ms;},goOffline:()=>{offline=true;}};
}
async function linked(skew){const f=fixture(skew);await f.client.start();await f.client.refresh();return f;}
for(const [label,skew] of [['ten minutes slow',600000],['fifteen minutes fast',-900000],['in sync',0]])
 test(`a device clock ${label} still unlocks a fresh signed Plus proof`,async()=>{const f=await linked(skew),s=await f.client.status();assert.equal(s.premium,true,s.lastError);
  // The expiry alarm fires at the proof's real expiry, expressed in the device's own clock.
  assert.equal(f.alarms.get('chatdrobe:billing-expiry').when,f.local()+600000);});
for(const [label,skew] of [['slow',600000],['fast',-900000]])
 test(`a ${label} device clock cannot keep a proof past its real expiry`,async()=>{const f=await linked(skew);f.goOffline();f.advance(590000);assert.equal((await f.client.status()).premium,true);f.advance(11000);assert.equal((await f.client.status()).premium,false);await f.client.refresh();assert.equal((await f.client.status()).premium,false);});
test('an implausible clock difference over a day is not trusted',async()=>{const f=await linked(2*86400000);assert.equal((await f.client.status()).premium,false);});
