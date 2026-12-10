// 17.8.2 Skills Integration Challenge: Part 1's answers and feedback, and Part 2's network: SSH with privilege 15, IPv6
// reachability, the Web Browser and DNS (node tests/test_sic.js)
const I=require('../ios.js'),C=require('../content.js'),L=require('../lab.js');
let fails=0;const ok=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)fails++;};

// Part 1: the handout's numbers give the handout's subnet table and Addressing Table
const q=L.genSicLab({base:'192.168.0.0',hosts:[100,50,25,25]}),ans=q.fields.map(f=>L.show(f));
const want=['192.168.0.0/25','255.255.255.128','192.168.0.1','192.168.0.126','192.168.0.127',
  '192.168.0.128/26','255.255.255.192','192.168.0.129','192.168.0.190','192.168.0.191',
  '192.168.0.192/27','255.255.255.224','192.168.0.193','192.168.0.222','192.168.0.223',
  '192.168.0.224/27','255.255.255.224','192.168.0.225','192.168.0.254','192.168.0.255',
  '192.168.0.1','192.168.0.129','192.168.0.193','192.168.0.2','192.168.0.1','192.168.0.130','192.168.0.129','192.168.0.194','192.168.0.193',
  '192.168.0.126','192.168.0.190','192.168.0.222','fe80::1'];
ok(JSON.stringify(ans)===JSON.stringify(want),'the handout’s network gives the handout’s tables (Guest 192.168.0.224/27)');
let bad=[];
for(let i=0;i<400;i++){const r=L.genSicLab(),H=L.hintsFor(r);
  r.fields.forEach((f,j)=>{const a=L.show(f);if(!L.isRight(f,a))bad.push(`not accepted: ${f.label} ${a}`);if(!H[j].length)bad.push(`no hint: ${f.label}`);});
  if(r.diag(r.fields.map(f=>L.show(f))).some(x=>x!=null))bad.push('feedback on a right answer');
  if(r.diag(r.fields.map(f=>f.type==='choice'?'::':'1.2.3.4')).some(x=>x==null))bad.push('no feedback on a wrong answer');
  const o=r.L.order;o.forEach((s,k)=>{if(k&&s.net!==o[k-1].bc+1)bad.push('not back to back');if(k&&s.size>o[k-1].size)bad.push('not biggest first');
    if(s.last-s.first+1<s.H||s.size/2-2>=s.H)bad.push(`wrong size for ${s.H}`);});
  if(o[3].bc>r.L.base+255)bad.push('past the /24');}
ok(!bad.length,`400 random labs: answers accepted, feedback and hints everywhere, subnets biggest first ${bad.slice(0,3).join(' | ')}`);
const at=(j,v)=>q.diag(q.fields.map((f,k)=>k===j?v:L.show(f)))[j];
ok(/broadcast/.test(at(3,'192.168.0.127')),'a broadcast address for the last usable is called out');
ok(/next subnet/.test(at(4,'192.168.0.128')),'the next network address for the broadcast is called out');
ok(/wastes/.test(at(0,'192.168.0.0/24')),'a prefix that wastes addresses is called out');
ok(/fewer than/.test(at(5,'192.168.0.128/27')),'a prefix that is too small is called out');
ok(/R1’s address/.test(at(23,'192.168.0.1')),'giving the switch the router’s address is called out');
ok(/link-local/.test(at(32,'2001:db8:acad::1')),'a global address as the IPv6 gateway is called out');
ok(!!L.sicFrom('192.168.0.0',[100,50,25,25]).base&&!!L.sicFrom('10.0.0.0','120,70,30,20').err&&!L.sicFrom('10.0.0.0','120,60,30,30').err&&!!L.sicFrom('192.168.0.5',[100,50,25,25]).err&&!!L.sicFrom('192.168.0.0',[100,50,25]).err,'your-own-lab checks');
ok(L.genSicLab({base:'10.1.2.0',hosts:[20,100,10,10]}).L.order.map(s=>s.name).join()==='Sales,Staff,IT,Guest','a bigger Sales LAN goes first');

// Part 2
const T=C.TASKS.find(x=>x.id==='skills-challenge'),t=T.build({sic:'192.168.0.0',hosts:'100,50,25,25'}),n=t.net,D=n.devices,R=D.R1;
const run=(d,cs)=>cs.forEach(c=>I.run(d,c,n));
const pc=(name,ip,mask,gw,ip6,gw6)=>Object.assign(D[name],{ip,mask,gw,ip6,p6:64,gw6});
pc('Staff','192.168.0.126','255.255.255.128','192.168.0.1','2001:db8:acad::2','fe80::1');
pc('IT','192.168.0.222','255.255.255.224','192.168.0.193','2001:db8:acad:2::2','fe80::1');
ok(!I.reach(n,D.Staff,I.ip2n('64.100.0.2')),'the DNS server is out of reach before R1’s LAN is up');
ok(I.browse(n,D.Staff,'www.cisco.srv').msg==='Host Name Unresolved','so www.cisco.srv can’t be resolved');
run(R,['enable','conf t','int g0/0','ip address 192.168.0.1 255.255.255.128','ipv6 address 2001:db8:acad::1/64','ipv6 address fe80::1 link-local','no shut',
  'int g0/2','ip address 192.168.0.193 255.255.255.224','ipv6 address 2001:db8:acad:2::1/64','ipv6 address fe80::1 link-local','no shut','end']);
