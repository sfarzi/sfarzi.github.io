"""Public-first website regression tests. Run after python build.py.
Requires Playwright and Chromium (CHROMIUM_PATH can override default).
Tests use real browser DOM interactions against the standalone HTML, offline.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
results=[]; errors=[]
def check(name,condition):
    assert condition,name
    results.append('PASS: '+name)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append('Network: '+r.url) if r.url.startswith(('http://','https://')) else None)
    page.set_content((ROOT/'index.html').read_text())
    def route(s):
        page.evaluate('(s)=>{location.hash=s}',s);page.wait_for_timeout(70)
    def click(sel):
        page.locator(sel).first.click();page.wait_for_timeout(70)
    def shot(name,full=False):
        if os.environ.get('CPC_SCREENSHOTS'):
            page.evaluate('window.scrollTo(0,0)');page.mouse.move(0,0);page.wait_for_timeout(100);page.screenshot(path=str(ROOT.parent.parent/('cpc-v3-'+name+'.png')),full_page=full)
    route('home')
    check('Homepage headline',page.get_by_role('heading',name='Can digital twins be trusted to predict what might have happened?').is_visible())
    check('No default status ribbon',page.locator('.status').count()==0)
    check('Three purpose icons',page.locator('.purpose-card').count()==3)
    check('Three outcome branches',page.locator('.outcome').count()==3)
    check('Homepage animation',page.locator('#twin-animation').is_visible())
    click('[data-replay-animation]');shot('home',True)
    check('Digital twin explained first',page.locator('#film-title').inner_text()=='Meet the digital twin')
    for i,title in enumerate(['Meet the digital twin','A treatment decision','The factual world','The counterfactual world','How much can we trust the prediction?']):
        click(f'[data-film-scene="{i}"]');check('Animation scene '+str(i+1),page.locator('#film-title').inner_text()==title)
        if i==3:shot('animation')
    click('[data-replay-animation]');check('Replay returns to first scene',page.locator('#film-count').text_content()=='Scene 1 of 5')
    click('[data-film-toggle]');check('Play is controllable',page.locator('[data-film-toggle]').inner_text()=='Pause');click('[data-film-toggle]');check('Pause stops film',page.locator('[data-film-toggle]').inner_text()=='Play')
    for r in ['why','claims','realities','workflow']:
        route(r);check(r+' defaults to overview, no technical pane',page.locator('#detail,.formula,.ledger,.depths').count()==0)
        check(r+' has no persistent depth selector',page.locator('.depths').count()==0)
    route('why');click('.problem[data-node="factual-path"]');check('Factual path opens',page.locator('#detail-title').inner_text()=='Factual path');click('[data-depth="1"]');check('Deeper explanation opens',page.locator('#detail .source').is_visible());click('[data-depth="2"]');click('[data-depth="3"]');check('Formal factual path',page.locator('.formula').is_visible())
    route('claims');check('Five family tiles only',page.locator('.family-tile').count()==5 and page.locator('.family-claims').count()==0);shot('claims')
    for i,n in enumerate([2,2,1,3,1]):
        route('claims');click(f'[data-node="family-{i}"]');check(f'Family {i+1} opens {n} claims',page.locator('.family-claims button').count()==n)
    route('claims?node=family-2');click('[data-node="CC-ITE"]');click('[data-depth="1"]');click('[data-depth="2"]');check('ITE requirement', 'Mandatory for this claim class' in page.locator('#detail').inner_text());click('[data-claim="CC-ITE"]');check('Claim lens state', 'claim=CC-ITE' in page.url)
    route('realities');check('Three circles only at overview',page.locator('.reality').count()==3 and page.locator('#standard-list').count()==0);shot('realities')
    click('.reality.observed');check('Observed opens without technical standards',page.locator('#detail-title').inner_text()=='Observed Reality' and page.locator('#standard-list').count()==0)
    click('[data-depth="1"]');click('[data-depth="2"]');check('Observed qualification wall',page.locator('#standard-list button').count()==12);page.locator('#high-only').check();check('High-risk filter',page.locator('#standard-list button').count()==9);page.locator('#standard-search').fill('Temporal');check('Search filter',page.locator('#standard-list button').count()==1);click('#standard-list button');check('Nested standard',page.locator('#detail-title').inner_text()=='Temporal validity');page.go_back();page.wait_for_timeout(100);check('Browser back restores filter',page.locator('#standard-search').input_value()=='Temporal');page.locator('#standard-search').fill('');page.locator('#high-only').uncheck()
    for reality,count in [('observed',12),('virtual',12),('knowledge',11)]:
        route(f'realities?node={reality}&depth=2');check(f'{reality} {count} standards',page.locator('#standard-list button').count()==count)
        for i in range(count):
            route(f'realities?node={reality}-standard-{i}&depth=2');check(f'{reality} standard {i+1}', 'Required evidence' in page.locator('#detail').inner_text() and 'Failure consequence' in page.locator('#detail').inner_text())
    for c in ['CC-O','CC-T','CC-ATE','CC-CATE','CC-ITE','CC-STR','CC-PS','CC-ATTR','CC-V']:
        route(f'claims?node={c}&depth=3');check('Formal claim '+c,c in page.locator('#detail-title').inner_text() and page.locator('.formula').is_visible())
    for i in range(1,7):
        route(f'claims?node=assumption-A{i}&depth=3');check(f'Formal assumption A{i}',page.locator('.formula').is_visible())
    route('workflow');check('Six stages',page.locator('.stage-band').count()==6);shot('workflow')
    for id,title in [('pass','Pass'),('fail','Fail'),('indeterminate','Indeterminate')]:
        route('workflow');click(f'[data-node="outcome-{id}"]');check('Direct '+title+' explanation',page.locator('#detail-title').inner_text()==title)
        if id=='indeterminate':
            check('All five reasons on workflow page',page.locator('.reason-entry').count()==5)
            for row in page.locator('.reason-entry summary').all():row.click()
            check('Reason explanations expand',page.locator('.reason-entry[open]').count()==5);shot('reasons',True)
    for stage in ['registration','factual','plausibility','falsification','audit','decision']:
        route('workflow?node='+stage+'&depth=3');check('Formal stage '+stage,page.locator('.formula').is_visible())
    route('workflow?node=registration&depth=1');click('[data-node="claim-spec"]');check('Child stage navigation',page.locator('#detail-title').inner_text()=='Claim specification')
    route('workflow?node=decision');check('Decision ledger hidden at Level 1',page.locator('[data-grade]').count()==0)
    route('workflow?node=decision&depth=2&claim=CC-ITE');check('ITE ledger includes Virtual',page.locator('[data-grade="Virtual"]').is_visible())
    for sel in page.locator('[data-grade]').all():sel.select_option('P')
    check('All P → Pass','Pass (conditional)' in page.locator('.verdict').inner_text());page.locator('[data-grade="Factual"]').select_option('F');check('Fail overrides','Fail' in page.locator('.verdict h2').inner_text());page.locator('[data-grade="Factual"]').select_option('I');check('Unresolved → Indeterminate','Indeterminate' in page.locator('.verdict h2').inner_text())
    route('example');check('Example starts with one question',page.locator('.example-story h2').inner_text()=='The question');check('Example first view no scenario options or calculation',page.locator('.scenario-tabs,.example-detail,.comparison-simple').count()==0);shot('example')
    check('Example shows all six CPC stages',page.locator('.journey-band').count()==6);check('Registration highlighted', 'Registration' in page.locator('.journey-band.current').inner_text());click('[data-step="1"]');check('Next story stage',page.locator('.example-story h2').inner_text()=='Check what happened');click('[data-depth="1"]');check('Example details open',page.locator('.example-detail').is_visible());click('[data-step="2"]');check('New stage resets detail',page.locator('.example-detail').count()==0)
    for i in range(6):
        route(f'example?step={i}');check('Current example stage '+str(i+1),page.locator('.journey-band.current').count()==1 and page.locator('.journey-band.current .journey-number').inner_text()==str(i+1))
    for s,v in [('baseline','Pass'),('width','Indeterminate'),('assumption','Indeterminate'),('contradiction','Fail')]:
        route(f'example?scenario={s}&step=5');check('Replay '+s+' → '+v,v in page.locator('.example-story .verdict h2').inner_text())
        if s=='width':
            click('[data-depth="1"]');check('Separate width and exclusion tests','Not met' in page.locator('.example-detail').inner_text() and 'Yes' in page.locator('.example-detail').inner_text());shot('example-detail',True)
    route('foundations');check('Four foundations visual cards',page.locator('.public-foundations details').count()==4);check('Five reason tiles',page.locator('.reason-tile').count()==5)
    for width in [360,768,1440]:
        page.set_viewport_size({'width':width,'height':900})
        for r in ['home','why','claims','claims?node=CC-ITE&depth=3','realities','realities?node=observed&depth=2','workflow','workflow?node=decision&depth=2','example','example?scenario=width&step=5&depth=1','foundations']:
            route(r);check(f'{width}px no overflow: {r}',page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
        if width==360:route('home');shot('mobile',True)
    check('No runtime errors or network requests',not errors)
    browser.close()
print('\n'.join(results));print(f'\n{len(results)} browser checks passed.')
