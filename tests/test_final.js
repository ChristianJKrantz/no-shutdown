// Final Skills Exam (practice): Part 1's answers and feedback, and Part 2's IPv6 reachability rules (node tests/test_final.js)
const I=require('../ios.js'),C=require('../content.js'),L=require('../lab.js');
let fails=0;const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)fails++;};

// Part 1: the handout's numbers give the handout's answers
const q=L.genFinalLab({base:'192.168.1.0',a:126,b:62}),ans=q.fields.map(f=>L.show(f));
const want=['192.168.1.0/25','255.255.255.128','192.168.1.1','192.168.1.126','192.168.1.128/26','255.255.255.192','192.168.1.129','192.168.1.190',
  '192.168.1.126','192.168.1.125','192.168.1.1','192.168.1.5','192.168.1.126','fe80::a','192.168.1.190','192.168.1.189','192.168.1.129','192.168.1.133','192.168.1.190','fe80::b'];
ok(JSON.stringify(ans)===JSON.stringify(want),'the handout’s network gives the handout’s Addressing Table');
// every random lab: the shown answer is accepted, gets no feedback, a wrong one gets feedback, and every question has a hint
let bad=[];
for(let i=0;i<400;i++){const r=L.genFinalLab(),H=L.hintsFor(r);
  r.fields.forEach((f,j)=>{const a=L.show(f);if(!L.isRight(f,a))bad.push(`not accepted: ${f.label} ${a}`);if(!H[j].length)bad.push(`no hint: ${f.label}`);});
  if(r.diag(r.fields.map(f=>L.show(f))).some(x=>x!=null))bad.push('feedback on a right answer');
  if(r.diag(r.fields.map(f=>f.type==='choice'?'::':'1.2.3.4')).some(x=>x==null))bad.push('no feedback on a wrong answer');
  const {A,B}=r.L;if(B.net!==A.bc+1||A.last-A.first+1<r.L.a||B.last-B.first+1<r.L.b||2**(32-A.p)/2-2>=r.L.a)bad.push(`bad plan ${JSON.stringify(r.params)}`);}
ok(!bad.length,`400 random labs: answers accepted, feedback and hints everywhere ${bad.slice(0,3).join(' | ')}`);
ok(/broadcast/.test(q.diag(q.fields.map((f,j)=>j===3?'192.168.1.127':L.show(f)))[3]),'a broadcast address for the last usable is called out');
ok(/wastes/.test(q.diag(q.fields.map((f,j)=>j===0?'192.168.1.0/24':L.show(f)))[0]),'a prefix that wastes addresses is called out');
ok(!!L.finalFrom('192.168.1.0','126','62').base&&!L.finalFrom('10.0.0.0','100','40').err&&!!L.finalFrom('192.168.1.0','62','126').err&&!!L.finalFrom('192.168.1.5','126','62').err,'your-own-lab checks');

// Part 2: IPv6 reachability
const T=C.TASKS.find(x=>x.id==='final-practice'),t=T.build({final:'192.168.1.0',hosts:'126,62'}),n=t.net,D=n.devices,R=D.STCM;
const run=(d,cs)=>cs.forEach(c=>I.run(d,c,n));
const pc=(name,ip,mask,gw,ip6,gw6)=>Object.assign(D[name],{ip,mask,gw,ip6,p6:64,gw6});
pc('124-1','192.168.1.1','255.255.255.128','192.168.1.126','2001:db8:acad:a::10','fe80::a');
pc('214-1','192.168.1.129','255.255.255.192','192.168.1.190','2001:db8:acad:b::150','fe80::b');
ok(!n.ping6(D['124-1'],'fe80::a'),'no IPv6 gateway reply before STCM G0/0 is configured');
run(R,['enable','conf t','int g0/0','ip address 192.168.1.126 255.255.255.128','ipv6 address 2001:db8:acad:a::1/64','ipv6 address fe80::a link-local','no shut','int g0/1','ip address 192.168.1.190 255.255.255.192','ipv6 address 2001:DB8:ACAD:B::1/64','ipv6 address FE80::B link-local','no shut','end']);
ok(n.ping6(D['124-1'],'FE80::A')===true&&n.ping6(D['214-1'],'fe80::b')===true,'each host reaches its own link-local gateway (any case)');
ok(!n.ping6(D['124-1'],'fe80::b'),'but not the other LAN’s link-local');
ok(!n.ping6(D['124-1'],'2001:db8:acad:b::150'),'no route to the other LAN without ipv6 unicast-routing');
run(R,['conf t','ipv6 unicast-routing','end']);
ok(n.ping6(D['124-1'],'2001:db8:acad:b::150')==='remote','with ipv6 unicast-routing the other LAN answers');
D['214-1'].gw6='fe80::1';ok(!n.ping6(D['124-1'],'2001:db8:acad:b::150'),'a wrong IPv6 gateway on the far host breaks the reply');D['214-1'].gw6='fe80::b';
D['124-1'].p6=48;ok(!n.ping6(D['124-1'],'fe80::a'),'a wrong prefix length fails');D['124-1'].p6=64;
ok(C.x6('2001:DB8:acad:a::10')===C.x6('2001:db8:ACAD:A:0:0:0:10')&&C.x6('fe80::a::1')===null&&C.x6('192.168.1.1')===null,'IPv6 addresses compare in any form');
// the handout's passwords pass min-length 10, and the goals tick from the console and PC
run(R,['conf t','security passwords min-length 10','enable secret Enablepass','line con 0','password Lineconpass','login','end']);
ok(R.cfg.enableSecret==='Enablepass'&&R.cfg.lines.con.password==='Lineconpass','Enablepass and Lineconpass are long enough for min-length 10');
const pg=D['124-1'];pg.out=[];I.run(pg,'ipconfig',n);const o=pg.out.map(x=>x.t).join('');
ok(/IPv6 Address.*2001:DB8:ACAD:A::10/.test(o)&&/FE80::A/.test(o)&&/192\.168\.1\.126/.test(o),'ipconfig shows the IPv4 and IPv6 settings');
I.run(pg,'ping fe80::a',n);I.run(pg,'ping 192.168.1.126',n);
ok(t.goals.find(g=>/^Test: from 124-1/.test(g.text)).check(n),'the 124-1 ping goal ticks after both pings');

console.log(fails?'FAILED':'all passed');process.exit(fails?1:0);