ok(I.reach(n,D.Staff,I.ip2n('64.100.0.2'))&&I.reach(n,D.Staff,I.ip2n('172.16.1.1')),'with R1’s LAN up, the DNS server and Central answer (through Central and the ISP)');
ok(I.browse(n,D.Staff,'http://www.cisco.srv/').ok,'www.cisco.srv opens over IPv4');
const v6=I.browse(n,D.Staff,'www.cisco6.srv');ok(v6.ok&&v6.v6,'www.cisco6.srv opens over IPv6');
D.Staff.gw6='fe80::2';ok(I.browse(n,D.Staff,'www.cisco6.srv').msg==='Request Timeout'&&I.browse(n,D.Staff,'www.cisco.srv').ok,'a wrong IPv6 gateway breaks only the IPv6 site');D.Staff.gw6='fe80::1';
D.Staff.dns=null;ok(I.browse(n,D.Staff,'www.cisco.srv').msg==='Host Name Unresolved','no DNS server, no name');D.Staff.dns='64.100.0.2';
ok(I.browse(n,D.Staff,'www.nothere.srv').msg==='Host Name Unresolved'&&I.browse(n,D.Staff,'64.100.0.3').ok,'an unknown name fails; the server’s address works');
ok(n.ping6(D.IT,'2001:db8:acad::2')==='remote'&&n.ping6(D.IT,'FE80::1')===true,'IT reaches Staff over IPv6 and its own link-local gateway');
run(R,['conf t','no ipv6 unicast-routing','end']);ok(!n.ping6(D.IT,'2001:db8:acad::2'),'without ipv6 unicast-routing, no IPv6 between LANs');run(R,['conf t','ipv6 unicast-routing','end']);
// SSH with a privilege 15 user lands in privileged EXEC; a user without it starts at >
run(R,['conf t','hostname R1','security passwords min-length 10','ip domain-name CCNA-lab.com','crypto key generate rsa','1024','username Admin1 privilege 15 secret Admin1pa55','username Guest1 secret Guest1pass','line vty 0 4','transport input ssh','login local','end']);
ok(/username Admin1 privilege 15 secret 5 /.test(I.runningConfig?I.runningConfig(R):I.configText(R,R.cfg)),'show run lists username Admin1 privilege 15 secret 5 …');
const S=D.Staff;S.out=[];run(S,['ssh -l Admin1 192.168.0.1','Admin1pa55']);ok(I.prompt(S)==='R1#','Admin1 (privilege 15) lands at R1#');
run(S,['exit']);run(S,['ssh -l Guest1 192.168.0.1','Guest1pass']);ok(I.prompt(S)==='R1>','a user without a privilege level lands at R1>');run(S,['exit']);
ok(t.goals.find(g=>/SSH to R1/.test(g.text)).check(n),'the SSH goal ticks');
const short=[];run(R,['conf t']);R.out=[];I.run(R,'username Bob privilege 15 secret short',n);ok(!R.cfg.users.Bob&&/too short/.test(R.out.map(x=>x.t).join('')),'min-length 10 also applies to username secrets');
S.out=[];I.run(S,'ipconfig',n);S.ll6='fe80::2';S.out=[];I.run(S,'ipconfig',n);ok(/FE80::2/.test(S.out.map(x=>x.t).join('')),'ipconfig shows a link-local address set by hand');

// common slips with the new commands get a teaching note
const Rx=I.newDevice('router','R9');['enable','conf t'].forEach(c=>I.run(Rx,c));const say=c=>{Rx.out=[];I.run(Rx,c);return Rx.out.map(x=>x.t).join(' ');};
ok(/unicast-routing, with a dash/.test(say('ipv6 unicast routing')),'ipv6 unicast routing (no dash) gets a note');
ok(/privilege first/.test(say('username Admin1 secret Admin1pa55 privilege 15'))&&Rx.cfg.users.Admin1.priv==null,'privilege typed after the secret is explained (it became part of the password)');
I.run(Rx,'int g0/0');ok(/Incomplete/.test(say('ipv6 address 2001:db8:acad::1'))&&/\/64/.test(say('ipv6 address 2001:db8:acad::1')),'a global IPv6 address without /64 is incomplete, with a note');
ok(/link-local at the end/.test(say('ipv6 address fe80::1')),'fe80::1 without link-local gets a note');

// the practice exam also sets up Lab-214's management address and gateway now (the .pka grades them)
const F=C.TASKS.find(x=>x.id==='final-practice').build({final:'192.168.1.0',hosts:'126,62'});
ok(F.goals.some(g=>/^Lab-214 VLAN 1: 192\.168\.1\.189 255\.255\.255\.192/.test(g.text))&&F.goals.some(g=>g.text==='Lab-214 default gateway: 192.168.1.190'),'practice exam: Lab-214 VLAN 1 and default gateway goals');

console.log(fails?'FAILED':'all passed');process.exit(fails?1:0);
