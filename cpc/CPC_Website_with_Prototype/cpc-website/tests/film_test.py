"""Verify animation timing, pause, end state and route cleanup in Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='no-preference')
    page.clock.install()
    page.set_content((root/'index.html').read_text())
    page.locator('#twin-animation').scroll_into_view_if_needed()
    page.locator('[data-replay-animation]').click()
    assert page.locator('#film-count').text_content() == 'Scene 1 of 5'
    for i in range(2,6):
        page.clock.run_for(6000)
        assert page.locator('#film-count').text_content() == f'Scene {i} of 5'
        print(f'PASS: timed chapter {i}')
    page.clock.run_for(6000)
    assert page.locator('[data-film-toggle]').inner_text() == 'Play'
    assert page.locator('#film-count').text_content() == 'Scene 5 of 5'
    print('PASS: film stops at final frame after 30 seconds')
    page.locator('[data-replay-animation]').click()
    page.locator('[data-film-toggle]').click()
    page.clock.run_for(12000)
    assert page.locator('#film-count').text_content() == 'Scene 1 of 5'
    print('PASS: pause freezes chapter')
    page.locator('[data-film-toggle]').click()
    page.locator('nav [data-route="workflow"]').click()
    page.clock.run_for(12000)
    assert page.locator('#film-stage').count()==0
    print('PASS: leaving homepage stops animation')
    browser.close()
