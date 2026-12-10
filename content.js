/* No Shutdown content: command drills, guided tasks and the cheat sheet. */
(function(root){
'use strict';
const I=root.IOS||(typeof require!=='undefined'?require('./ios.js'):null);
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const HOSTS=['R1','Branch-R1','HQ-Edge','Lab-R2','Core-R1'],SWS=['S1','Access-S1','Lab-SW2','Floor2-S1','S3'];
const WORDS=['class','cisco','Sw0rdFish','N3tAdmin','Pa55word','Lab-Secret','Gr33nLight','Matrix-99'];
const STRONG=['Str0ngPass!','N3tw0rk-Adm1n','L0ckItD0wn','Secur3Lab#1','Gr33nM4trix'];
const USERS=['admin','netops','christian','student','tech1'];
const DOMAINS=['ccna.lab','netlab.local','campus.edu','lab.local'];
const lanIP=(not)=>{let t;do t=R(1,254);while(not&&not.net===`192.168.${t}.0`);return {net:`192.168.${t}.0`,gw:`192.168.${t}.1`,sw:`192.168.${t}.2`,host:`192.168.${t}.${R(10,250)}`,mask:'255.255.255.0'};};

/* ---------------- drills: purpose → command ----------------
   Each drill names a job and a prompt; the answer is checked with the same parser the terminal uses, so any valid
   abbreviation counts. */
const DRILLS=[
  {g:'Modes',dev:'router',mode:'user',purpose:'Enter privileged EXEC mode from the user EXEC prompt.',hint:'The prompt changes from > to #.',ids:['enable'],answer:'enable',short:'en'},
  {g:'Modes',dev:'router',mode:'priv',purpose:'Enter global configuration mode.',hint:'Use the command that opens configuration mode from the console.',ids:['conf t'],answer:'configure terminal',short:'conf t'},
  {g:'Modes',dev:'router',mode:'if',ctx:'GigabitEthernet0/0',purpose:'Return directly from interface configuration to privileged EXEC mode.',hint:'Use the command that leaves all configuration modes in one step.',ids:['end'],answer:'end'},
  {g:'Modes',dev:'switch',mode:'line',ctx:'con',purpose:'Go back up one level, to global configuration mode.',hint:'Leave only the current line configuration mode.',ids:['exit'],answer:'exit'},
  {g:'Modes',dev:'router',mode:'priv',purpose:'Return from privileged EXEC mode to user EXEC mode.',hint:'Use the command that reverses enable.',ids:['disable'],answer:'disable'},
  {g:'Modes',dev:'router',mode:'config',purpose:'Show the one-line IP and status summary for all interfaces while staying in configuration mode.',hint:'Start with do, then use the one-line-per-interface show command.',ids:['do'],check:a=>/^sh\S* ip int\S* br/i.test(a[0]),answer:'do show ip interface brief',short:'do sh ip int br'},
  {g:'Basic setup',dev:'router',mode:'config',gen:()=>({h:pick(HOSTS)}),purpose:v=>`Name this router ${v.h}.`,hint:'hostname <name>',ids:['hostname'],check:(a,v)=>a[0]===v.h,answer:v=>`hostname ${v.h}`},
  {g:'Basic setup',dev:'switch',mode:'config',purpose:'Disable DNS lookup for unrecognized commands.',hint:'Disable the DNS lookup IOS tries after an unrecognized command.',ids:['no ip domain-lookup'],answer:'no ip domain-lookup',short:'no ip domain-lookup'},
  {g:'Basic setup',dev:'switch',mode:'config',gen:()=>({t:pick(['Authorized users only','Authorized access only!','Unauthorized access is prohibited'])}),purpose:v=>`Set the message-of-the-day banner to “${v.t}”.`,hint:'banner motd #<message>#',ids:['banner motd'],check:(a,v)=>{const t=a[0],d=t[0],e=t.indexOf(d,1);return e>0&&t.slice(1,e).trim()===v.t;},answer:v=>`banner motd #${v.t}#`},
  {g:'Basic setup',dev:'switch',mode:'config',gen:()=>{const l=lanIP();return {gw:l.gw};},purpose:v=>`Give the switch its default gateway, ${v.gw}.`,hint:'ip default-gateway <IPv4 address>',ids:['ip default-gateway'],check:(a,v)=>a[0]===v.gw,answer:v=>`ip default-gateway ${v.gw}`},
  {g:'Passwords',dev:'router',mode:'config',gen:()=>({p:pick(WORDS)}),purpose:v=>`Set the enable secret to ${v.p}.`,hint:'enable secret <password>',ids:['enable secret'],check:(a,v)=>a[0]===v.p,answer:v=>`enable secret ${v.p}`},
  {g:'Passwords',dev:'router',mode:'config',purpose:'Enable password encryption for plain-text passwords in the configuration.',hint:'Use the service setting that protects plain-text passwords in the configuration.',ids:['service password-encryption'],answer:'service password-encryption',short:'service password-encryption'},
  {g:'Passwords',dev:'router',mode:'config',purpose:'Enter configuration mode for console line 0.',hint:'Select console line 0.',ids:['line con'],answer:'line console 0',short:'line con 0'},
  {g:'Passwords',dev:'router',mode:'config',purpose:'Enter configuration mode for VTY lines 0 through 4 on this router.',hint:'Select the VTY range from 0 through 4, inclusive.',ids:['line vty'],check:a=>a[0]==='0'&&a[1]==='4',answer:'line vty 0 4'},
  {g:'Passwords',dev:'switch',mode:'config',purpose:'Enter configuration mode for VTY lines 0 through 15 on this switch.',hint:'Select the VTY range from 0 through 15, inclusive.',ids:['line vty'],check:a=>a[0]==='0'&&a[1]==='15',answer:'line vty 0 15'},
  {g:'Passwords',dev:'switch',mode:'line',ctx:'con',gen:()=>({p:pick(WORDS)}),purpose:v=>`Set this line’s password to ${v.p}.`,hint:'password <line password>',ids:['line password'],check:(a,v)=>a[0]===v.p,answer:v=>`password ${v.p}`,short:v=>`pass ${v.p}`},
  {g:'Passwords',dev:'switch',mode:'line',ctx:'con',purpose:'Require the configured console line password at login.',hint:'Turn on line authentication. The password itself is already set.',ids:['login'],answer:'login'},
  {g:'Interfaces',dev:'router',mode:'config',gen:()=>({i:pick(['0/0','0/1'])}),purpose:v=>`Select GigabitEthernet ${v.i} to configure it.`,hint:'interface gigabitethernet <slot/port>',ids:['interface'],check:(a,v)=>I.ifaceName(a[0],{cfg:{ifaces:{['GigabitEthernet'+v.i]:{}}}})==='GigabitEthernet'+v.i,answer:v=>`interface g${v.i}`,short:v=>`int g${v.i}`},
  {g:'Interfaces',dev:'router',mode:'if',ctx:'GigabitEthernet0/0',gen:()=>({d:pick(['Bldg 1 Room 106','LAN to S1','Link to HQ'])}),purpose:v=>`Label this interface “${v.d}”.`,hint:'description <text>',ids:['description'],check:(a,v)=>a[0]===v.d,answer:v=>`description ${v.d}`},
  {g:'Interfaces',dev:'router',mode:'if',ctx:'GigabitEthernet0/0',gen:()=>{const p=pick([24,25,26,27,28]),t=R(0,255),m=['255.255.255.0','255.255.255.128','255.255.255.192','255.255.255.224','255.255.255.240'][p-24];return {ip:`192.168.${t}.1`,m,p};},purpose:v=>`Assign IPv4 address ${v.ip}/${v.p} to this interface. Enter the subnet mask in dotted decimal.`,hint:'ip address <IPv4 address> <dotted-decimal subnet mask>',ids:['ip address'],check:(a,v)=>a[0]===v.ip&&a[1]===v.m,answer:v=>`ip address ${v.ip} ${v.m}`,short:v=>`ip add ${v.ip} ${v.m}`,note:'IOS needs the mask in dotted decimal.'},
  {g:'Interfaces',dev:'router',mode:'if',ctx:'GigabitEthernet0/0',purpose:'Turn this interface on (router interfaces start shut down).',hint:'Use the no form of the command that shuts down the interface.',ids:['no shutdown'],answer:'no shutdown',short:'no shut'},
  {g:'Interfaces',dev:'switch',mode:'config',purpose:'Enter configuration mode for the VLAN 1 management interface.',hint:'Select the interface for VLAN 1.',ids:['interface'],check:a=>/vlan ?1$/i.test(a[0]),answer:'interface vlan 1',short:'int vlan 1'},
  {g:'Interfaces',dev:'router',mode:'if',ctx:'GigabitEthernet0/0',gen:()=>({n:R(1,9)}),purpose:v=>`Give this interface the IPv6 address 2001:db8:acad:${v.n}::1/64.`,hint:'ipv6 address <IPv6 address>/<prefix length>',ids:['ipv6 address'],check:(a,v)=>a[0].toLowerCase()===`2001:db8:acad:${v.n}::1/64`,answer:v=>`ipv6 address 2001:db8:acad:${v.n}::1/64`},
  {g:'Interfaces',dev:'router',mode:'config',purpose:'Let this router forward IPv6 packets between its LANs (IOS routers don’t until you turn it on).',hint:'Turn on IPv6 unicast routing for the whole router.',ids:['ipv6 unicast-routing'],answer:'ipv6 unicast-routing',short:'ipv6 unicast-r',note:'Without it, hosts can reach the router’s own IPv6 addresses but nothing past it.'},
  {g:'Interfaces',dev:'router',mode:'if',ctx:'GigabitEthernet0/0',purpose:'Set this interface’s IPv6 link-local address to fe80::1.',hint:'Use the IPv6 address command with the keyword that marks the address as link-local.',ids:['ipv6 link-local'],check:a=>a[0].toLowerCase()==='fe80::1',answer:'ipv6 address fe80::1 link-local'},
  {g:'SSH',dev:'switch',mode:'config',gen:()=>({d:pick(DOMAINS)}),purpose:v=>`Set the domain name to ${v.d} (SSH keys need it).`,hint:'ip domain-name <domain>',ids:['ip domain-name'],check:(a,v)=>a[0]===v.d,answer:v=>`ip domain-name ${v.d}`},
  {g:'SSH',dev:'switch',mode:'config',purpose:'Start generating the RSA key pair for SSH.',hint:'Look under crypto key for the operation that creates a key pair.',ids:['crypto key','crypto key mod'],answer:'crypto key generate rsa',note:'Then answer 1024 when it asks for the modulus size.'},
  {g:'SSH',dev:'switch',mode:'config',purpose:'Use SSH version 2 only.',hint:'Use the IP SSH setting that selects a version.',ids:['ip ssh version'],check:a=>a[0]==='2',answer:'ip ssh version 2'},
  {g:'SSH',dev:'switch',mode:'config',gen:()=>({u:pick(USERS),p:pick(STRONG)}),purpose:v=>`Create the local account ${v.u} with the encrypted password ${v.p}.`,hint:'username <name> secret <password>',ids:['username secret'],check:(a,v)=>a[0]===v.u&&a[1]===v.p,answer:v=>`username ${v.u} secret ${v.p}`},
  {g:'SSH',dev:'switch',mode:'line',ctx:'vty',purpose:'Allow only SSH (no telnet) on these lines.',hint:'Set the permitted incoming transport on the VTY lines.',ids:['transport ssh'],answer:'transport input ssh'},
  {g:'SSH',dev:'switch',mode:'line',ctx:'vty',purpose:'Require a local username and password on these VTY lines.',hint:'Use line login with the keyword for local user accounts.',ids:['login local'],answer:'login local'},
  {g:'SSH',dev:'router',mode:'config',gen:()=>({u:pick(['Admin1','netops','tech1']),p:pick(STRONG)}),purpose:v=>`Create the local account ${v.u} with privilege level 15 (straight to # at login) and the encrypted password ${v.p}.`,hint:'username <name> privilege <level> secret <password>',ids:['username priv secret'],check:(a,v)=>a[0]===v.u&&a[1]==='15'&&a[2]===v.p,answer:v=>`username ${v.u} privilege 15 secret ${v.p}`},
  {g:'SSH',dev:'pc',mode:'pc',gen:()=>({u:pick(USERS),ip:lanIP().sw}),purpose:v=>`From the PC, open an SSH session to ${v.ip} as ${v.u}.`,hint:'ssh -l <username> <IPv4 address>',ids:['ssh'],check:(a,v)=>a[0]===v.u&&a[1]===v.ip,answer:v=>`ssh -l ${v.u} ${v.ip}`},
  {g:'Security',dev:'router',mode:'config',purpose:'Set an 8-character minimum for new passwords.',hint:'Look under security passwords for the length setting.',ids:['min-length'],check:a=>a[0]==='8',answer:'security passwords min-length 8'},
  {g:'Security',dev:'router',mode:'config',purpose:'Block logins for 120 seconds after 3 failed attempts within 60 seconds.',hint:'The login command takes the block duration, the attempt limit, then the time window.',ids:['block-for'],check:a=>a.join(' ')==='120 3 60',answer:'login block-for 120 attempts 3 within 60'},
  {g:'Security',dev:'router',mode:'line',ctx:'vty',purpose:'Log idle sessions out after 5 minutes and 0 seconds.',hint:'The line timeout takes minutes first, then seconds.',ids:['exec-timeout'],check:a=>a[0]==='5'&&(a[1]||'0')==='0',answer:'exec-timeout 5 0'},
  {g:'Save & reset',dev:'router',mode:'priv',purpose:'Save the running configuration to NVRAM so it survives a reload.',hint:'Copy the active configuration to the configuration that loads at boot.',ids:['copy run start'],answer:'copy running-config startup-config',short:'copy run start'},
  {g:'Save & reset',dev:'router',mode:'priv',purpose:'Erase the saved (startup) configuration.',hint:'Use erase with the configuration that loads at boot.',ids:['erase start'],answer:'erase startup-config'},
  {g:'Save & reset',dev:'switch',mode:'priv',purpose:'Delete the switch’s VLAN database file, vlan.dat.',hint:'Use the file removal command on vlan.dat in flash.',ids:['delete'],check:a=>/^(flash:\/?)?vlan\.dat$/i.test(a[0]),answer:'delete vlan.dat',note:'Switches only.'},
  {g:'Save & reset',dev:'router',mode:'priv',purpose:'Restart the device.',hint:'Use the IOS term for restarting the device.',ids:['reload'],answer:'reload'},
  {g:'Save & reset',dev:'router',mode:'priv',gen:()=>({f:pick(['backup.cfg','R1-config','lab-backup.txt'])}),purpose:v=>`Back up the running configuration to a file in flash called ${v.f}.`,hint:'copy running-config flash:<filename>',ids:['copy run flash'],check:(a,v)=>a[0].replace(/^flash:\/?/i,'')===v.f,answer:v=>`copy running-config flash:${v.f}`},
  {g:'Save & reset',dev:'router',mode:'priv',gen:()=>({f:pick(['backup.cfg','R1-config','lab-backup.txt'])}),purpose:v=>`Load the backup flash:${v.f} into the running configuration.`,hint:'copy flash:<filename> running-config',ids:['copy flash run'],check:(a,v)=>a[0].replace(/^flash:\/?/i,'')===v.f,answer:v=>`copy flash:${v.f} running-config`},
  {g:'Save & reset',dev:'router',mode:'priv',purpose:'Display the software version and configuration register.',hint:'The register appears near the end of the software version output.',ids:['show version'],answer:'show version',short:'sh ver'},
  {g:'Save & reset',dev:'router',mode:'config',purpose:'Set the configuration register to 0x2102 so the router loads its saved configuration at boot.',hint:'Use the configuration-register setting with the normal boot value, 0x2102.',ids:['config-register'],check:a=>/^0x0*2102$/i.test(a[0]),answer:'config-register 0x2102'},
  {g:'Verify',dev:'router',mode:'priv',purpose:'Show all interface IP addresses and up/down status in one brief table.',hint:'Use the brief view that shows one row per interface.',ids:['show ip int brief'],answer:'show ip interface brief',short:'sh ip int br'},
  {g:'Verify',dev:'router',mode:'priv',purpose:'Show the configuration the router is running right now.',hint:'Use show with the configuration currently in RAM.',ids:['show run'],answer:'show running-config',short:'sh run'},
  {g:'Verify',dev:'pc',mode:'pc',purpose:'From the PC, show its IPv4 and IPv6 settings.',hint:'The Windows command that shows the IP configuration.',ids:['ipconfig'],answer:'ipconfig'},
  {g:'Verify',dev:'pc',mode:'pc',gen:()=>({ll:pick(['fe80::1','fe80::a','fe80::b'])}),purpose:v=>`From the PC, ping its IPv6 default gateway, the router’s link-local address ${v.ll}.`,hint:'ping <IPv6 address>',ids:['ping6'],check:(a,v)=>a[a.length-1].toLowerCase()===v.ll,answer:v=>`ping ${v.ll}`},
  {g:'Verify',dev:'router',mode:'priv',gen:()=>({ip:lanIP().host}),purpose:v=>`Send a ping to ${v.ip} to check reachability.`,hint:'ping <IPv4 address>',ids:['ping'],check:(a,v)=>a[0]===v.ip,answer:v=>`ping ${v.ip}`},
];
const IDNAME={'enable':'enter privileged EXEC mode','conf t':'enter global configuration mode','end':'go back to privileged EXEC','exit':'go up one level','disable':'go back to user EXEC','do':'run an EXEC command from config mode','hostname':'set the hostname','no ip domain-lookup':'turn off DNS lookup','ip domain-lookup':'turn DNS lookup on','banner motd':'set the MOTD banner','ip default-gateway':'set the default gateway','enable secret':'set the enable secret','enable password':'set the (weak, unencrypted) enable password','service password-encryption':'encrypt plain-text passwords','line con':'configure the console line','line vty':'configure the VTY lines','line password':'set the line password','login':'require the line password','login local':'log in with local accounts','interface':'select an interface','description':'label the interface','ip address':'set the interface IP address','no shutdown':'turn the interface on','shutdown':'turn the interface OFF','ipv6 address':'set an IPv6 address','ipv6 link-local':'set the IPv6 link-local address','ip domain-name':'set the domain name','crypto key':'generate RSA keys','crypto key mod':'generate RSA keys','ip ssh version':'set the SSH version','username secret':'create a local account','username password':'create a local account with a weak password','transport ssh':'allow only SSH','transport all':'allow SSH and telnet','transport telnet':'allow only telnet','min-length':'set the minimum password length','block-for':'block repeated failed logins','exec-timeout':'set the idle timeout','copy run start':'save the configuration','erase start':'erase the saved configuration','delete':'delete a file from flash','reload':'restart the device','copy run flash':'back up the config to flash','copy flash run':'load a config file from flash','copy start run':'load the saved config into the running config','show version':'show the version and configuration register','config-register':'set the configuration register','show ip int brief':'show the interface summary','show run':'show the running configuration','show start':'show the saved configuration','show flash':'list the files in flash','ping':'test a connection','ssh':'open an SSH session','ipconfig':'show the PC’s IP settings'};

/* ---------------- tasks: real configurations in a simulated network ---------------- */
const up=(d,n)=>{const x=d.cfg.ifaces[n];return x&&!x.shutdown;};
const has=(d,n,ip,m)=>{const x=d.cfg.ifaces[n];return x&&x.ip===ip&&x.mask===m;};
const saved=d=>d.startup&&JSON.stringify(d.startup)===JSON.stringify(d.cfg);
const pinged=(d,ip)=>(d.pings||[]).some(p=>p.ip===ip&&p.ok);
const lineOK=(L,pw)=>L.password===pw&&L.login==='line';
function preset(d,cmds,net){d.mode='user';cmds.forEach(c=>I.run(d,c,net));d.mode='user';d.ctx=null;d.log=[];d.history=[];d.seen={};d.visited={};d.pings=[];d.out=[];d.dirty=false;}
const preCfg=(d,cmds,net)=>preset(d,['enable','configure terminal',...cmds,'end'],net);
function pcSet(pc,ip,mask,gw){pc.ip=ip;pc.mask=mask;pc.gw=gw;}
const G1=(text,dev,where,cmds,check)=>({text,dev,where,cmds,check});

const TASKS=[
 {id:'modes',title:'Find your way around the modes',level:'Start here',skills:'enable · configure terminal · interface · end · exit · disable',
  build(){const r=I.newDevice('router','R1');const net={devices:{R1:r}};
   return {net,tabs:['R1'],intro:'Follow the goals in order to move between IOS modes. The prompt changes when you enter a new mode.',
    goals:[G1('Enter privileged EXEC mode (R1#)','R1','user',['enable'],n=>!!n.devices.R1.visited&&!!n.devices.R1.visited.priv),
      G1('Enter global configuration mode (R1(config)#)','R1','priv',['configure terminal'],n=>!!(n.devices.R1.visited||{}).config),
      G1('Enter interface configuration for GigabitEthernet0/0 (R1(config-if)#)','R1','config',['interface g0/0'],n=>!!(n.devices.R1.visited||{}).if),
      G1('Use exit from interface configuration to return to R1(config)#','R1','if',['exit'],n=>(n.devices.R1.log||[]).some(l=>(l.mode==='if'||l.mode==='line')&&/^\s*exi?t?\s*$/i.test(l.input)&&l.input.trim().length>=2)),
      G1('Jump straight back to R1# with end','R1','config',['end'],n=>!!n.devices.R1.seen.endCmd),
      G1('Drop back to user EXEC (R1>) with disable','R1','priv',['disable'],n=>!!n.devices.R1.seen.disable&&n.devices.R1.mode==='user')]};}},
 {id:'basic-router',title:'Basic router setup',level:'Basics',skills:'hostname · passwords · banner · save',
  build(){const h=pick(HOSTS),en=pick(WORDS),con=pick(WORDS.filter(w=>w!==en)),vty=pick(WORDS.filter(w=>w!==en&&w!==con)),ban=pick(['Authorized users only','Authorized access only!']);
   const r=I.newDevice('router','Router');const net={devices:{Router:r}};const d=()=>net.devices.Router;
   return {net,tabs:['Router'],intro:`Set up the router’s identity and passwords, then save the configuration.`,
    given:[['Hostname',h],['Enable secret',en],['Console password',con],['VTY password',vty],['Banner',ban]],
    goals:[G1(`Set the router hostname to ${h}`,'Router','config',[`hostname ${h}`],()=>d().cfg.hostname===h),
      G1('Disable DNS lookup for unrecognized commands','Router','config',['no ip domain-lookup'],()=>!d().cfg.domainLookup),
      G1(`Set the enable secret to ${en}`,'Router','config',[`enable secret ${en}`],()=>d().cfg.enableSecret===en),
      G1(`Set console line 0’s password to ${con} and require it at login`,'Router','line:con',['line console 0',`password ${con}`,'login'],()=>lineOK(d().cfg.lines.con,con)),
      G1(`Set the VTY 0–4 password to ${vty} and require it at login`,'Router','line:vty',['line vty 0 4',`password ${vty}`,'login'],()=>lineOK(d().cfg.lines.vty,vty)),
      G1('Encrypt the plain-text passwords','Router','config',['service password-encryption'],()=>d().cfg.spe),
      G1(`Set the message-of-the-day banner to “${ban}”`,'Router','config',[`banner motd #${ban}#`],()=>d().cfg.banner===ban),
      G1('Save the running configuration as the startup configuration','Router','priv',['copy running-config startup-config'],()=>saved(d()))]};}},
 {id:'switch-mgmt',title:'Switch management',level:'Basics',skills:'interface vlan 1 · ip default-gateway · vty 0 15',
  build(){const a=lanIP(),b=lanIP(a);const sw=pick(SWS.filter(x=>x!=='S3')),en=pick(WORDS),vty=pick(WORDS.filter(w=>w!==en));
   const r=I.newDevice('router','R1'),s=I.newDevice('switch','Switch'),pc1=I.newDevice('pc','PC1'),pc2=I.newDevice('pc','PC2');
   const net={devices:{R1:r,[sw]:s,PC1:pc1,PC2:pc2}};
   preCfg(r,['hostname R1','int g0/0',`ip address ${a.gw} ${a.mask}`,'no shutdown','int g0/1',`ip address ${b.gw} ${b.mask}`,'no shutdown'],net);
   pcSet(pc1,a.host,a.mask,a.gw);pcSet(pc2,b.host,b.mask,b.gw);
   const d=()=>net.devices[sw];
   return {net,tabs:[sw,'PC2'],intro:`This switch sits on the ${a.net}/24 LAN behind R1 (${a.gw}). PC2 is on R1’s other LAN, ${b.net}/24. Give the switch a management address so you can reach it remotely.`,
    given:[['Hostname',sw],['Enable secret',en],['VTY password',vty],['VLAN 1 address',`${a.sw} ${a.mask}`],['Default gateway',a.gw]],
    goals:[G1(`Set the switch hostname to ${sw}`,sw,'config',[`hostname ${sw}`],()=>d().cfg.hostname===sw),
      G1(`Enable secret ${en}`,sw,'config',[`enable secret ${en}`],()=>d().cfg.enableSecret===en),
      G1(`Set the VTY 0–15 password to ${vty} and require it at login`,sw,'line:vty',['line vty 0 15',`password ${vty}`,'login'],()=>lineOK(d().cfg.lines.vty,vty)),
      G1(`Assign IPv4 address ${a.sw} and mask ${a.mask} to VLAN 1`,sw,'if:Vlan1',['interface vlan 1',`ip address ${a.sw} ${a.mask}`],()=>has(d(),'Vlan1',a.sw,a.mask)),
      G1('Enable the VLAN 1 interface',sw,'if:Vlan1',['interface vlan 1','no shutdown'],()=>up(d(),'Vlan1')),
      G1(`Set the default gateway to R1, ${a.gw}`,sw,'config',[`ip default-gateway ${a.gw}`],()=>d().cfg.defaultGw===a.gw),
      G1(`From PC2’s Command Prompt, ping ${sw} at ${a.sw}`,'PC2','pc',[`ping ${a.sw}`],()=>pinged(net.devices.PC2,a.sw)),
      G1('Save the running configuration as the startup configuration',sw,'priv',['copy running-config startup-config'],()=>saved(d()))]};}},
 {id:'router-ifaces',title:'Router interfaces',level:'Basics',skills:'interface · description · ip address · no shutdown · show ip int brief',
  build(){const a=lanIP(),b=lanIP(a),w=R(0,63)*4,wan=`10.${R(0,255)}.${R(0,255)}.`;
   const r1=I.newDevice('router','R1'),r2=I.newDevice('router','R2'),pc1=I.newDevice('pc','PC1'),pc2=I.newDevice('pc','PC2');
   const net={devices:{R1:r1,R2:r2,PC1:pc1,PC2:pc2},links:[['R1','Serial0/0/0','R2','Serial0/0/0']]};
   preCfg(r2,['hostname R2','int s0/0/0',`ip address ${wan}${w+2} 255.255.255.252`,'no shutdown'],net);
   preCfg(r1,['hostname R1'],net);pcSet(pc1,a.host,a.mask,a.gw);pcSet(pc2,b.host,b.mask,b.gw);
   const d=()=>net.devices.R1;
   return {net,tabs:['R1','PC1'],intro:'R1’s interfaces are all shut down with no addresses. Address them from the table, turn them on, and check your work.',
    table:[['R1','G0/0',a.gw,a.mask,'LAN A'],['R1','G0/1',b.gw,b.mask,'LAN B'],['R1','S0/0/0',`${wan}${w+1}`,'255.255.255.252','Link to R2'],['R2','S0/0/0',`${wan}${w+2}`,'255.255.255.252','(done)'],['PC1','NIC',a.host,a.mask,`gateway ${a.gw}`],['PC2','NIC',b.host,b.mask,`gateway ${b.gw}`]],
    goals:[G1(`Enable G0/0. Set description “LAN A”, IPv4 address ${a.gw}, and mask ${a.mask}`,'R1','if:GigabitEthernet0/0',['interface g0/0','description LAN A',`ip address ${a.gw} ${a.mask}`,'no shutdown'],()=>has(d(),'GigabitEthernet0/0',a.gw,a.mask)&&up(d(),'GigabitEthernet0/0')&&/lan a/i.test(d().cfg.ifaces['GigabitEthernet0/0'].desc||'')),
      G1(`Enable G0/1. Set description “LAN B”, IPv4 address ${b.gw}, and mask ${b.mask}`,'R1','if:GigabitEthernet0/1',['interface g0/1','description LAN B',`ip address ${b.gw} ${b.mask}`,'no shutdown'],()=>has(d(),'GigabitEthernet0/1',b.gw,b.mask)&&up(d(),'GigabitEthernet0/1')&&/lan b/i.test(d().cfg.ifaces['GigabitEthernet0/1'].desc||'')),
      G1(`Enable S0/0/0 with IPv4 address ${wan}${w+1} and mask 255.255.255.252`,'R1','if:Serial0/0/0',['interface s0/0/0',`ip address ${wan}${w+1} 255.255.255.252`,'no shutdown'],()=>has(d(),'Serial0/0/0',`${wan}${w+1}`,'255.255.255.252')&&up(d(),'Serial0/0/0')),
      G1('Check the interfaces with show ip interface brief','R1','priv',['show ip interface brief'],()=>(d().log||[]).some(l=>/^\s*(do\s+)?sh\S*\s+ip\s+int\S*\s+br/i.test(l.input))),
      G1(`Ping R2 across the serial link (${wan}${w+2})`,'R1','priv',[`ping ${wan}${w+2}`],()=>pinged(d(),`${wan}${w+2}`)),
      G1(`From PC1, ping PC2 (${b.host}) on the other LAN`,'PC1','pc',[`ping ${b.host}`],()=>pinged(net.devices.PC1,b.host))]};}},
 {id:'ssh',title:'Set up SSH',level:'Remote access',skills:'ip domain-name · crypto key · username · transport input ssh · login local',
  build(){const a=lanIP(),sw=pick(SWS),dom=pick(DOMAINS),u=pick(USERS),p=pick(STRONG),en=pick(WORDS);
   const s=I.newDevice('switch','Switch'),pc=I.newDevice('pc','PC1');const net={devices:{[sw]:s,PC1:pc}};
   preCfg(s,['int vlan 1',`ip address ${a.sw} ${a.mask}`,'no shutdown',`enable secret ${en}`],net);s.startup=null;pcSet(pc,a.host,a.mask,a.gw);
   const d=()=>net.devices[sw];
   return {net,tabs:[sw,'PC1'],intro:`Telnet sends passwords in clear text. Set up SSH on this switch (VLAN 1 is already ${a.sw}), then log in to it from PC1.`,
    given:[['Hostname',sw],['Domain name',dom],['RSA modulus','1024 bits'],['Username',u],['Password',p],['Enable secret (already set)',en]],
    goals:[G1(`Set the switch hostname to ${sw} before generating keys`,sw,'config',[`hostname ${sw}`],()=>d().cfg.hostname===sw),
      G1(`Set the domain name to ${dom}`,sw,'config',[`ip domain-name ${dom}`],()=>d().cfg.domain===dom),
      G1('Generate 1024-bit RSA keys',sw,'config',['crypto key generate rsa','1024'],()=>d().cfg.rsaBits>=1024),
      G1('Use SSH version 2',sw,'config',['ip ssh version 2'],()=>d().cfg.sshVer===2),
      G1(`Create the account ${u} with the secret ${p}`,sw,'config',[`username ${u} secret ${p}`],()=>!!d().cfg.users[u]&&d().cfg.users[u].pw===p&&d().cfg.users[u].secret),
      G1('VTY lines 0–15: SSH only, logging in with local accounts',sw,'line:vty',['line vty 0 15','transport input ssh','login local'],()=>d().cfg.lines.vty.transport==='ssh'&&d().cfg.lines.vty.login==='local'),
      G1(`From PC1, connect to ${a.sw} over SSH as ${u}. Use password ${p}`,'PC1','pc',[`ssh -l ${u} ${a.sw}`,p],()=>(net.devices.PC1.sshOK||[]).some(x=>x.ip===a.sw&&x.user===u)),
      G1('Back on the switch console, save the configuration',sw,'priv',['copy running-config startup-config'],()=>saved(d()))]};}},
 {id:'harden',title:'Harden logins',level:'Security',skills:'security passwords min-length · login block-for · exec-timeout · service password-encryption',
  build(){const h=pick(HOSTS),en=pick(STRONG);const r=I.newDevice('router','R1');const net={devices:{[h]:r}};
   preCfg(r,[`hostname ${h}`,'enable secret class','line con 0','password cisco','login','line vty 0 4','password cisco','login'],net);
   const d=()=>net.devices[h];
   return {net,tabs:[h],intro:'Configure a minimum password length, a login lockout, and idle session timeouts. The current enable secret is <b>class</b>.',
    given:[['New enable secret (8+ characters)',en]],
    goals:[G1('Require passwords of at least 8 characters',h,'config',['security passwords min-length 8'],()=>d().cfg.minLen>=8),
      G1(`Replace the enable secret with ${en}`,h,'config',[`enable secret ${en}`],()=>d().cfg.enableSecret===en),
      G1('Block logins for 120 seconds after 3 failed login attempts within 60 seconds',h,'config',['login block-for 120 attempts 3 within 60'],()=>{const b=d().cfg.blockFor;return b&&b.time===120&&b.attempts===3&&b.within===60;}),
      G1('Console: log idle sessions out after 5 minutes',h,'line:con',['line console 0','exec-timeout 5 0'],()=>{const t=d().cfg.lines.con.execTimeout;return t&&t[0]===5&&t[1]===0;}),
      G1('VTY lines: log idle sessions out after 5 minutes',h,'line:vty',['line vty 0 4','exec-timeout 5 0'],()=>{const t=d().cfg.lines.vty.execTimeout;return t&&t[0]===5&&t[1]===0;}),
      G1('Encrypt the plain-text line passwords',h,'config',['service password-encryption'],()=>d().cfg.spe),
      G1('Save the running configuration as the startup configuration',h,'priv',['copy running-config startup-config'],()=>saved(d()))]};}},
 {id:'reset',title:'Reset a switch to factory defaults',level:'Save & reset',skills:'erase startup-config · delete vlan.dat · reload',
  build(){const sw=pick(SWS);const s=I.newDevice('switch','Switch');const net={devices:{[sw]:s}};
   preCfg(s,[`hostname ${sw}`,'enable secret class','banner motd #Lab switch#','int vlan 1','ip address 192.168.1.2 255.255.255.0','no shutdown'],net);
   s.startup=I.clone(s.cfg);s.dirty=false;s.mode='user';
   const d=()=>net.devices[sw];
   return {net,tabs:[sw],intro:'Before a new lab, wipe this switch: the saved configuration and the VLAN database both have to go, then restart it. The enable secret is <b>class</b>.',
    goals:[G1('Erase the startup configuration',sw,'priv',['erase startup-config',''],()=>d().erased),
      G1('Delete the VLAN database (vlan.dat)',sw,'priv',['delete vlan.dat','',''],()=>!d().flash['vlan.dat']),
      G1('Reload after erasing the configuration and VLAN file. If asked to save, choose no',sw,'priv',['reload','no',''],()=>d().reloads>0&&d().cfg.hostname==='Switch'&&!d().cfg.enableSecret)]};}},
 {id:'register',title:'Fix the configuration register',level:'Save & reset',skills:'show version · config-register 0x2102',
  build(){const r=I.newDevice('router','R1');const net={devices:{R1:r}};
   preCfg(r,['hostname R1','config-register 0x2142','enable secret class'],net);r.startup=I.clone(r.cfg);r.bootReg='0x2142';r.dirty=false;
   const d=()=>net.devices.R1;
   return {net,tabs:['R1'],intro:'After a password recovery, this router was left set to ignore its saved configuration at boot (register 0x2142), so it boots blank every time. Check it and set it back to 0x2102. The enable secret is <b>class</b>.',
    goals:[G1('Look at the configuration register with show version','R1','priv',['show version'],()=>!!d().seen['show version']),
      G1('Set the configuration register to 0x2102','R1','config',['config-register 0x2102'],()=>d().cfg.configReg==='0x2102'),
      G1('Run show version again. Check that 0x2102 will take effect at the next reload','R1','priv',['show version'],()=>d().cfg.configReg==='0x2102'&&(d().log||[]).some((l,i,a)=>/^\s*(do\s+)?sh\S*\s+ver/i.test(l.input)&&a.slice(0,i).some(x=>/config-reg/i.test(x.input)))),
      G1('Save the running configuration as the startup configuration','R1','priv',['copy running-config startup-config'],()=>saved(d()))]};}},
 {id:'backup',title:'Back up and restore a configuration',level:'Save & reset',skills:'copy running-config flash: · copy flash: running-config',
  build(){const h=pick(HOSTS),f=pick(['backup.cfg',`${h}-config`,'lab-backup.txt']),bad=pick(['Oops-R1','Wrong-Name','Test-R9']);const r=I.newDevice('router','R1');const net={devices:{[h]:r}};
   preCfg(r,[`hostname ${h}`,'no ip domain-lookup','banner motd #Authorized users only#'],net);
   const d=()=>net.devices[h];
   return {net,tabs:[h],intro:`Make a backup in flash before you experiment, so you can roll back.`,given:[['Backup file name',f]],
    goals:[G1(`Back up the running configuration to flash:${f}`,h,'priv',[`copy running-config flash:${f}`,''],()=>!!(d().flashCfg||{})[f]),
      G1('List the files in flash to check the backup is there',h,'priv',['show flash'],()=>!!d().seen['show flash']&&!!(d().flashCfg||{})[f]),
      G1(`Change the hostname to ${bad} so you can verify that the backup restores it`,h,'config',[`hostname ${bad}`],()=>(d().log||[]).some(l=>new RegExp('^\\s*host\\S*\\s+'+bad+'\\s*$','i').test(l.input))),
      G1(`Restore flash:${f} into the running configuration. Confirm that the hostname returns to ${h}`,h,'priv',[`copy flash:${f} running-config`,''],()=>d().restored===f&&d().cfg.hostname===h)]};}},
 {id:'scenario',title:'Subnetting Scenario, Part 2',level:'Packet Tracer lab',skills:'configure R1’s LANs · switch VLAN 1 + gateway · PC settings · verify',
  build(p){return scenario(p);}},
 {id:'connect-router',title:'Connect a Router to a LAN',level:'Packet Tracer lab',skills:'show interfaces · show ip route · interfaces with descriptions · save · verify',
  build(p){return connectRouter(p);}},
 {id:'subnet-ipv4',title:'Subnet an IPv4 Network, Part 2',level:'Packet Tracer lab',skills:'router secret, console, hostname, LANs, save · two switches · two PCs · test',
  build(p){return subnetTask(p);}},
 {id:'vlsm-scenario',title:'VLSM Design, Part 3',level:'Packet Tracer lab',skills:'R1 LANs with different masks · switch VLAN 1 + gateway · PC settings · verify',
  build(p){return vlsmScenario(p);}},
 {id:'skills-challenge',title:'Skills Integration Challenge, Part 2',level:'Packet Tracer lab',skills:'IPv4 + IPv6 + link-local · R1 hardening · SSH with privilege 15 · three switches · Web Browser · ping',
  build(p){return sicTask(p);}},
 {id:'final-practice',title:'Final Skills Exam (practice), Part 2',level:'Practice exam',skills:'IPv4 + IPv6 addressing · ipv6 unicast-routing · basic settings · SSH · save',
  build(p){return finalTask(p);}},
];

/* the Cisco "Subnetting Scenario" lab (11.7.5), Part 2: same addressing rules as Part 1 in the Labs tab (lab.js) */
function scenario(p){
  const base=I.ip2n(p&&p.lab||'192.168.100.0'),hosts=Number(p&&p.hosts||25),r1n=Number(p&&p.r1||2),r2n=Number(p&&p.r2||2);
  const need=r1n+r2n+1,n=Math.ceil(Math.log2(need)),blk=2**(8-n),mask=I.n2ip((0xFFFFFF00|(256-blk))>>>0),ip=x=>I.n2ip(x>>>0);
  const lans=[];let s=0;[['R1',r1n],['R2',r2n]].forEach(([rt,c])=>{for(let g=0;g<c;g++){s++;lans.push({rt,ifc:`GigabitEthernet0/${g}`,short:`G0/${g}`,sw:`S${s}`,pc:`PC${s}`,net:base+(s-1)*blk});}});
  const wanNet=base+(s)*blk;
  const devs={R1:I.newDevice('router','R1',{gig:['0/0','0/1','0/2']}),R2:I.newDevice('router','R2',{gig:['0/0','0/1','0/2']})};
  lans.forEach(l=>{devs[l.sw]=I.newDevice('switch',l.sw);devs[l.pc]=I.newDevice('pc',l.pc);});
  const net={devices:devs,links:[['R1','Serial0/0/0','R2','Serial0/0/0']]};
  const sw3=lans.filter(l=>l.rt==='R2')[0],pc4=lans.filter(l=>l.rt==='R2').slice(-1)[0];
  // everything except R1's LAN ports, the chosen switch and the chosen PC is already configured (like the .pka)
  preCfg(devs.R1,['hostname R1','int s0/0/0',`ip address ${ip(wanNet+1)} ${mask}`,'no shutdown'],net);
  preCfg(devs.R2,['hostname R2',...lans.filter(l=>l.rt==='R2').flatMap(l=>[`int ${l.short.toLowerCase()}`,`ip address ${ip(l.net+1)} ${mask}`,'no shutdown']),'int s0/0/0',`ip address ${ip(wanNet+blk-2)} ${mask}`,'no shutdown'],net);
  lans.forEach(l=>{if(l!==sw3)preCfg(devs[l.sw],[`hostname ${l.sw}`,'int vlan 1',`ip address ${ip(l.net+2)} ${mask}`,'no shutdown',`ip default-gateway ${ip(l.net+1)}`],net);else preCfg(devs[l.sw],[`hostname ${l.sw}`],net);
    if(l!==pc4)pcSet(devs[l.pc],ip(l.net+blk-2),mask,ip(l.net+1));});
  const r1l=lans.filter(l=>l.rt==='R1'),d=x=>net.devices[x];
  const table=[];
  ['R1','R2'].forEach(rt=>{lans.filter(l=>l.rt===rt).forEach(l=>table.push([rt,l.short,ip(l.net+1),mask,'N/A']));table.push([rt,'S0/0/0',ip(rt==='R1'?wanNet+1:wanNet+blk-2),mask,'N/A']);});
  lans.forEach(l=>table.push([l.sw,'VLAN 1',ip(l.net+2),mask,ip(l.net+1)]));lans.forEach(l=>table.push([l.pc,'NIC',ip(l.net+blk-2),mask,ip(l.net+1)]));
  const goals=[];
  r1l.forEach(l=>goals.push(G1(`R1 ${l.short}: ${ip(l.net+1)} ${mask}, turned on`,'R1',`if:${l.ifc}`,[`interface ${l.short.toLowerCase()}`,`ip address ${ip(l.net+1)} ${mask}`,'no shutdown'],()=>has(d('R1'),l.ifc,ip(l.net+1),mask)&&up(d('R1'),l.ifc))));
  goals.push(G1(`${sw3.sw} VLAN 1: ${ip(sw3.net+2)} ${mask}, turned on`,sw3.sw,'if:Vlan1',['interface vlan 1',`ip address ${ip(sw3.net+2)} ${mask}`,'no shutdown'],()=>has(d(sw3.sw),'Vlan1',ip(sw3.net+2),mask)&&up(d(sw3.sw),'Vlan1')));
  goals.push(G1(`${sw3.sw} default gateway: ${ip(sw3.net+1)}`,sw3.sw,'config',[`ip default-gateway ${ip(sw3.net+1)}`],()=>d(sw3.sw).cfg.defaultGw===ip(sw3.net+1)));
  goals.push(G1(`${pc4.pc}: ${ip(pc4.net+blk-2)}, mask ${mask}, gateway ${ip(pc4.net+1)}`,pc4.pc,'pcip',[],()=>{const x=d(pc4.pc);return x.ip===ip(pc4.net+blk-2)&&x.mask===mask&&x.gw===ip(pc4.net+1);}));
  goals.push(G1(`Verify: from ${pc4.pc}, ping R1 ${r1l[0].short} (${ip(r1l[0].net+1)})`,pc4.pc,'pc',[`ping ${ip(r1l[0].net+1)}`],()=>pinged(d(pc4.pc),ip(r1l[0].net+1))));
  goals.push(G1(`Verify: from ${sw3.sw}, ping ${r1l[0].pc} (${ip(r1l[0].net+blk-2)})`,sw3.sw,'priv',[`ping ${ip(r1l[0].net+blk-2)}`],()=>pinged(d(sw3.sw),ip(r1l[0].net+blk-2))));
  goals.push(G1(`Verify: from R1, ping ${pc4.pc} (${ip(pc4.net+blk-2)})`,'R1','priv',[`ping ${ip(pc4.net+blk-2)}`],()=>pinged(d('R1'),ip(pc4.net+blk-2))));
  return {net,tabs:['R1',sw3.sw,pc4.pc],intro:`Part 2 of the Cisco “Subnetting Scenario” lab on ${ip(base)}/24 (${hosts} addresses per LAN). Most of the network is already configured, and dynamic routing between R1 and R2 is running. Finish the addressing from the Addressing Table and check you can reach everything. <span class="dim">Part 1 (the subnetting and the Addressing Table) is in the Labs tab.</span>`,
    table:table.map(t=>[t[0],t[1],t[2],t[3],t[4]]),tableHead:['Device','Interface','IP address','Subnet mask','Default gateway'],goals,
    params:{lab:ip(base),hosts,r1:r1n,r2:r2n}};
}

const CHEAT=[
 ['Modes and moving around',[
  ['Router> enable','en','Privileged EXEC mode (#)'],['Router# configure terminal','conf t','Global configuration mode'],['Router(config)# interface g0/0','int g0/0','Interface configuration'],
  ['Router(config)# line console 0','line con 0','Console line configuration'],['… exit','','Up one level'],['… end','Ctrl+Z','Straight back to Router#'],['Router# disable','','Back to Router>'],
  ['Router(config)# do show ip interface brief','do sh ip int br','Run an EXEC command from any config mode'],['any prompt: ?','','List what you can type next'],['partial word + Tab','','Complete the word']]],
 ['Basic setup',[
  ['Router(config)# hostname R1','','Name the device'],['Router(config)# no ip domain-lookup','','Typos aren’t treated as hostnames'],['Router(config)# banner motd #Authorized users only#','','Message of the day (any matching delimiter)'],
  ['Switch(config)# ip default-gateway 192.168.1.1','','A switch’s gateway (switches only)'],['Switch(config)# ipv6 default-gateway 2001:db8::1','','IPv6 gateway on a switch']]],
 ['Passwords',[
  ['Router(config)# enable secret class','','Encrypted privileged-mode password'],['Router(config)# service password-encryption','','Encrypt plain-text passwords (type 7)'],
  ['Router(config)# line console 0 → password cisco → login','line con 0 · pass · login','Console password'],['Router(config)# line vty 0 4 → password cisco → login','','Telnet/SSH password: routers vty 0 4, switches vty 0 15']]],
 ['Interfaces',[
  ['Router(config-if)# description Bldg 1 Room 106','desc','Label the interface'],['Router(config-if)# ip address 192.168.1.1 255.255.255.0','ip add','Mask in dotted decimal, not /24'],
  ['Router(config-if)# no shutdown','no shut','Router interfaces are OFF by default; switch ports are ON'],['Router(config)# ipv6 unicast-routing','','Let the router forward IPv6 between its LANs (off by default)'],['Router(config-if)# ipv6 address 2001:db8:acad:1::1/64','','Global IPv6 address: prefix length with a slash'],['Router(config-if)# ipv6 address fe80::1 link-local','','Link-local address'],
  ['Switch(config)# interface vlan 1 → ip address … → no shutdown','int vlan 1','A switch’s management address']]],
 ['SSH',[
  ['Switch(config)# hostname S1','','Keys need a hostname other than Switch/Router'],['Switch(config)# ip domain-name lab.local','','…and a domain name'],['Switch(config)# crypto key generate rsa','','Answer 1024 for the modulus'],
  ['Switch(config)# ip ssh version 2','',''],['Switch(config)# username admin secret Str0ngPass','','Local account'],['Router(config)# username Admin1 privilege 15 secret Admin1pa55','','Local account that logs in straight at #'],['Switch(config)# line vty 0 15 → transport input ssh → login local','','SSH only, local accounts'],['PC> ssh -l admin 192.168.1.2','','Log in from a PC']]],
 ['Security',[
  ['Router(config)# security passwords min-length 8','','Passwords set from now on need 8+ characters'],['Router(config)# login block-for 120 attempts 3 within 60','','Quiet period after failed logins'],['Router(config-line)# exec-timeout 5 0','','Log out idle sessions (minutes seconds)'],['Router(config-line)# transport input ssh','','Require SSH']]],
 ['Save, reset and files',[
  ['Router# copy running-config startup-config','copy run start','Save to NVRAM'],['Router# show version','sh ver','Configuration register should be 0x2102'],['Router(config)# config-register 0x2102','','Load startup-config at boot'],
  ['Switch# erase startup-config','','Erase the saved config'],['Switch# delete vlan.dat','','Switches only: VLAN database'],['Switch# reload','','Restart (say no to saving if you’re resetting)'],
  ['Router# copy running-config flash:backup.cfg','','Back up to flash'],['Router# copy flash:backup.cfg running-config','','Restore from flash']]],
 ['Verify',[
  ['Router# show running-config','sh run','Current configuration'],['Router# show ip interface brief','sh ip int br','Addresses and up/down status'],['Router# show running-config | include hostname','','Filter output'],['Router# ping 192.168.1.10','','Test a connection'],['Router# show ip route','sh ip ro','Routing table (C connected, L local, O OSPF)'],['Router# show ipv6 interface brief','sh ipv6 int br','IPv6 addresses and status'],['PC> ipconfig','','The PC’s IPv4 and IPv6 settings'],['PC> ping fe80::1','','IPv6 ping (a PC’s IPv6 gateway is the router’s link-local)']]],
];

/* the commands to reach where a goal starts, from the device's current mode */
function navTo(d,where){
  if(d.type==='pc'||where==='pc'||where==='pcip')return [];
  const m=d.mode,inCfg=['config','if','line'].includes(m);
  if(where==='user')return m==='user'?[]:m==='priv'?['disable']:['end','disable'];
  if(where==='priv')return m==='priv'?[]:m==='user'?['enable']:['end'];
  if(where==='config')return inCfg?(m==='config'?[]:['exit']):m==='priv'?['configure terminal']:['enable','configure terminal'];
  // interface and line goals start with the command that selects them, which works from any configuration mode
  const [k,ctx]=where.split(':');if((k==='if'&&m==='if'&&d.ctx===ctx)||(k==='line'&&m==='line'&&d.ctx===ctx))return null;
  return inCfg?[]:m==='priv'?['configure terminal']:['enable','configure terminal'];
}
function showMe(goal,d){const nav=navTo(d,goal.where);if(nav===null)return goal.cmds.slice(1);return nav.concat(goal.cmds);}

// Help in three levels for a goal: plain words, syntax with <placeholders>, and the exact commands (showMe).
// The steps are replayed on a copy of the device so every one is named from the mode it's typed in.
const HELPW={
  'enable':'Go to privileged EXEC mode (the <code>#</code> prompt).','disable':'Drop back to user EXEC mode (the <code>&gt;</code> prompt).',
  'conf t':'Enter global configuration mode.','exit':'Go back up one level.','end':'Go all the way back to privileged EXEC.',
  'interface':a=>`Select the interface <code>${a}</code>.`,'line con':'Select the console line.','line vty':'Select the VTY lines (remote logins).',
  'hostname':'Name the device.','no ip domain-lookup':'Stop the router from trying to look up mistyped commands as hostnames.',
  'enable secret':'Set the encrypted password for privileged EXEC.','enable password':'Set the (unencrypted) privileged EXEC password.',
  'line password':'Set this line’s password.','login':'Make the line ask for that password.','login local':'Make the line ask for a username and password from the local user list.',
  'service password-encryption':'Encrypt the plain-text passwords in the configuration.','banner motd':'Set the message of the day banner, between two delimiter characters.',
  'ip address':'Give the interface its IPv4 address and subnet mask.','no shutdown':'Turn the interface on.','shutdown':'Turn the interface off.','description':'Describe what the interface connects to.',
  'ip default-gateway':'Set the switch’s default gateway (the router’s address on its LAN).','copy run start':'Save the running configuration to NVRAM.',
  'copy run flash':'Copy the running configuration to a file in flash.','copy flash run':'Load a configuration file from flash into the running configuration.',
  'ping':'Test reachability with <code>ping</code>.','ping6':'Test reachability with <code>ping</code>.','ip domain-name':'Set the domain name (needed for the RSA keys).',
  'crypto key':'Generate RSA keys for SSH.','crypto key mod':'Generate RSA keys for SSH.','ip ssh version':'Use SSH version 2.','username secret':'Create a local user with an encrypted password.','username priv secret':'Create a local user with a privilege level (15 = straight to privileged EXEC) and an encrypted password.','username priv password':'Create a local user with a privilege level.',
  'username password':'Create a local user.','transport ssh':'Allow only SSH on these lines.','ssh':'Connect with SSH: <code>ssh -l</code>, then the username and the address.',
  'min-length':'Require a minimum password length.','block-for':'Block logins for a while after too many failed tries.','exec-timeout':'Log idle sessions out after a set time.',
  'erase start':'Erase the startup configuration from NVRAM.','delete':'Delete the VLAN database file from flash.','reload':'Restart the device.',
  'show version':'Look at <code>show version</code>.','config-register':'Set the configuration register.','show flash':'List the files in flash.',
  'ipv6 address':'Give the interface its global IPv6 address and prefix.','ipv6 link-local':'Set the interface’s link-local address by hand.','ipv6 unicast-routing':'Turn on IPv6 routing (routers don’t forward IPv6 until you do).',
  'show ip int brief':'Check the interfaces with <code>show ip interface brief</code>.','show run':'Check the running configuration.','show interfaces':'Look at <code>show interfaces</code>.','show ip route':'Look at the routing table.',
  'ipconfig':'Check the PC’s settings with <code>ipconfig</code>.'};
function helpSteps(goal,d,t){
  const exact=showMe(goal,d),net=t&&t.net?t.net:{devices:{[d.name]:d}};
  const cn=I.clone({devices:net.devices,links:net.links||[],routing:net.routing});const dc=cn.devices[Object.keys(net.devices).find(k=>net.devices[k]===d)||d.name]||I.clone(d);
  const given=(t&&t.given||[]).filter(([,v])=>v&&String(v).length>=2);
  const ph=(c,id)=>{
    if(id==='description')return 'description <text>';if(id==='banner motd')return 'banner motd #<message>#';
    let o=' '+c+' ';
    o=o.replace(/(\s)([0-9a-f]*:[0-9a-f:]+)(\/\d{1,3})?(?=\s)/gi,(m,sp,a,pl)=>sp+(/^fe80:/i.test(a)?'<link-local address>':pl?'<IPv6 address>/<prefix>':'<IPv6 address>'));
    o=o.replace(/(\s)(\d{1,3}(?:\.\d{1,3}){3})(?=[\s/])/g,(m,sp,a)=>sp+(I.isMask(a)&&/^255\./.test(a)?'<subnet mask>':id==='ip default-gateway'?'<gateway address>':'<address>'));
    given.slice().sort((a,b)=>String(b[1]).length-String(a[1]).length).forEach(([k,v])=>{o=o.split(' '+v+' ').join(` <${k.toLowerCase()}> `);});
    return o.trim();};
  const words=[],syntax=[];let prev='',prevId='';
  const skipLogin=()=>{const p=I.pendingPrompt(dc);if(p&&p.mask&&dc.type!=='pc'){dc.pending=null;}};
  skipLogin(); // a console that starts at its login prompt
  exact.forEach(c=>{if(c===''){syntax.push('');try{I.run(dc,c,cn);}catch(e){}return;}
    const pend=I.pendingPrompt(dc),mode=I.activeMode(dc);
    if(pend){syntax.push(c===''?'':(pend.mask?'<password>':ph(c,'')));if(c!==''&&!pend.mask)words.push(`Answer the prompt: ${pend.prompt.replace(/[<>]/g,'')}`);}
    else if(prevId==='crypto key'&&/^\d+$/.test(c)){words.push('When it asks how many bits, answer with the key size.');syntax.push('<key size>');prevId='';}
    else if(prevId==='ssh'){words.push('Enter the user’s password when it asks.');syntax.push('<password>');prevId='';}
    else{const r=I.parse(mode,c,dc);const id=r&&r.ok?r.id:'';prevId=id;let w=HELPW[id];if(typeof w==='function')w=w(c.split(' ').slice(1).join(' '));
      if(!w)w=`Run the command for: ${goal.text.replace(/[<>]/g,'')}.`;if(w!==prev)words.push(w);prev=w;syntax.push(ph(c,id));}
    try{I.run(dc,c,cn);}catch(e){}
    if(c==='enable'||/^en(a(b(le?)?)?)?$/.test(c)){const p=I.pendingPrompt(dc);if(p&&p.mask){dc.pending=null;dc.mode='priv';}}});
  return {words,syntax,exact};
}


// 11.9.3 VLSM Design and Implementation, Part 3: same topology, but each LAN has its own mask and the link is a /30
function vlsmScenario(p){
  const base=I.ip2n(p&&p.vlsm||'192.168.72.0'),hs=String(p&&p.hosts||'50,25,12,6').split(',').map(Number),ip=x=>I.n2ip(x>>>0);
  const hb=H=>{let h=2;while(2**h-2<H)h++;return h;},mk=h=>I.n2ip(((0xFFFFFFFF<<h)>>>0));
  const lans=[['R1','0/0'],['R1','0/1'],['R2','0/0'],['R2','0/1']].map(([rt,g],i)=>{const h=hb(hs[i]);return {i,rt,ifc:`GigabitEthernet${g}`,short:`G${g}`,sw:`S${i+1}`,pc:`PC${i+1}`,H:hs[i],blk:2**h,mask:mk(h),p:32-h};});
  const wan={blk:4,mask:mk(2),p:30};let at=base;
  [...lans.slice().sort((a,b)=>b.H-a.H||a.i-b.i),wan].forEach(l=>{l.net=at;at+=l.blk;});
  const first=l=>ip(l.net+1),last=l=>ip(l.net+l.blk-2);
  const devs={R1:I.newDevice('router','R1',{gig:['0/0','0/1','0/2']}),R2:I.newDevice('router','R2',{gig:['0/0','0/1','0/2']})};
  lans.forEach(l=>{devs[l.sw]=I.newDevice('switch',l.sw);devs[l.pc]=I.newDevice('pc',l.pc);});
  const net={devices:devs,links:[['R1','Serial0/0/0','R2','Serial0/0/0']]};
  const r1l=lans.filter(l=>l.rt==='R1'),r2l=lans.filter(l=>l.rt==='R2'),sw3=r2l[0],pc4=r2l[1],d=x=>net.devices[x];
  preCfg(devs.R1,['hostname R1','int s0/0/0',`ip address ${first(wan)} ${wan.mask}`,'no shutdown'],net);
  preCfg(devs.R2,['hostname R2',...r2l.flatMap(l=>[`int ${l.short.toLowerCase()}`,`ip address ${first(l)} ${l.mask}`,'no shutdown']),'int s0/0/0',`ip address ${last(wan)} ${wan.mask}`,'no shutdown'],net);
  lans.forEach(l=>{if(l!==sw3)preCfg(devs[l.sw],[`hostname ${l.sw}`,'int vlan 1',`ip address ${ip(l.net+2)} ${l.mask}`,'no shutdown',`ip default-gateway ${first(l)}`],net);else preCfg(devs[l.sw],[`hostname ${l.sw}`],net);
    if(l!==pc4)pcSet(devs[l.pc],last(l),l.mask,first(l));});
  const table=[];
  ['R1','R2'].forEach(rt=>{lans.filter(l=>l.rt===rt).forEach(l=>table.push([rt,l.short,first(l),l.mask,'N/A']));table.push([rt,'S0/0/0',rt==='R1'?first(wan):last(wan),wan.mask,'N/A']);});
  lans.forEach(l=>table.push([l.sw,'VLAN 1',ip(l.net+2),l.mask,first(l)]));lans.forEach(l=>table.push([l.pc,'NIC',last(l),l.mask,first(l)]));
  const goals=[];
  r1l.forEach(l=>goals.push(G1(`R1 ${l.short}: ${first(l)} ${l.mask} (/${l.p}), turned on`,'R1',`if:${l.ifc}`,[`interface ${l.short.toLowerCase()}`,`ip address ${first(l)} ${l.mask}`,'no shutdown'],()=>has(d('R1'),l.ifc,first(l),l.mask)&&up(d('R1'),l.ifc))));
  goals.push(G1(`${sw3.sw} VLAN 1: ${ip(sw3.net+2)} ${sw3.mask}, turned on`,sw3.sw,'if:Vlan1',['interface vlan 1',`ip address ${ip(sw3.net+2)} ${sw3.mask}`,'no shutdown'],()=>has(d(sw3.sw),'Vlan1',ip(sw3.net+2),sw3.mask)&&up(d(sw3.sw),'Vlan1')));
  goals.push(G1(`${sw3.sw} default gateway: ${first(sw3)}`,sw3.sw,'config',[`ip default-gateway ${first(sw3)}`],()=>d(sw3.sw).cfg.defaultGw===first(sw3)));
  goals.push(G1(`${pc4.pc}: ${last(pc4)}, mask ${pc4.mask}, gateway ${first(pc4)}`,pc4.pc,'pcip',[],()=>{const x=d(pc4.pc);return x.ip===last(pc4)&&x.mask===pc4.mask&&x.gw===first(pc4);}));
  goals.push(G1(`Verify: from ${pc4.pc}, ping R1 ${r1l[0].short} (${first(r1l[0])})`,pc4.pc,'pc',[`ping ${first(r1l[0])}`],()=>pinged(d(pc4.pc),first(r1l[0]))));
  goals.push(G1(`Verify: from ${pc4.pc}, ping ${r1l[1].pc} (${last(r1l[1])})`,pc4.pc,'pc',[`ping ${last(r1l[1])}`],()=>pinged(d(pc4.pc),last(r1l[1]))));
  goals.push(G1(`Verify: from R1, ping ${sw3.sw} (${ip(sw3.net+2)})`,'R1','priv',[`ping ${ip(sw3.net+2)}`],()=>pinged(d('R1'),ip(sw3.net+2))));
  return {net,tabs:['R1',sw3.sw,pc4.pc],intro:`Part 3 of the Cisco “VLSM Design and Implementation” lab on ${ip(base)}/24 (LANs of ${hs.join(', ')} hosts). Every subnet has its own mask, so check each one against the Addressing Table. Most of the network is already configured and routing between R1 and R2 is running. Finish the addressing and check you can reach everything.`,
    table,tableHead:['Device','Interface','IP address','Subnet mask','Default gateway'],goals,params:{vlsm:ip(base),hosts:hs.join(',')}};
}

// 11.5.5 Subnet an IPv4 Network, Part 2: configure CustomerRouter (secret, console, hostname, two LANs, save),
// both LAN switches and both PCs from the Addressing Table, then test with ping
function subnetTask(p){
  const base=I.ip2n(p&&p.subnet||'192.168.0.0'),hs=String(p&&p.hosts||'50,40').split(',').map(Number),spare=Number(p&&p.spare||2),ip=x=>I.n2ip(x>>>0);
  const need=2+spare;let n=1;while(2**n<need)n++;const blk=2**(8-n),mask=I.n2ip(((0xFFFFFFFF<<(8-n))>>>0)),pfx=24+n;
  const lans=[{name:'LAN-A',sw:'LAN-A Switch',pc:'PC-A',ifc:'GigabitEthernet0/0',short:'G0/0',net:base},{name:'LAN-B',sw:'LAN-B Switch',pc:'PC-B',ifc:'GigabitEthernet0/1',short:'G0/1',net:base+blk}];
  const first=l=>ip(l.net+1),swip=l=>ip(l.net+2),last=l=>ip(l.net+blk-2);
  const R=I.newDevice('router','CustomerRouter',{gig:['0/0','0/1']});R.cfg.hostname='Router';
  const devs={CustomerRouter:R};lans.forEach(l=>{devs[l.sw]=I.newDevice('switch',l.sw);devs[l.sw].cfg.hostname='Switch';devs[l.pc]=I.newDevice('pc',l.pc);});
  const net={devices:devs,links:[]},d=x=>net.devices[x];
  const table=[...lans.map(l=>['CustomerRouter',l.short,first(l),mask,'N/A']),['CustomerRouter','S0/1/0','209.165.201.2','255.255.255.252','N/A'],
    ...lans.map(l=>[l.sw,'VLAN 1',swip(l),mask,first(l)]),...lans.map(l=>[l.pc,'NIC',last(l),mask,first(l)])];
  const goals=[
    G1('CustomerRouter: enable secret Class123','CustomerRouter','config',['enable secret Class123'],()=>R.cfg.enableSecret==='Class123'),
    G1('CustomerRouter: console password Cisco123, required at login','CustomerRouter','line:con',['line console 0','password Cisco123','login'],()=>R.cfg.lines.con.password==='Cisco123'&&R.cfg.lines.con.login==='line'),
    G1('Name the router CustomerRouter','CustomerRouter','config',['hostname CustomerRouter'],()=>R.cfg.hostname==='CustomerRouter'),
    ...lans.map(l=>G1(`CustomerRouter ${l.short} (${l.name}): ${first(l)} ${mask}, turned on`,'CustomerRouter',`if:${l.ifc}`,[`interface ${l.short.toLowerCase()}`,`ip address ${first(l)} ${mask}`,'no shutdown'],()=>has(R,l.ifc,first(l),mask)&&up(R,l.ifc))),
    G1('Save the running configuration to the startup configuration','CustomerRouter','priv',['copy running-config startup-config',''],()=>{const st=R.startup;return !!st&&st.hostname==='CustomerRouter'&&st.enableSecret==='Class123'&&lans.every(l=>st.ifaces[l.ifc]&&st.ifaces[l.ifc].ip===first(l)&&!st.ifaces[l.ifc].shutdown);}),
    ...lans.flatMap(l=>[G1(`${l.sw} VLAN 1: ${swip(l)} ${mask}, turned on`,l.sw,'if:Vlan1',['interface vlan 1',`ip address ${swip(l)} ${mask}`,'no shutdown'],()=>has(d(l.sw),'Vlan1',swip(l),mask)&&up(d(l.sw),'Vlan1')),
      G1(`${l.sw} default gateway: ${first(l)}`,l.sw,'config',[`ip default-gateway ${first(l)}`],()=>d(l.sw).cfg.defaultGw===first(l))]),
    ...lans.map(l=>G1(`${l.pc}: ${last(l)}, mask ${mask}, gateway ${first(l)}`,l.pc,'pcip',[],()=>{const x=d(l.pc);return x.ip===last(l)&&x.mask===mask&&x.gw===first(l);})),
    ...lans.map(l=>G1(`Test: from ${l.pc}, ping its default gateway (${first(l)})`,l.pc,'pc',[`ping ${first(l)}`],()=>pinged(d(l.pc),first(l)))),
    G1(`Test: from PC-A, ping PC-B (${last(lans[1])})`,'PC-A','pc',[`ping ${last(lans[1])}`],()=>pinged(d('PC-A'),last(lans[1]))),
  ];
  return {net,tabs:['CustomerRouter',...lans.map(l=>l.sw),...lans.map(l=>l.pc)],
    intro:`Parts 2 and 3 of the Cisco “Subnet an IPv4 Network” lab: ${ip(base)}/24 cut into /${pfx} subnets (LAN-A ${hs[0]} hosts, LAN-B ${hs[1]}, ${spare} spare). Configure the router’s basic settings and LANs, the two switches and the two PCs from the Addressing Table, save, then test with ping. The ISP side is already set up.`,
    given:[['Enable secret','Class123'],['Console password','Cisco123'],['Hostname','CustomerRouter']],
    table,tableHead:['Device','Interface','IP address','Subnet mask','Default gateway'],goals,params:{subnet:ip(base),hosts:hs.join(','),spare}};
}

// Final Skills Exam (practice), Part 2: the ITN practice skills assessment. Address STCM (IPv4, IPv6, link-local,
// ipv6 unicast-routing) and the four hosts, test each host's IPv4 and IPv6 gateway, give all three devices the basic
// settings, set up SSH on Lab-124, then save. The handout's fixed passwords and IPv6 addresses; the IPv4 network is
// the one from Part 1 (new each time unless it comes from there).
const x6=s=>{s=String(s||'').trim().toLowerCase().split('/')[0];if(!/^[0-9a-f:]+$/.test(s)||!s.includes(':')||(s.match(/::/g)||[]).length>1)return null;
  const [h,t]=s.split('::'),H=h?h.split(':'):[],TL=t!=null&&t?t.split(':'):[];const z=8-H.length-TL.length;if(t==null?H.length!==8:z<1)return null;
  const all=[...H,...Array(t==null?0:z).fill('0'),...TL];return all.every(x=>/^[0-9a-f]{1,4}$/.test(x))?all.map(x=>parseInt(x,16).toString(16)).join(':'):null;};
const pfx6=s=>{const x=x6(s);return x?x.split(':').slice(0,4).join(':'):null;};
function finalParams(p){
  const ok=p&&I.ip2n(p.final||'')!=null&&(I.ip2n(p.final)&255)===0,hs=String(p&&p.hosts||'').split(',').map(Number);
  const hb=H=>{let h=2;while(2**h-2<H)h++;return h;};
  if(ok&&hs.length===2&&hs.every(h=>h>=6&&h<=126)&&hs[0]>=hs[1]&&2**hb(hs[0])+2**hb(hs[1])<=256)return {final:p.final,hosts:hs};
  return {final:'192.168.1.0',hosts:[126,62]};
}
function finalTask(p){
  const P=finalParams(p),ip=x=>I.n2ip(x>>>0),hb=H=>{let h=2;while(2**h-2<H)h++;return h;};
  const base=I.ip2n(P.final),sa=2**hb(P.hosts[0]),sb=2**hb(P.hosts[1]),mk=s=>I.n2ip((0xFFFFFFFF-(s-1))>>>0);
  const lan=(net,s,ifc,short,sw,hosts,ll,v6)=>({net,mask:mk(s),gw:ip(net+s-2),swip:ip(net+s-3),ifc,short,sw,ll,v6,hosts:hosts.map(([n,k,h6])=>({n,ip:ip(net+k),v6:v6+h6}))});
  const A=lan(base,sa,'GigabitEthernet0/0','G0/0','Lab-124',[['124-1',1,'10'],['124-5',5,'50']],'fe80::a','2001:db8:acad:a::');
  const B=lan(base+sa,sb,'GigabitEthernet0/1','G0/1','Lab-214',[['214-1',1,'150'],['DNS Server',5,'175']],'fe80::b','2001:db8:acad:b::');
  const LANS=[A,B],HOSTS=LANS.flatMap(l=>l.hosts.map(h=>Object.assign({lan:l},h)));
  const R=I.newDevice('router','STCM',{gig:['0/0','0/1']});R.cfg.hostname='Router';
  const devs={STCM:R};LANS.forEach(l=>{devs[l.sw]=I.newDevice('switch',l.sw);devs[l.sw].cfg.hostname='Switch';l.hosts.forEach(h=>{devs[h.n]=I.newDevice('pc',h.n);devs[h.n].v6form=true;});});
  const net={devices:devs,links:[]},d=x=>net.devices[x],lanOf=n=>LANS.find(l=>l.hosts.some(h=>h.n===n));
  // IPv6 reachability: a host reaches its router's link-local or global address on its own LAN, and the far LAN through
  // the router once ipv6 unicast-routing is on and both hosts point at their router's link-local
  const rIf=l=>{const x=R.cfg.ifaces[l.ifc];return x&&!x.shutdown?x:null;};
  const rGl=l=>{const x=rIf(l);return x?(x.ipv6||[]).filter(a=>/\/64$/.test(a)).map(x6):[];};
  const onLan=(h,l)=>{const x=rIf(l);return !!x&&x6(h.ip6)!=null&&h.p6===64&&(x.ipv6||[]).some(a=>pfx6(a)===pfx6(h.ip6)&&/\/64$/.test(a));};
  const viaGw=(h,l)=>onLan(h,l)&&x6(h.gw6)!=null&&x6(h.gw6)===x6(rIf(l).ll);
  net.ping6=(src,dst)=>{const D=x6(dst);if(!D)return false;
    if(src.type==='router'){const tgt=Object.values(devs).find(x=>x.type==='pc'&&x6(x.ip6)===D);if(tgt)return onLan(tgt,lanOf(tgt.name));return LANS.some(l=>rGl(l).includes(D));}
    if(src.type!=='pc')return false;const L=lanOf(src.name);if(!L)return false;
    if(D.startsWith('fe80:'))return onLan(src,L)&&x6(rIf(L).ll)===D;
    if(rGl(L).includes(D))return onLan(src,L);
    const other=LANS.find(l=>l!==L);
    if(rGl(other).includes(D))return viaGw(src,L)&&!!rIf(other)&&R.cfg.v6route?'remote':false;
    const tgt=Object.values(devs).find(x=>x.type==='pc'&&x6(x.ip6)===D);if(!tgt)return false;const TL=lanOf(tgt.name);
    if(TL===L)return onLan(src,L)&&onLan(tgt,L);
    return viaGw(src,L)&&viaGw(tgt,TL)&&R.cfg.v6route?'remote':false;};
  const ping6ed=(x,a)=>(x.pings||[]).some(p=>p.ok&&x6(p.ip)===x6(a));
  const sw=x=>d(x).cfg,S124=d('Lab-124');
  const table=[...LANS.flatMap(l=>[['STCM',l.short,l.gw,l.mask,'N/A'],['STCM',l.short,`${l.v6}1/64`,'','N/A'],['STCM',l.short,`${l.ll} link-local`,'','N/A']]),
    ...LANS.map(l=>[l.sw,'VLAN 1',l.swip,l.mask,l.gw]),
    ...HOSTS.flatMap(h=>[[h.n,'NIC',h.ip,h.lan.mask,h.lan.gw],[h.n,'NIC',`${h.v6}/64`,'',h.lan.ll]])];
  const DEVS=[['STCM','STCM'],['Lab-124','Lab-124'],['Lab-214','Lab-214']];
  const goals=[
    G1('STCM: turn on IPv6 routing (ipv6 unicast-routing)','STCM','config',['ipv6 unicast-routing'],()=>!!R.cfg.v6route),
    ...LANS.map(l=>G1(`STCM ${l.short}: ${l.gw} ${l.mask}, ${l.v6}1/64, link-local ${l.ll}, turned on`,'STCM',`if:${l.ifc}`,
      [`interface ${l.short.toLowerCase()}`,`ip address ${l.gw} ${l.mask}`,`ipv6 address ${l.v6}1/64`,`ipv6 address ${l.ll} link-local`,'no shutdown'],
      ()=>{const x=R.cfg.ifaces[l.ifc];return has(R,l.ifc,l.gw,l.mask)&&up(R,l.ifc)&&(x.ipv6||[]).some(a=>x6(a)===x6(l.v6+'1')&&/\/64$/.test(a))&&x6(x.ll)===x6(l.ll);})),
    ...HOSTS.map(h=>G1(`${h.n}: ${h.ip}, mask ${h.lan.mask}, gateway ${h.lan.gw} · IPv6 ${h.v6}/64, gateway ${h.lan.ll}`,h.n,'pcip',[],
      ()=>{const x=d(h.n);return x.ip===h.ip&&x.mask===h.lan.mask&&x.gw===h.lan.gw&&x6(x.ip6)===x6(h.v6)&&x.p6===64&&x6(x.gw6)===x6(h.lan.ll);})),
    ...HOSTS.map(h=>G1(`Test: from ${h.n}, ping its IPv4 gateway (${h.lan.gw}) and IPv6 gateway (${h.lan.ll})`,h.n,'pc',[`ping ${h.lan.gw}`,`ping ${h.lan.ll}`],
      ()=>pinged(d(h.n),h.lan.gw)&&ping6ed(d(h.n),h.lan.ll))),
    ...DEVS.map(([k,n])=>G1(`Name the ${k==='STCM'?'router':'switch'} ${n}`,k,'config',[`hostname ${n}`],()=>sw(k).hostname===n)),
    ...DEVS.map(([k])=>G1(`${k}: enable secret Enablepass, and encrypt every password (service password-encryption)`,k,'config',['enable secret Enablepass','service password-encryption'],()=>sw(k).enableSecret==='Enablepass'&&sw(k).spe)),
    ...DEVS.map(([k])=>G1(`${k}: banner “Keep Out”`,k,'config',['banner motd #Keep Out#'],()=>/^\s*keep out\s*$/i.test(sw(k).banner||''))),
    G1('STCM: passwords must be at least 10 characters','STCM','config',['security passwords min-length 10'],()=>R.cfg.minLen===10),
    ...DEVS.map(([k])=>G1(`${k}: console password Lineconpass, required at login`,k,'line:con',['line console 0','password Lineconpass','login'],()=>lineOK(sw(k).lines.con,'Lineconpass'))),
    G1(`Lab-124 VLAN 1: ${A.swip} ${A.mask}, turned on`,'Lab-124','if:Vlan1',['interface vlan 1',`ip address ${A.swip} ${A.mask}`,'no shutdown'],()=>has(S124,'Vlan1',A.swip,A.mask)&&up(S124,'Vlan1')),
    G1(`Lab-124 default gateway: ${A.gw}`,'Lab-124','config',[`ip default-gateway ${A.gw}`],()=>S124.cfg.defaultGw===A.gw),
    G1(`Lab-214 VLAN 1: ${B.swip} ${B.mask}, turned on`,'Lab-214','if:Vlan1',['interface vlan 1',`ip address ${B.swip} ${B.mask}`,'no shutdown'],()=>has(d('Lab-214'),'Vlan1',B.swip,B.mask)&&up(d('Lab-214'),'Vlan1')),
    G1(`Lab-214 default gateway: ${B.gw}`,'Lab-214','config',[`ip default-gateway ${B.gw}`],()=>d('Lab-214').cfg.defaultGw===B.gw),
    G1('Lab-124: domain name cisco.com','Lab-124','config',['ip domain-name cisco.com'],()=>S124.cfg.domain==='cisco.com'),
    G1('Lab-124: generate 1024-bit RSA keys','Lab-124','config',['crypto key generate rsa','1024'],()=>S124.cfg.rsaBits===1024),
    G1('Lab-124: SSH version 2','Lab-124','config',['ip ssh version 2'],()=>S124.cfg.sshVer===2),
    G1('Lab-124: user sshadmin with the encrypted password sshpassword','Lab-124','config',['username sshadmin secret sshpassword'],()=>{const u=S124.cfg.users.sshadmin;return !!u&&u.pw==='sshpassword'&&u.secret;}),
    G1('Lab-124 VTY lines: log in with the local username, SSH only','Lab-124','line:vty',['line vty 0 15','login local','transport input ssh'],()=>S124.cfg.lines.vty.login==='local'&&S124.cfg.lines.vty.transport==='ssh'),
    G1(`Verify: from 124-1, SSH to Lab-124 (${A.swip}) as sshadmin`,'124-1','pc',[`ssh -l sshadmin ${A.swip}`,'sshpassword'],()=>(d('124-1').sshOK||[]).some(x=>x.ip===A.swip&&x.user==='sshadmin')),
    ...DEVS.map(([k])=>G1(`${k}: save the running configuration to the startup configuration`,k,'priv',['copy running-config startup-config',''],()=>saved(d(k)))),
  ];
  return {net,tabs:['STCM','Lab-124','Lab-214',...HOSTS.map(h=>h.n)],
    intro:`The practice skills assessment, on ${ip(base)}/24 (Lab 124 needs ${P.hosts[0]} hosts, Lab 214 ${P.hosts[1]}). Address STCM and the hosts for IPv4 and IPv6, test each host’s gateways, give the router and both switches their basic settings and both switches their management address and gateway, set up SSH on Lab-124, then save. Hosts use STCM’s link-local address as their IPv6 gateway.`,
    given:[['Enable secret','Enablepass'],['Console password','Lineconpass'],['Banner','Keep Out'],['Minimum password length (router)','10'],['Domain name','cisco.com'],['RSA modulus','1024'],['SSH username','sshadmin'],['SSH password','sshpassword']],
    table,tableHead:['Device','Interface','IP address','Subnet mask','Default gateway'],goals,params:{final:P.final,hosts:P.hosts.join(',')}};
}

// 17.8.2 Skills Integration Challenge, Part 2: R1 (basic settings, three LANs with IPv4 + IPv6 + link-local fe80::1, SSH with a
// privilege 15 user, timeouts, login blocking), S1–S3 (SVI, gateway, basic settings, timeouts), the three PCs (IPv4, IPv6,
// link-local), then test with the Web Browser (www.cisco.srv over IPv4, www.cisco6.srv over IPv6) and ping. Central, ISP, the
// DNS server and the web server are configured already. The IPv4 plan is the one from Part 1 (new each time unless it comes from there).
const SIC_NAMES=['Staff','Sales','IT','Guest'];
function sicParams(p){
  const ok=p&&I.ip2n(p.sic||'')!=null&&(I.ip2n(p.sic)&255)===0,hs=String(p&&p.hosts||'').split(',').map(Number);
  const hb=H=>{let h=2;while(2**h-2<H)h++;return h;};
  if(ok&&hs.length===4&&hs.every(h=>Number.isInteger(h)&&h>=6&&h<=126)&&hs.reduce((a,h)=>a+2**hb(h),0)<=256)return {sic:p.sic,hosts:hs};
  return {sic:'192.168.0.0',hosts:[100,50,25,25]};
}
function sicTask(p){
  const P=sicParams(p),ip=x=>I.n2ip(x>>>0),hb=H=>{let h=2;while(2**h-2<H)h++;return h;},mk=s=>I.n2ip((0xFFFFFFFF-(s-1))>>>0);
  const base=I.ip2n(P.sic);
  // biggest subnet first; equal sizes keep the handout's order (Staff, Sales, IT, Guest)
  const subs=P.hosts.map((H,i)=>({i,name:SIC_NAMES[i],H,s:2**hb(H)}));let at=base;
  subs.slice().sort((a,b)=>b.s-a.s||a.i-b.i).forEach(x=>{x.net=at;at+=x.s;});
  const LANS=subs.slice(0,3).map((x,i)=>({name:x.name,pc:x.name,sw:`S${i+1}`,ifc:`GigabitEthernet0/${i}`,short:`G0/${i}`,mask:mk(x.s),gw:ip(x.net+1),swip:ip(x.net+2),pcip:ip(x.net+x.s-2),
    v6:`2001:db8:acad:${i?i+':':''}:`,ll:'fe80::1',pcll:'fe80::2'}));
  LANS.forEach(l=>{l.v6r=l.v6+'1';l.v6h=l.v6+'2';});
  const guest=subs[3];
  const R=I.newDevice('router','R1',{gig:['0/0','0/1','0/2']});R.cfg.hostname='Router';
  const Ce=I.newDevice('router','Central',{gig:['0/0','0/1']}),ISP=I.newDevice('router','ISP',{gig:['0/0','0/1']});
  const DNS=I.newDevice('pc','DNS Server'),WEB=I.newDevice('pc','Web');
  const devs={R1:R,Central:Ce,ISP,'DNS Server':DNS,Web:WEB};
  LANS.forEach(l=>{devs[l.sw]=I.newDevice('switch',l.sw);devs[l.sw].cfg.hostname='Switch';const pc=devs[l.pc]=I.newDevice('pc',l.pc);pc.v6form=true;pc.llform=true;pc.dnsform=true;pc.dns='64.100.0.2';});
  const net={devices:devs,links:[['R1','Serial0/0/1','Central','Serial0/0/1'],['Central','Serial0/0/0','ISP','Serial0/0/0']],backbone:true,
    dnsServers:['64.100.0.2'],dns:{'www.cisco.srv':{a:'64.100.0.3'},'www.cisco6.srv':{aaaa:'2001:db8:cafe::3'}}};
  preCfg(R,['ipv6 unicast-routing','int s0/0/1','ip address 172.16.1.2 255.255.255.252','ipv6 address 2001:db8:2::1/64','ipv6 address fe80::1 link-local','no shutdown'],net);
  preCfg(Ce,['hostname Central','ipv6 unicast-routing','int s0/0/0','ip address 209.165.200.226 255.255.255.252','ipv6 address 2001:db8:1::1/64','ipv6 address fe80::2 link-local','no shutdown',
    'int s0/0/1','ip address 172.16.1.1 255.255.255.252','ipv6 address 2001:db8:2::2/64','ipv6 address fe80::2 link-local','no shutdown'],net);
  preCfg(ISP,['hostname ISP','ipv6 unicast-routing','int s0/0/0','ip address 209.165.200.225 255.255.255.252','ipv6 address 2001:db8:1::2/64','ipv6 address fe80::1 link-local','no shutdown',
    'int g0/0','ip address 64.100.0.1 255.255.255.248','ipv6 address 2001:db8:cafe::1/64','ipv6 address fe80::1 link-local','no shutdown'],net);
  pcSet(DNS,'64.100.0.2','255.255.255.248','64.100.0.1');Object.assign(DNS,{ip6:'2001:db8:cafe::2',p6:64,gw6:'fe80::1'});
  pcSet(WEB,'64.100.0.3','255.255.255.248','64.100.0.1');Object.assign(WEB,{ip6:'2001:db8:cafe::3',p6:64,gw6:'fe80::1'});
  const d=x=>net.devices[x],lanOf=n=>LANS.find(l=>l.pc===n);
  // IPv6: a PC reaches R1 on its own LAN once the interface is up with the LAN's /64; anything past R1 (the other LANs,
  // Central, ISP and the servers) also needs the PC's gateway set to R1's link-local and ipv6 unicast-routing on
  const REMOTE=['2001:db8:2::1','2001:db8:2::2','2001:db8:1::1','2001:db8:1::2','2001:db8:cafe::1','2001:db8:cafe::2','2001:db8:cafe::3'].map(x6);
  const rIf=l=>{const x=R.cfg.ifaces[l.ifc];return x&&!x.shutdown?x:null;};
  const rGl=l=>{const x=rIf(l);return x?(x.ipv6||[]).filter(a=>/\/64$/.test(a)).map(x6):[];};
  const onLan=(h,l)=>!!rIf(l)&&x6(h.ip6)!=null&&h.p6===64&&rGl(l).some(a=>pfx6(a)===pfx6(h.ip6))&&x6(h.ip6)!==x6(l.v6r);
  const viaGw=(h,l)=>onLan(h,l)&&x6(h.gw6)!=null&&x6(h.gw6)===x6(rIf(l).ll);
  net.ping6=(src,dst)=>{const D=x6(dst);if(!D)return false;
    const tgt=LANS.map(l=>d(l.pc)).find(x=>x6(x.ip6)===D);
    if(src===R){if(tgt)return onLan(tgt,lanOf(tgt.name));return LANS.some(l=>rGl(l).includes(D))||REMOTE.includes(D);}
    const L=lanOf(src.name);if(!L)return false;
    if(D.startsWith('fe80:'))return onLan(src,L)&&x6(rIf(L).ll)===D;
    if(rGl(L).includes(D))return onLan(src,L);
    const routed=viaGw(src,L)&&!!R.cfg.v6route;
    if(REMOTE.includes(D))return routed?'remote':false;
    const far=LANS.find(l=>l!==L&&rGl(l).includes(D));if(far)return routed?'remote':false;
    if(!tgt)return false;const TL=lanOf(tgt.name);if(TL===L)return onLan(src,L)&&onLan(tgt,L);
    return routed&&viaGw(tgt,TL)?'remote':false;};
  net.web=(addr,v6)=>v6?(x6(addr)===x6('2001:db8:cafe::3')?{title:'www.cisco6.srv',lines:['You reached the web server over IPv6.','Server address: 2001:db8:cafe::3']}:null)
    :(addr==='64.100.0.3'?{title:'www.cisco.srv',lines:['You reached the web server over IPv4.','Server address: 64.100.0.3']}:null);
  const browsed=(x,h)=>(x.visits||[]).some(v=>v.ok&&v.host===h);
  const ping6ed=(x,a)=>(x.pings||[]).some(p=>p.ok&&x6(p.ip)===x6(a));
  const cf=x=>d(x).cfg,ET=L=>{const t=L.execTimeout;return !!t&&t[0]===5&&t[1]===0;};
  const table=[...LANS.flatMap(l=>[['R1',l.short,`${l.gw} /${32-hb(subs[LANS.indexOf(l)].H)}`,l.mask,'N/A'],['R1',l.short,`${l.v6r}/64`,'','N/A'],['R1',l.short,`${l.ll} link-local`,'','N/A']]),
    ['R1','S0/0/1','172.16.1.2 /30','255.255.255.252','N/A'],['R1','S0/0/1','2001:db8:2::1/64 · fe80::1','','N/A'],
    ...LANS.map(l=>[l.sw,'VLAN 1',l.swip,l.mask,l.gw]),
    ...LANS.flatMap(l=>[[l.pc,'NIC',l.pcip,l.mask,l.gw],[l.pc,'NIC',`${l.v6h}/64`,'',l.ll],[l.pc,'NIC',`${l.pcll} link-local`,'',l.ll]]),
    ['Web','NIC','64.100.0.3 /29','255.255.255.248','64.100.0.1'],['Web','NIC','2001:db8:cafe::3/64','','fe80::1'],
    ['DNS Server','NIC','64.100.0.2 /29','255.255.255.248','64.100.0.1'],['DNS Server','NIC','2001:db8:cafe::2/64','','fe80::1']];
  const [st,sa,it]=LANS;
  const goals=[
    ...LANS.map(l=>G1(`${l.pc}: ${l.pcip}, mask ${l.mask}, gateway ${l.gw} · IPv6 ${l.v6h}/64, gateway ${l.ll} · link-local ${l.pcll}`,l.pc,'pcip',[],
      ()=>{const x=d(l.pc);return x.ip===l.pcip&&x.mask===l.mask&&x.gw===l.gw&&x6(x.ip6)===x6(l.v6h)&&x.p6===64&&x6(x.gw6)===x6(l.ll)&&x6(x.ll6)===x6(l.pcll);})),
    G1('Name the router R1','R1','config',['hostname R1'],()=>R.cfg.hostname==='R1'),
    G1('R1: turn off DNS lookup','R1','config',['no ip domain-lookup'],()=>!R.cfg.domainLookup),
    G1('R1: encrypted privileged EXEC password Ciscoenpa55','R1','config',['enable secret Ciscoenpa55'],()=>R.cfg.enableSecret==='Ciscoenpa55'),
    G1('R1: console password Ciscoconpa55, required at login','R1','line:con',['line console 0','password Ciscoconpa55','login'],()=>lineOK(R.cfg.lines.con,'Ciscoconpa55')),
    G1('R1: passwords must be at least 10 characters','R1','config',['security passwords min-length 10'],()=>R.cfg.minLen===10),
    G1('R1: encrypt all plain-text passwords','R1','config',['service password-encryption'],()=>R.cfg.spe),
    G1('R1: a banner that warns unauthorized access is prohibited','R1','config',['banner motd #Unauthorized access is prohibited#'],()=>/unauthori[sz]ed/i.test(R.cfg.banner||'')),
    ...LANS.map(l=>G1(`R1 ${l.short} (${l.name}): ${l.gw} ${l.mask}, ${l.v6r}/64, link-local ${l.ll}, turned on`,'R1',`if:${l.ifc}`,
      [`interface ${l.short.toLowerCase()}`,`ip address ${l.gw} ${l.mask}`,`ipv6 address ${l.v6r}/64`,`ipv6 address ${l.ll} link-local`,'no shutdown'],
      ()=>{const x=R.cfg.ifaces[l.ifc];return has(R,l.ifc,l.gw,l.mask)&&up(R,l.ifc)&&(x.ipv6||[]).some(a=>x6(a)===x6(l.v6r)&&/\/64$/.test(a))&&x6(x.ll)===x6(l.ll);})),
    G1('R1: domain name CCNA-lab.com','R1','config',['ip domain-name CCNA-lab.com'],()=>String(R.cfg.domain||'').toLowerCase()==='ccna-lab.com'),
    G1('R1: generate a 1024-bit RSA key','R1','config',['crypto key generate rsa','1024'],()=>R.cfg.rsaBits===1024),
    G1('R1: user Admin1 with privilege level 15 and the encrypted password Admin1pa55','R1','config',['username Admin1 privilege 15 secret Admin1pa55'],()=>{const u=R.cfg.users.Admin1;return !!u&&u.pw==='Admin1pa55'&&u.secret&&u.priv===15;}),
    G1('R1 VTY lines: SSH only, log in with the local user accounts','R1','line:vty',['line vty 0 4','transport input ssh','login local'],()=>R.cfg.lines.vty.transport==='ssh'&&R.cfg.lines.vty.login==='local'),
    G1('R1: log idle console and VTY sessions out after 5 minutes','R1','line:con',['line console 0','exec-timeout 5 0','line vty 0 4','exec-timeout 5 0'],()=>ET(R.cfg.lines.con)&&ET(R.cfg.lines.vty)),
    G1('R1: block logins for 3 minutes after 4 failed attempts within 2 minutes','R1','config',['login block-for 180 attempts 4 within 120'],()=>{const b=R.cfg.blockFor;return !!b&&b.time===180&&b.attempts===4&&b.within===120;}),
    ...LANS.flatMap(l=>[
      G1(`Name the switch ${l.sw}`,l.sw,'config',[`hostname ${l.sw}`],()=>cf(l.sw).hostname===l.sw),
      G1(`${l.sw} VLAN 1: ${l.swip} ${l.mask}, turned on`,l.sw,'if:Vlan1',['interface vlan 1',`ip address ${l.swip} ${l.mask}`,'no shutdown'],()=>has(d(l.sw),'Vlan1',l.swip,l.mask)&&up(d(l.sw),'Vlan1')),
      G1(`${l.sw} default gateway: ${l.gw}`,l.sw,'config',[`ip default-gateway ${l.gw}`],()=>cf(l.sw).defaultGw===l.gw),
      G1(`${l.sw}: turn off DNS lookup, enable secret Ciscoenpa55, encrypt all plain-text passwords`,l.sw,'config',['no ip domain-lookup','enable secret Ciscoenpa55','service password-encryption'],()=>!cf(l.sw).domainLookup&&cf(l.sw).enableSecret==='Ciscoenpa55'&&cf(l.sw).spe),
      G1(`${l.sw}: console password Ciscoconpa55, required at login`,l.sw,'line:con',['line console 0','password Ciscoconpa55','login'],()=>lineOK(cf(l.sw).lines.con,'Ciscoconpa55')),
      G1(`${l.sw}: log idle console and VTY sessions out after 5 minutes`,l.sw,'line:con',['line console 0','exec-timeout 5 0','line vty 0 15','exec-timeout 5 0'],()=>ET(cf(l.sw).lines.con)&&ET(cf(l.sw).lines.vty))]),
    ...LANS.map(l=>G1(`Test: from ${l.pc}, open www.cisco.srv and www.cisco6.srv in the Web Browser`,l.pc,'pcweb',['www.cisco.srv','www.cisco6.srv'],()=>browsed(d(l.pc),'www.cisco.srv')&&browsed(d(l.pc),'www.cisco6.srv'))),
    G1(`Test: from ${it.pc}, ping ${st.pc} over IPv4 (${st.pcip}) and IPv6 (${st.v6h})`,it.pc,'pc',[`ping ${st.pcip}`,`ping ${st.v6h}`],()=>pinged(d(it.pc),st.pcip)&&ping6ed(d(it.pc),st.v6h)),
    G1(`Test: from ${sa.pc}, ping ${it.sw} (${it.swip}) and the DNS server (64.100.0.2)`,sa.pc,'pc',[`ping ${it.swip}`,'ping 64.100.0.2'],()=>pinged(d(sa.pc),it.swip)&&pinged(d(sa.pc),'64.100.0.2')),
    G1(`Test: from ${st.pc}, SSH to R1 (${st.gw}) as Admin1. Privilege 15 starts you at R1#`,st.pc,'pc',[`ssh -l Admin1 ${st.gw}`,'Admin1pa55'],()=>(d(st.pc).sshOK||[]).some(x=>x.ip===st.gw&&x.user==='Admin1')),
  ];
  return {net,tabs:['R1','S1','S2','S3',...LANS.map(l=>l.pc)],
    intro:`The Skills Integration Challenge, on ${ip(base)}/24 (Staff ${P.hosts[0]} hosts, Sales ${P.hosts[1]}, IT ${P.hosts[2]}, and ${guest.H} for a Guest LAN added later at ${ip(guest.net)}/${32-hb(guest.H)}). Address the PCs and R1 for IPv4 and IPv6, finish R1’s security settings and SSH, set up the three switches, then test with the Web Browser and ping. Central, the ISP, the DNS server and the web server are already configured, and every PC already points at the DNS server (64.100.0.2).`,
    given:[['Enable secret','Ciscoenpa55'],['Console password','Ciscoconpa55'],['Minimum password length (R1)','10'],['Domain name (R1)','CCNA-lab.com'],['RSA modulus','1024'],
      ['SSH user (privilege 15)','Admin1'],['SSH user password','Admin1pa55'],['Idle timeout','5 minutes'],['Login block (R1)','180 s after 4 failures in 120 s'],['Web sites','www.cisco.srv · www.cisco6.srv']],
    table,tableHead:['Device','Interface','IP address','Subnet mask','Default gateway'],goals,params:{sic:P.sic,hosts:P.hosts.join(',')}};
}

// 10.3.4 Connect a Router to a LAN: read show output, address and describe four router interfaces, save, verify.
// The handout's fixed addresses; R1 and R2 already run OSPF over their serial link, so routes appear as LANs come up.
// 10.3.4 with new addresses and MACs each time, so the answers are found on the routers, not copied from a key
function crParams(p){const ok=(v,lo,hi)=>/^\d+$/.test(String(v))&&+v>=lo&&+v<=hi;
  return p&&ok(p.a,1,253)&&ok(p.b,1,254)&&ok(p.c,1,253)&&ok(p.w,0,63)?{a:+p.a,b:+p.b,c:+p.c,w:+p.w}:{a:R(1,253),b:R(1,254),c:R(1,253),w:R(0,63)};}
function connectRouter(p){
  const ip=I.n2ip;const P=crParams(p);
  const L1=`192.168.${P.a}`,L2=`192.168.${P.a+1}`,L3=`10.${P.b}.${P.c}`,L4=`10.${P.b}.${P.c+1}`,W1=`209.165.200.${4*P.w+1}`,W2=`209.165.200.${4*P.w+2}`;
  const R1=I.newDevice('router','R1',{gig:['0/0','0/1']}),R2=I.newDevice('router','R2',{gig:['0/0','0/1']});
  const hex=n=>Array.from({length:n},()=>'0123456789abcdef'[R(0,15)]).join('');
  [R1,R2].forEach(r=>{const o=hex(6);r.macs={'GigabitEthernet0/0':`00${o.slice(0,2)}.${o.slice(2)}.${hex(3)}1`,'GigabitEthernet0/1':`00${o.slice(0,2)}.${o.slice(2)}.${hex(3)}2`};});
  const pcs=[['PC1',`${L1}.10`,`${L1}.1`],['PC2',`${L2}.10`,`${L2}.1`],['PC3',`${L3}.10`,`${L3}.1`],['PC4',`${L4}.10`,`${L4}.1`]];
  const devs={R1,R2};pcs.forEach(([n,a,g])=>{devs[n]=I.newDevice('pc',n);pcSet(devs[n],a,'255.255.255.0',g);});
  const net={devices:devs,links:[['R1','Serial0/0/0','R2','Serial0/0/0']],routing:true};
  [[R1,W1],[R2,W2]].forEach(([r,a])=>preCfg(r,[`hostname ${r.name}`,'enable secret class','line console 0','password cisco','login','exit','int s0/0/0',`ip address ${a} 255.255.255.252`,'no shutdown'],net));
  // like the .pka: the consoles start at the login prompt (password cisco)
  [R1,R2].forEach(r=>{r.mode='user';r.out=[];I.sessionStart(r);r.out=[];});
  const LANS=[[R1,'GigabitEthernet0/0','G0/0',`${L1}.1`,'S1'],[R1,'GigabitEthernet0/1','G0/1',`${L2}.1`,'S2'],[R2,'GigabitEthernet0/0','G0/0',`${L3}.1`,'S3'],[R2,'GigabitEthernet0/1','G0/1',`${L4}.1`,'S4']];
  const goals=[
    ...LANS.map(([r,n,sh,a,sw])=>G1(`${r.name} ${sh}: ${a} 255.255.255.0, turned on, with a description (like “LAN connection to ${sw}”)`,r.name,`if:${n}`,[`interface ${sh.toLowerCase()}`,`ip address ${a} 255.255.255.0`,'no shutdown',`description LAN connection to ${sw}`],
      ()=>has(r,n,a,'255.255.255.0')&&up(r,n)&&!!(r.cfg.ifaces[n].desc||'').trim())),
    ...[R1,R2].map(r=>G1(`Save ${r.name}’s configuration to NVRAM`,r.name,'priv',['copy running-config startup-config',''],()=>{const st=r.startup;return !!st&&LANS.filter(x=>x[0]===r).every(([,n,,a])=>st.ifaces[n]&&st.ifaces[n].ip===a&&!st.ifaces[n].shutdown&&st.ifaces[n].desc);})),
    G1(`Test: from PC1, ping PC4 (${L4}.10)`,'PC1','pc',[`ping ${L4}.10`],()=>pinged(devs.PC1,`${L4}.10`)),
    G1(`Test: from R2, ping PC2 (${L2}.10)`,'R2','priv',[`ping ${L2}.10`],()=>pinged(R2,`${L2}.10`)),
  ];
  // the handout's questions, checked against the devices as they are when you answer
  const cmd=(id,ifc)=>v=>{const t=String(v).trim().replace(/^R\d[>#]\s*/i,'');const r=I.parse('priv',t,R1);return !!(r&&r.ok&&r.id===id&&(ifc?r.args[0]&&I.ifaceName(r.args[0],R1)===ifc:!r.args.length));};
  const num=f=>v=>/^\s*\d+\s*$/.test(String(v))&&Number(v)===f();
  const norm=v=>String(v).trim().toLowerCase().replace(/\s+/g,' ');
  const Cn=r=>I.routesOf(r,net).filter(x=>x.c==='C').length,On=r=>I.routesOf(r,net).filter(x=>x.c==='O').length;
  const upN=r=>Object.entries(r.cfg.ifaces).filter(([n,x])=>x.ip&&!x.shutdown).length;
  const macOK=v=>String(v).toLowerCase().replace(/[^0-9a-f]/g,'')===I.macOf(R1,'GigabitEthernet0/0').replace(/\./g,'');
  const questions=[
    {text:'Which IOS command shows detailed status and statistics for every interface?',check:cmd('show interfaces'),answer:'show interfaces',why:'It’s a <code>show</code> command. The word you want is the plural of what you’re asking about.'},
    {text:'Which IOS command shows detailed status and statistics for Serial 0/0/0 only?',check:cmd('show interfaces','Serial0/0/0'),answer:'show interfaces serial 0/0/0',why:'Start with <code>show interfaces</code> and add the interface type and number.'},
    {text:'What IPv4 address is assigned to R1’s Serial 0/0/0? The /30 prefix is optional.',check:v=>new RegExp('^\\s*'+W1.replace(/\./g,'\\.')+'(\\s*/\\s*30)?\\s*$').test(v),answer:W1+'/30',look:'Run <code>show interfaces serial 0/0/0</code> on R1. Read the “Internet address is” line.',why:'The number after the slash is the prefix length. The value before it is the interface’s IPv4 address.'},
    {text:'What bandwidth (BW) does R1 report for Serial 0/0/0, in Kbit/sec?',check:v=>/^\s*1\s*,?\s*544\s*(k|kb|kbit|kbps|kbit\/sec)?\s*$/i.test(v),answer:'1544 Kbit/sec',look:'Run <code>show interfaces serial 0/0/0</code> on R1 and find BW.',why:'Bandwidth (BW) is on the line with MTU and DLY, in Kbit/sec.'},
    {text:'What is the MAC address of R1’s GigabitEthernet 0/0 interface?',check:macOK,answer:I.macOf(R1,'GigabitEthernet0/0'),look:'Run <code>show interfaces gigabitethernet 0/0</code> on R1. Find “address is” on the hardware line.',why:'Serial links have no MAC address; Ethernet interfaces do. It’s on the “Hardware is … address is” line, in Cisco’s xxxx.xxxx.xxxx format.'},
    {text:'What bandwidth (BW) does R1 report for GigabitEthernet 0/0, in Kbit/sec?',check:v=>/^\s*1\s*,?\s*000\s*,?\s*000\s*(k|kb|kbit|kbps|kbit\/sec)?\s*$/i.test(v)||/^\s*1\s*(g|gb|gbps|gbit)\s*$/i.test(v),answer:'1000000 Kbit/sec',look:'Run <code>show interfaces gigabitethernet 0/0</code> on R1 and find BW.',why:'BW is shown in Kbit/sec, on the line with MTU and DLY. How many Kbit are in a gigabit?'},
    {text:'Which command displays a brief summary of the interfaces, their status, and their IP addresses?',check:cmd('show ip int brief'),answer:'show ip interface brief',why:'It’s the one-line-per-interface view: <code>show ip interface</code> plus one more word.'},
    {text:'How many serial interfaces does each router have?',check:num(()=>Object.keys(R1.cfg.ifaces).filter(n=>n.startsWith('Serial')).length),answer:'2',look:'Run <code>show ip interface brief</code> and count the rows that begin with Serial.',why:'Each line of the brief output is one interface; Serial ones start with “Serial”.'},
    {text:'How many GigabitEthernet interfaces does each router have?',check:num(()=>Object.keys(R1.cfg.ifaces).filter(n=>n.startsWith('Gigabit')).length),answer:'2',look:'Run <code>show ip interface brief</code> and count the rows that begin with GigabitEthernet.',why:'Each row represents one interface. Count all GigabitEthernet rows, including unassigned or down interfaces.'},
    {text:'What command displays the contents of the routing table?',check:cmd('show ip route'),answer:'show ip route',why:'It’s a <code>show ip</code> command.'},
    {text:'How many connected routes (code C) does R1 have right now?',check:num(()=>Cn(R1)),get answer(){return String(Cn(R1));},look:'Run <code>show ip route</code> on R1. Count the routes whose code is C.',why:'Count entries marked C in R1’s current routing table. An interface contributes a connected route when it has an IPv4 address and is up/up.'},
    {text:'What does a router do with a packet when it has no matching route and no default route?',options:['It floods it out every interface','It sends it back to the source','It drops the packet','It broadcasts an ARP request for it'],check:v=>v==='It drops the packet',answer:'It drops the packet (no route and no default route)',why:'With no matching route and no default route, the router has nowhere to send it.'},
    {text:'After configuring the LANs, how many interfaces on R1 have an IPv4 address and show up/up?',check:num(()=>upN(R1)),get answer(){return String(upN(R1));},look:'Run <code>show ip interface brief</code> on R1. Look for rows with an IPv4 address and both Status and Protocol up.',why:'Count the lines with an address and up/up in both columns.'},
    {text:'Name one interface setting that show ip interface brief leaves out.',check:v=>/mask|prefix|description/i.test(v),answer:'The subnet mask (and the description)',why:'Brief output shows the address, but not how big the network is, or what the interface is for.'},
    {text:'Which IOS command shows the subnet mask for an interface?',check:v=>cmd('show run')(v)||cmd('show interfaces')(v)||/^\s*sh\w*\s+(run|interfaces?)\b/i.test(String(v).trim().replace(/^R\d[>#]\s*/i,'')),answer:'show running-config, or show interfaces',why:'Use the full running configuration or the detailed interface output.'},
    {text:'After configuring: how many connected (C) routes does each router have?',check:num(()=>Cn(R1)),get answer(){return String(Cn(R1));},look:'Run <code>show ip route</code> on either router and count the routes marked C.',why:'One C route per configured, up interface: the serial link plus the LANs.'},
    {text:'After configuring: how many OSPF (O) routes does each router have?',check:num(()=>On(R1)),get answer(){return String(On(R1));},look:'Run <code>show ip route</code> on either router and count the routes marked O.',why:'OSPF teaches each router the other router’s LANs.'},
    {text:'How many networks are in the topology? Add the LANs and the WAN link.',check:num(()=>5),answer:'5 (4 LANs and 1 WAN)',why:'Count the networks: each router LAN, plus the serial link between them.'},
  ];
  return {net,tabs:['R1','R2','PC1'],
    intro:'The Cisco Packet Tracer lab 10.3.4. Use show commands to read R1 and R2, then address and describe their four LAN interfaces from the Addressing Table, save, and check that every network shows up in the routing tables. The serial link and OSPF are already set up; the switches aren’t configured, so you can’t ping them.',
    given:[['Console password','cisco'],['Enable secret','class']],
    params:P,table:[['R1','G0/0',`${L1}.1`,'255.255.255.0','N/A'],['R1','G0/1',`${L2}.1`,'255.255.255.0','N/A'],['R1','S0/0/0 (DCE)',W1,'255.255.255.252','N/A'],
      ['R2','G0/0',`${L3}.1`,'255.255.255.0','N/A'],['R2','G0/1',`${L4}.1`,'255.255.255.0','N/A'],['R2','S0/0/0',W2,'255.255.255.252','N/A'],
      ...pcs.map(([n,a,g])=>[n,'NIC',a,'255.255.255.0',g])],tableHead:['Device','Interface','IP address','Subnet mask','Default gateway'],goals,questions};
}
const C={DRILLS,IDNAME,TASKS,CHEAT,scenario,vlsmScenario,subnetTask,connectRouter,finalTask,finalParams,sicTask,sicParams,x6,pick,R,navTo,showMe,helpSteps};
if(typeof module!=='undefined'&&module.exports)module.exports=C;else root.CS=C;
})(typeof window!=='undefined'?window:globalThis);
