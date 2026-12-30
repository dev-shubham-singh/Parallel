"""Deep Inner Dialogue checks on an iPhone 16 sized viewport: python tools/e2e_deep.py http://localhost:4173/"""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
B = sys.argv[1]; out = pathlib.Path('/tmp/shots'); out.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required','--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
        ctx = await br.new_context(viewport={'width':393,'height':852}, device_scale_factor=2, is_mobile=True, has_touch=True, permissions=['microphone'])
        pg = await ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        ev = pg.evaluate
        async def shot(n, full=False):
            await pg.wait_for_timeout(900)
            w = await ev('document.documentElement.scrollWidth')
            if w > 393: errors.append(f'overflow {n} {w}')
            await pg.screenshot(path=str(out/f'{n}.png'), full_page=full)
        ring = lambda: pg.locator('.ring-in').inner_text()
        await pg.goto(B); await shot('d_home', True)
        first = await pg.locator('.journey strong').inner_text()
        await pg.get_by_role('button', name='Shuffle Again').click(); second = await pg.locator('.journey strong').inner_text()
        print('shuffle again:', first, '->', second)
        await pg.get_by_role('radio', name='Hinglish').click(); await pg.reload(); await pg.wait_for_timeout(700)
        print('language persisted:', await pg.get_by_role('radio', name='Hinglish').get_attribute('aria-checked'))
        await pg.get_by_role('button', name='Surprise Me').click(); await pg.wait_for_timeout(6000); await shot('d_player')
        print('player:', await pg.locator('h1').inner_text(), '|', await pg.locator('.player-top .kicker').inner_text(), '|', (await ring()).replace('\n', ' '))
        print('caption:', await pg.locator('.instruction p').inner_text())
        await pg.get_by_role('button', name='Visuals off').click(); await shot('d_dark'); await pg.get_by_role('button', name='Show visuals').click()
        await pg.locator('.pickers select').first.select_option('en'); await pg.wait_for_timeout(4000)
        print('switched:', await pg.locator('.player-top .kicker').inner_text(), '| notice:', await pg.locator('.note').all_inner_texts())
        for _ in range(3): await pg.get_by_role('button', name='Forward 15 seconds').click()
        await pg.wait_for_timeout(2000); await pg.get_by_role('button', name='Exit session').click()
        await pg.wait_for_timeout(800)
        print('resume row:', await pg.get_by_text('resume at').count())
        print('last played:', await ev("JSON.parse(localStorage['is.shuffle']).last"))
        await pg.goto(B+'#/deep'); await shot('d_library', True); print('cards:', await pg.locator('.deep-item').count())
        await pg.goto(B+'#/deep/d08'); await shot('d_setup', True)
        await pg.goto(B+'#/inner'); await pg.get_by_role('radio', name='Write my own question').click()
        await pg.get_by_label('Your question').fill('What should I let go of?'); await shot('d_inner', True)
        await pg.get_by_role('radio', name='English').click(); await pg.get_by_role('button', name='Begin').click(); await pg.wait_for_timeout(4000)
        await pg.get_by_role('button', name='Go to The Question').click(); await pg.wait_for_timeout(1500); await shot('d_inner_player')
        print('question shown:', await pg.locator('.intention').all_inner_texts(), (await ring()).replace('\n', ' '))
        await pg.get_by_role('button', name='Go to Return').click()
        await ev("(()=>{const o=HTMLMediaElement.prototype;})()")
        for _ in range(8):
            if 'journal/new' in pg.url: break
            await pg.get_by_role('button', name='Forward 15 seconds').click(timeout=2000); await pg.wait_for_timeout(300)
        for _ in range(60):
            if 'journal/new' in pg.url: break
            await pg.wait_for_timeout(1000)
        print('completion ->', 'journal/new' in pg.url)
        await pg.get_by_role('radio', name='Very').click(); await pg.get_by_label('What answer or insight emerged?').fill('Rest is allowed.')
        await pg.get_by_role('button', name='Record a voice note').click(); await pg.wait_for_timeout(1500); await pg.get_by_role('button', name='Stop recording').click()
        await pg.wait_for_timeout(1000); print('voice note player:', await pg.locator('audio[controls]').count()); await shot('d_reflect', True)
        await pg.get_by_role('button', name='Save reflection').click(); await pg.wait_for_timeout(600); await pg.reload(); await pg.wait_for_timeout(900)
        await pg.get_by_role('radio', name='Inner Dialogue').click(); print('entry persisted:', await pg.get_by_text('What should I let go of?').count())
        await pg.goto(B+'#/settings'); await shot('d_settings', True)
        print('errors:', errors[:8]); await br.close()
asyncio.run(main())
