"""Browser tests for the Final Skills Exam practice (python3 tests/test_final.py): Part 1 in the Labs tab, the hand-off
to Part 2, the PCs' IPv6 Configuration form, IPv6 pings and SSH from 124-1, and the phone layout."""
from playwright.sync_api import sync_playwright
import drills_default  # noqa: F401  (pages open on Drills, not the Path)
import os, sys
URL = os.environ.get('NS_URL', 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html')))
fails = []
def ok(c, msg):
    print(('  ok   ' if c else '  FAIL ') + msg)
    if not c: fails.append(msg)
T = 'input[aria-label="Command"]:visible'
def cmd(pg, c): pg.fill(T, c); pg.press(T, 'Enter'); pg.wait_for_timeout(20)

with sync_playwright() as pw:
    b = pw.chromium.launch(**({'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {})); errs = []
    def page(w=1300, h=900, **kw):
        pg = b.new_page(viewport={'width': w, 'height': h}, **kw); pg.on('pageerror', lambda e: errs.append(str(e))); return pg

    print('Part 1')
    pg = page(); pg.goto(URL + '?final=192.168.1.0&hosts=126,62'); pg.wait_for_timeout(300)
    ok(pg.evaluate("NS.Lab.kind") == 'final', 'a ?final= link opens the practice exam lab')
    ok('Final Skills Exam' in pg.text_content('.lab-title'), 'the lab is titled for the practice exam')
    n = pg.evaluate("NS.Lab.q.fields.length")
    # a wrong answer gets feedback and a hint, not the answer
    pg.fill('#labIn', '0/24'); pg.click('#labQ button:has-text("Check")'); pg.wait_for_timeout(20)
    fb = pg.text_content('#labQ .lab-fb')
    ok('wastes' in fb and '/25' not in fb.split('Hosts per prefix')[0].replace('/24', ''), 'a /24 is called wasteful without giving away /25')
    for i in range(n):
        f = pg.evaluate(f"(()=>{{const f=NS.Lab.q.fields[{i}];return {{t:f.type,v:NS.LAB.show(f),pre:f.pre||''}};}})()")
        if f['t'] == 'choice': pg.locator('.lab-picks button[data-v="%s"]' % f['v']).click()
        else: pg.fill('#labIn', f['v'][len(f['pre']):] if f['pre'] and f['v'].startswith(f['pre']) else f['v'])
        pg.click('#labQ button:has-text("Check")'); pg.wait_for_timeout(10)
    ok(pg.locator('#labQ .done-banner').count() == 1, f'all {n} Part 1 answers are accepted')
    sol = pg.text_content('#labQ .lab-sol')
    ok('192.168.1.128/26' in sol and '192.168.1.133' in sol and 'fe80::a' in sol, 'the worked answer has the subnets, the DNS server and the IPv6 gateways')
    pg.click('#labQ button:has-text("Part 2")'); pg.wait_for_timeout(300)
    ok('task=final-practice' in pg.url and 'final=192.168.1.0' in pg.url, 'Part 2 opens with the same network')

    print('Part 2')
    tabs = pg.locator('.tmain .dtabs[role=tablist] button').all_text_contents()
    ok(tabs == ['STCM', 'Lab-124', 'Lab-214', '124-1', '124-5', '214-1', 'DNS Server'], f'a tab for every device ({tabs})')
    cmd(pg, 'enable'); cmd(pg, 'configure terminal'); cmd(pg, 'ipv6 unicast-routing'); cmd(pg, 'interface g0/0')
    for c in ['ip address 192.168.1.126 255.255.255.128', 'ipv6 address 2001:db8:acad:a::1/64', 'ipv6 address fe80::a link-local', 'no shutdown']: cmd(pg, c)
    ok(pg.locator('#goals li.ok').count() == 2, 'IPv6 routing and G0/0 tick')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("124-1")'); pg.wait_for_timeout(50)
    pg.fill('#pc124-1-ip', '192.168.1.1'); pg.fill('#pc124-1-mask', '255.255.255.128'); pg.fill('#pc124-1-gw', '192.168.1.126')
    ok(pg.input_value('#pc124-1-p6') == '64', 'the IPv6 prefix length starts at 64')
    pg.fill('#pc124-1-ip6', '2001:DB8:ACAD:A::10'); pg.fill('#pc124-1-gw6', 'FE80::A'); pg.wait_for_timeout(50)
    ok(pg.locator('#goals li.ok').count() == 3, 'the IPv4 and IPv6 settings tick 124-1’s goal (any case)')
    pg.click('.pcpanel:visible button:has-text("Command Prompt")')
    cmd(pg, 'ping 192.168.1.126'); cmd(pg, 'ping fe80::a')
    out = pg.text_content('.pcpanel:visible')
    ok('Reply from FE80::A' in out, 'an IPv6 ping to the link-local gateway gets replies')
    ok(pg.locator('#goals li.ok').count() == 4, 'both pings tick the test goal')
    cmd(pg, 'ipconfig'); ok('2001:DB8:ACAD:A::10' in pg.text_content('.pcpanel:visible'), 'ipconfig shows the IPv6 address')
    # help on a later goal names the IPv6 command with placeholders
    pg.click('.tmain .dtabs[role=tablist] button:has-text("STCM")'); cmd(pg, 'end')
    pg.click('#showBtn'); pg.click('#showme button:has-text("Show the syntax")'); hs = pg.text_content('#showme')
    ok('<IPv6 address>/<prefix>' in hs and '<link-local address>' in hs, 'the syntax help uses IPv6 placeholders')

    print('SSH on Lab-124')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("Lab-124")'); pg.wait_for_timeout(50)
    for c in ['enable', 'conf t', 'hostname Lab-124', 'interface vlan 1', 'ip address 192.168.1.125 255.255.255.128', 'no shutdown', 'exit',
              'ip default-gateway 192.168.1.126', 'ip domain-name cisco.com', 'crypto key generate rsa', '1024', 'ip ssh version 2',
              'username sshadmin secret sshpassword', 'line vty 0 15', 'login local', 'transport input ssh', 'end']: cmd(pg, c)
    pg.click('.tmain .dtabs[role=tablist] button:has-text("124-1")'); pg.click('.pcpanel:visible button:has-text("Command Prompt")')
    cmd(pg, 'ssh -l sshadmin 192.168.1.125'); cmd(pg, 'sshpassword')
    ok(pg.evaluate("NS.Tasks.t.goals.find(g=>/SSH to Lab-124/.test(g.text)).check(NS.Tasks.t.net)"), 'SSH from 124-1 to the Lab-124 SVI ticks')

    print('Phone')
    m = page(360, 800, is_mobile=True, has_touch=True); m.goto(URL + '?task=final-practice'); m.wait_for_timeout(300)
    m.click('.tmain .dtabs[role=tablist] button:has-text("DNS Server")'); m.wait_for_timeout(50)
    w = m.evaluate("document.documentElement.scrollWidth"); ok(w <= 360, f'Part 2 with the IPv6 form fits a 360px phone ({w}px)')
    m.goto(URL + '?final=192.168.1.0&hosts=126,62'); m.wait_for_timeout(300)
    w = m.evaluate("document.documentElement.scrollWidth"); ok(w <= 360, f'Part 1 fits a 360px phone ({w}px)')
    ok(not errs, f'no page errors {errs}')
print(f'\n{"all passed" if not fails else str(len(fails))+" failed"}'); sys.exit(1 if fails else 0)
