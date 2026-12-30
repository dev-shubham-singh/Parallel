"""End-to-end check on an iPhone 16 sized viewport. Run `npm run preview` first."""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
B = 'http://localhost:4173/'
out = pathlib.Path('/tmp/shots'); out.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required','--no-sandbox'])
        ctx = await br.new_context(viewport={'width':393,'height':852}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
        pg = await ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        async def shot(name, route=None, full=False):
            if route is not None: await pg.goto(B + '#' + route)
            await pg.wait_for_timeout(900)
            w = await pg.evaluate('document.documentElement.scrollWidth')
            if w > 393: errors.append(f'horizontal overflow on {name}: {w}')
            await pg.screenshot(path=str(out/f'{name}.png'), full_page=full)
        await shot('home','/'); await shot('home_full', full=True)
        await shot('practices','/practices'); await shot('setup','/practice/pure', True)
        await shot('meditate','/meditate'); await shot('builder','/builder', True); await shot('program','/program'); await shot('settings','/settings')
        # play a PURE session
        await pg.goto(B+'#/practice/pure'); await pg.get_by_role('button', name='Start 20 minute session').click()
        await pg.wait_for_timeout(5000); await shot('player')
        st = await pg.evaluate("document.querySelector('.ring-in').innerText"); print('ring:', st.replace('\n',' | '))
        await pg.get_by_role('button', name='Go to Enter the new viewpoint').click(); await pg.wait_for_timeout(2500); await shot('player_embody')
        await pg.get_by_role('button', name='Forward 15 seconds').click()
        await pg.get_by_role('button', name='Sound', exact=True).click(); await shot('sheet')
        await pg.get_by_role('button', name='Apply').click(); await pg.wait_for_timeout(2500)
        print('after apply:', (await pg.evaluate("document.querySelector('.ring-in').innerText")).replace('\n',' | '))
        await pg.get_by_role('button', name='Grounding').click(); await shot('grounding')
        await pg.get_by_role('button', name='I feel settled. Resume').click(); await pg.wait_for_timeout(1500)
        print('resumed, pause button:', await pg.get_by_role('button', name='Pause').count())
        await pg.get_by_role('button', name='Go to Rest in fulfillment, then return').click(); await pg.wait_for_timeout(1000)
        await pg.get_by_role('button', name='Exit session').click(); await pg.wait_for_timeout(800)
        # journal
        await pg.goto(B+'#/journal/new'); await pg.get_by_label('Title').fill('My Confident Self')
        await pg.get_by_role('radio', name='Calm').click(); await pg.get_by_label('What did you feel?').fill('Steady and clear.')
        await pg.get_by_role('button', name='Save reflection').click(); await shot('journal')
        await pg.reload(); await pg.wait_for_timeout(900); print('entry persisted:', await pg.get_by_text('My Confident Self').count())
        await shot('selves','/selves'); await pg.get_by_role('button', name='+ My Peaceful Self').click(); await pg.get_by_role('button', name='Save', exact=True).click(); await shot('self')
        await pg.goto(B+'#/builder'); await pg.get_by_label('Name').fill('Evening calm'); await pg.get_by_role('button', name='Save journey').click()
        await shot('meditate2','/meditate'); await shot('progress','/progress'); await shot('belief','/belief')
        await pg.goto(B+'#/settings')
        async with pg.expect_download() as dl: await pg.get_by_role('button', name='Export backup (JSON)').click()
        print('backup:', (await (await dl.value).path()).stat().st_size, 'bytes')
        # short session runs to completion and opens the reflection page
        await pg.goto(B+'#/practice/zero'); await pg.get_by_role('radio', name='5 min', exact=True).click(); await pg.get_by_role('button', name='Start 5 minute session').click()
        await pg.wait_for_timeout(3000); await pg.get_by_role('button', name='Go to Return gently').click()
        for _ in range(3): await pg.get_by_role('button', name='Forward 15 seconds').click()
        for _ in range(60):
            if 'journal/new' in pg.url: break
            await pg.wait_for_timeout(1000)
        print('completion ->', pg.url.split('#')[1][:40])
        # offline
        await pg.goto(B); await pg.wait_for_timeout(2500); await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(1500)
        print('offline title:', await pg.locator('.logo').count())
        errs = [e for e in errors]; print('errors:', errs[:8])
        await br.close()
asyncio.run(main())
