"""Durusi UI checks with fake data and no external network."""
import asyncio, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
URL='http://127.0.0.1:8765/'
OUT=ROOT/'tests'/'out'
async def main():
    async with async_playwright() as p:
        for engine in (p.chromium,p.webkit):
            browser=await engine.launch()
            for width,height in [(320,640),(390,844),(768,1024),(1024,768),(1440,900)]:
                context=await browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce',service_workers='block')
                async def route(r):
                    if r.request.url.startswith(URL): await r.continue_()
                    else: await r.abort()
                await context.route('**/*',route)
                await context.add_init_script("localStorage.setItem('durusi_v1',JSON.stringify({name:'طالب تجريبي',grade:8,done:{},marks:{},last:null,teacher:false,custom:{},teachers:{},schedule:[],skin:'gold'}))")
                pg=await context.new_page()
                errors=[]
                pg.on('pageerror',lambda err:errors.append(str(err)))
                await pg.goto(URL)
                await pg.locator('[data-act=subj]').first.wait_for()
                assert await pg.locator('.journey-meter').count()==1
                assert await pg.locator('html').get_attribute('data-skin')=='pro'
                assert await pg.locator('#nav button').count()==6
                assert await pg.evaluate("JSON.parse(localStorage.getItem('durusi_v1')).previousSkin==='gold'")
                assert await pg.locator('.library-row').count()>0
                await pg.evaluate("S.schedule=[{day:new Date().getDay(),time:'16:00',subj:'math',note:'موعد اليوم'},{day:(new Date().getDay()+1)%7,time:'17:00',subj:'math',note:'موعد الغد'}];render()")
                assert await pg.locator('.day-stop').count()==1
                assert await pg.locator('.day-stop').filter(has_text='موعد اليوم').count()==1
                await pg.locator('#nav [data-act=nav][data-v=subjects]').click()
                assert await pg.locator('.library-heading').count()==1
                await pg.locator('[data-act=subj][data-s=math]').click()
                assert await pg.locator('.route-unit').count()>0
                await pg.locator('.uhead').first.click()
                await pg.locator('.lesson').first.click()
                assert await pg.locator('.study-stage').count()==1
                await pg.locator('#lessonNote').fill('ملاحظتي التجريبية')
                await pg.locator('#lessonNoteForm button').click()
                assert await pg.evaluate("Object.values(JSON.parse(localStorage.getItem('durusi_v1')).studyNotes).includes('ملاحظتي التجريبية')")
                await pg.locator('[data-act=mark]').click()
                await pg.locator('#nav [data-v=library]').click()
                await pg.locator('[data-act=libraryFilter][data-v=saved]').click()
                assert await pg.locator('.resource-row').count()==1
                await pg.locator('.resource-row').click()
                assert await pg.locator('#lessonNote').input_value()=='ملاحظتي التجريبية'
                await pg.locator('[data-act=toSubj]').click()
                await pg.locator('[data-act=quiz]').click()
                assert await pg.locator('.training-steps').count()==1
                await pg.locator('[data-act=qpick]').first.click()
                assert await pg.locator('[data-act=qpick]:disabled').count()>0
                await pg.locator('[data-act=qnext]').click()
                await pg.locator('.veil').click(position={'x':5,'y':5})
                await pg.locator('#nav [data-v=tests]').click()
                await pg.locator('[data-act=startPractice][data-s=math]').click()
                while await pg.locator('[data-act=qpick]').count():
                    await pg.locator('[data-act=qpick]').first.click()
                    await pg.locator('[data-act=qnext]').click()
                await pg.locator('[data-act=trainingExit]').click()
                assert await pg.locator('.practice-record').count()==1
                assert await pg.evaluate("JSON.parse(localStorage.getItem('durusi_v1')).practiceLog.length===1")
                await pg.locator('#nav [data-act=nav][data-v=schedule]').click()
                assert await pg.locator('.week-day').count()==7
                assert await pg.locator('.week-today .week-stop').count()==1
                await pg.locator('.week-today .week-add').click()
                assert int(await pg.locator('#sd').input_value())==await pg.evaluate("new Date().getDay()")
                await pg.locator('#sn').fill('موعد إضافي')
                await pg.locator('#sf button').click()
                assert await pg.locator('.week-today .week-stop').count()==2
                await pg.locator('.week-today .week-stop').filter(has_text='موعد إضافي').locator('[data-act=delSlot]').click()
                await pg.locator('.week-today .week-stop').filter(has_text='موعد إضافي').locator('[data-act=delSlot]').click()
                assert await pg.locator('.week-today .week-stop').count()==1
                assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                await pg.screenshot(path=str(OUT/f'{engine.name}-{width}-schedule.png'),full_page=True)
                await pg.locator('#nav [data-act=nav][data-v=home]').click()
                for skin in ('pro','pro-night','gold','ocean','aurora','royal','sunset'):
                    await pg.evaluate("(skin)=>{S.skin=skin;applySkin();render()}",skin)
                    assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(engine.name,width,skin,'home')
                await pg.evaluate("S.skin='pro';applySkin();render()")
                await pg.screenshot(path=str(OUT/f'{engine.name}-{width}-student.png'),full_page=True)
                await pg.locator('[data-act=nav][data-v=account]').click()
                assert await pg.locator('[data-act=studio]').count()==0
                assert await pg.locator('.profile-ledger').count()==1
                assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                await pg.evaluate("S.teacher=true;render()")
                await pg.locator('[data-act=studio]').click()
                await pg.locator('.studio-kpis').wait_for()
                assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(engine.name,width,'studio')
                await pg.screenshot(path=str(OUT/f'{engine.name}-{width}-studio.png'),full_page=True)
                await pg.locator('[data-act=studioSem][data-v="2"]').click()
                await pg.locator('[data-act=studioSubj][data-s=math]').click()
                assert await pg.locator('[data-act=sem][data-v="2"]').get_attribute('aria-selected')=='true'
                await pg.locator('[data-act=addU]').click()
                await pg.locator('#ut').fill('وحدة تجريبية')
                await pg.locator('#uf button').click()
                await pg.locator('[data-act=addL]').click()
                await pg.locator('#lt').fill('درس تجريبي')
                await pg.locator('#lf button').click()
                await pg.locator('[data-act=lesson]').filter(has_text='درس تجريبي').click()
                await pg.locator('[data-act=done]').click()
                assert await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('durusi_v1')).done).length===1")
                await pg.locator('[data-act=toSubj]').click()
                await pg.locator('[data-act=back]').click()
                assert await pg.locator('.studio-kpis').count()==1

                await pg.locator('#nav [data-v=account]').click()
                assert await pg.locator('[data-act=cloudLogout]').is_visible()
                assert '1.4.0' in await pg.locator('#app').inner_text()
                await pg.locator('a[href="cloud-account.html"]').click()
                await pg.locator('#cloud-login').wait_for()
                await pg.wait_for_function("document.getElementById('status').dataset.error==='true'")
                assert await pg.locator('#email').is_disabled()
                assert await pg.locator('#password').is_disabled()
                assert await pg.locator('#login').is_disabled()
                assert await pg.locator('#reset-password').is_disabled()
                assert await pg.locator('#password').input_value()==''
                assert await pg.locator('#signed-in').is_hidden()
                assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                assert not errors, errors
                await context.close()
            await browser.close()
if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1','--directory','www'],cwd=ROOT)
    try:
        time.sleep(1)
        asyncio.run(main())
    finally:
        server.terminate()
        server.wait()
