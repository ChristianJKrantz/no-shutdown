"""Browser tests for the 17.8.2 Skills Integration Challenge (python3 tests/test_sic.py): Part 1 in the Labs tab, the hand-off
to Part 2, the PCs' link-local and DNS fields, the Web Browser, SSH as a privilege 15 user, and the phone layout."""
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
def goal(pg, pat): return pg.evaluate(f"NS.Tasks.t.goals.find(g=>/{pat}/.test(g.text)).check(NS.Tasks.t.net)")

with sync_playwright() as pw:
    b = pw.chromium.launch(**({'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {})); errs = []
    def page(w=1300, h=900, **kw):
        pg = b.new_page(viewport={'width': w, 'height': h}, **kw); pg.on('pageerror', lambda e: errs.append(str(e))); return pg

    print('Part 1')
    pg = page(); pg.goto(URL + '?sic=192.168.0.0&hosts=100,50,25,25'); pg.wait_for_timeout(300)
    ok(pg.evaluate("NS.Lab.kind") == 'sic', 'a ?sic= link opens the Skills Integration Challenge')
    ok('Skills Integration Challenge' in pg.text_content('.lab-title'), 'the lab is titled for 17.8.2')
    n = pg.evaluate("NS.Lab.q.fields.length")
    pg.fill('#labIn', '0/24'); pg.click('#labQ button:has-text("Check")'); pg.wait_for_timeout(20)
    ok('wastes' in pg.text_content('#labQ .lab-fb'), 'a /24 for Staff is called wasteful')
    for i in range(n):
        f = pg.evaluate(f"(()=>{{const f=NS.Lab.q.fields[{i}];return {{t:f.type,v:NS.LAB.show(f),pre:f.pre||''}};}})()")
        if f['t'] == 'choice': pg.locator('.lab-picks button[data-v="%s"]' % f['v']).click()
        else: pg.fill('#labIn', f['v'][len(f['pre']):] if f['pre'] and f['v'].startswith(f['pre']) else f['v'])
        pg.click('#labQ button:has-text("Check")'); pg.wait_for_timeout(10)
    ok(pg.locator('#labQ .done-banner').count() == 1, f'all {n} Part 1 answers are accepted')
    sol = pg.text_content('#labQ .lab-sol')
    ok('192.168.0.224/27' in sol and '192.168.0.194' in sol, 'the worked answer has the Guest subnet and S3’s address')
    pg.click('#labQ button:has-text("Part 2")'); pg.wait_for_timeout(300)
    ok('task=skills-challenge' in pg.url and 'sic=192.168.0.0' in pg.url, 'Part 2 opens with the same network')

    print('Part 2')
    tabs = pg.locator('.tmain .dtabs[role=tablist] button').all_text_contents()
    ok(tabs == ['R1', 'S1', 'S2', 'S3', 'Staff', 'Sales', 'IT'], f'a tab for every device you configure ({tabs})')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("Staff")'); pg.wait_for_timeout(50)
    ok(pg.input_value('#Staff-dns') == '64.100.0.2', 'the PC already points at the DNS server')
    pg.fill('#Staff-ip', '192.168.0.126'); pg.fill('#Staff-mask', '255.255.255.128'); pg.fill('#Staff-gw', '192.168.0.1')
    pg.fill('#Staff-ip6', '2001:db8:acad::2'); pg.fill('#Staff-gw6', 'fe80::1'); pg.wait_for_timeout(30)
    ok(not goal(pg, '^Staff:'), 'the PC goal waits for the link-local address')
    pg.fill('#Staff-ll6', 'FE80::2'); pg.wait_for_timeout(30)
    ok(goal(pg, '^Staff:'), 'with the link-local address the PC goal ticks')
    pg.click('.pcpanel:visible button:has-text("Web Browser")'); pg.fill('.pcpanel:visible .webform input', 'www.cisco.srv'); pg.click('.pcpanel:visible .webform button:has-text("Go")')
    ok('Host Name Unresolved' in pg.text_content('.pcpanel:visible .webpage'), 'before R1 is set up, the name can’t be resolved')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("R1")')
    for c in ['enable', 'conf t', 'interface g0/0', 'ip address 192.168.0.1 255.255.255.128', 'ipv6 address 2001:db8:acad::1/64', 'ipv6 address fe80::1 link-local', 'no shutdown', 'end']: cmd(pg, c)
    pg.click('.tmain .dtabs[role=tablist] button:has-text("Staff")'); pg.click('.pcpanel:visible button:has-text("Web Browser")')
    for u in ['www.cisco.srv', 'www.cisco6.srv']:
        pg.fill('.pcpanel:visible .webform input', u); pg.press('.pcpanel:visible .webform input', 'Enter'); pg.wait_for_timeout(30)
    ok('over IPv6' in pg.text_content('.pcpanel:visible .webpage'), 'www.cisco6.srv opens over IPv6')
    ok(goal(pg, 'from Staff, open www'), 'both sites tick the Web Browser goal')

    print('SSH as Admin1')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("R1")')
    for c in ['conf t', 'hostname R1', 'ip domain-name CCNA-lab.com', 'crypto key generate rsa', '1024', 'username Admin1 privilege 15 secret Admin1pa55', 'line vty 0 4', 'transport input ssh', 'login local', 'end']: cmd(pg, c)
    ok(goal(pg, 'user Admin1'), 'the privilege 15 user goal ticks')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("Staff")'); pg.click('.pcpanel:visible button:has-text("Command Prompt")')
    cmd(pg, 'ssh -l Admin1 192.168.0.1'); cmd(pg, 'Admin1pa55')
    ok(goal(pg, 'SSH to R1'), 'SSH from Staff as Admin1 ticks')
    pg.click('.tmain .dtabs[role=tablist] button:has-text("R1")')
    pg.click('#showBtn'); pg.wait_for_timeout(30); hs = pg.text_content('#showme')
    ok(len(hs) > 20, 'help works on the next goal')

    print('Phone')
    m = page(360, 800, is_mobile=True, has_touch=True); m.goto(URL + '?task=skills-challenge'); m.wait_for_timeout(300)
    m.click('.tmain .dtabs[role=tablist] button:has-text("IT")'); m.wait_for_timeout(50)
    w = m.evaluate("document.documentElement.scrollWidth"); ok(w <= 360, f'Part 2 with the IPv6 form fits a 360px phone ({w}px)')
    m.click('.pcpanel:visible button:has-text("Web Browser")'); m.wait_for_timeout(50)
    w = m.evaluate("document.documentElement.scrollWidth"); ok(w <= 360, f'the Web Browser fits a 360px phone ({w}px)')
    m.goto(URL + '?sic=192.168.0.0&hosts=100,50,25,25'); m.wait_for_timeout(300)
    w = m.evaluate("document.documentElement.scrollWidth"); ok(w <= 360, f'Part 1 fits a 360px phone ({w}px)')
    ok(not errs, f'no page errors {errs}')
print(f'\n{"all passed" if not fails else str(len(fails))+" failed"}'); sys.exit(1 if fails else 0)
