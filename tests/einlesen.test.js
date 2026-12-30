// Prüft das Einlesen mit Vorschau. Alle Daten sind erfunden. Start: node tests/einlesen.test.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const W=path.join(__dirname,'..'),U=(title,x={})=>({kind:'uebung',title,pitch:'feld',cat:'Passspiel',ages:['U12'],steps:['A1 passt auf A2.'],unclear:[],suggested:[],photos:[],sketch:{view:'frei',items:[],paths:[]},created:'2026-01-01T00:00:00.000Z',updated:'2026-01-02T00:00:00.000Z',...x});
const neuer={updated:'2026-02-01T00:00:00.000Z'},hier={gleich:U('Gleich'),eigen:U('Eigene Fassung'),aelter:U('Hier neuer',{updated:'2026-03-01T00:00:00.000Z'}),korb:U('Im Papierkorb',{deleted:new Date().toISOString()}),zwei:U('Doppelter Titel'),fort:U('Endgültig weg',{deleted:new Date().toISOString()})};
const datei={app:'uebungssammlung',v:1,pics:{},drills:{gleich:U('Gleich',neuer),eigen:U('Fassung aus der Datei',neuer),aelter:U('Alte Fassung',neuer),korb:U('Im Papierkorb',neuer),fort:U('Endgültig weg',neuer),frisch:U('Ganz neu'),frisch2:U('Doppelter Titel'),arbeit:U('Mit Frage',{draft:true,unclear:['Wer passt?']}),tot:U('In der Datei gelöscht',{deleted:'2026-02-01T00:00:00.000Z'}),'hpx-1':U('Ausgeblendet')},
 sessions:{e1:{title:'Neue Einheit',pitch:'feld',ages:[],blocks:[],updated:'2026-01-02T00:00:00.000Z'}},systems:{},lessons:{},glossary:{w1:{tab:'feld',group:'Test',term:'Testwort',meaning:'neu',updated:'2026-01-02T00:00:00.000Z'}},settings:{},favoriten:{meine:{ids:['gleich']}}};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(W,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0);
 const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await c.newPage(),fehler=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>fehler.push(e.message));let zahl=0;const ok=(n,f)=>{f();zahl++;console.log('ok',n)};
 await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>window.eigen?.hilf?.esc&&document.querySelector('#list')?.innerHTML);
 const da=k=>p.waitForFunction(k=>JSON.parse(localStorage.getItem('spiegel')||'[]').some(x=>x[0]==k),k),lage=()=>p.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.getItem('spiegel')).filter(([k])=>/^(drills|sessions|glossary\/w1|favoriten)/.test(k)))),
  einlesen=async o=>{await p.evaluate(()=>eigen.backup());await p.setInputFiles('dialog.eig[open] [data-a=file]',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(o))})},
  vor=()=>p.locator('dialog.eig[open]:has([data-a=no]):not(:has([data-a=save]))'),zu=()=>p.evaluate(()=>document.querySelectorAll('dialog.eig[open]').forEach(d=>d.close())),status=()=>p.locator('dialog.eig[open] [data-a=st]').last();
 // Leeres Gerät: vollständig zurückspielen, ohne Vorschau, auch „In Arbeit“ und Papierkorb
 await einlesen({...datei,drills:hier,sessions:{},glossary:{},favoriten:{}});await da('drills/gleich');
 let L=await lage();ok('leeres Gerät bekommt alles',()=>{for(const k in hier)assert(L['drills/'+k],k);assert(L['drills/korb'].deleted)});await zu();
 // Endgültig löschen merkt sich das Gerät
 await p.evaluate(()=>location.hash='papierkorb');await p.click('[data-weg="drills/fort"]');await p.locator('dialog[open] button',{hasText:'Endgültig löschen'}).click();await p.waitForFunction(()=>(localStorage.getItem('geloescht')||'').includes('drills/fort'));
 await einlesen(datei);await vor().waitFor();const vorher=JSON.stringify(await lage());
 const n=async g=>+(await vor().locator(`[data-g=${g}] [data-alle] + span`).innerText()).match(/\d+$/)[0],an=g=>vor().locator(`[data-g=${g}] [data-p]:checked`).count();
 const Z={neu:[await n('neu'),await an('neu')],arbeit:[await n('arbeit'),await an('arbeit')],anders:[await n('anders'),await an('anders')],frueher:[await n('frueher'),await an('frueher')]},text=await vor().innerText();
 ok('Vorschau zählt richtig',()=>assert.deepEqual(Z,{neu:[3,3],arbeit:[1,0],anders:[1,0],frueher:[1,0]}));
 ok('Übersprungenes steht da',()=>{for(const t of['1 schon genauso da','1 hier neuer','1 hier im Papierkorb','1 in der Datei gelöscht','1 ausgeblendet','1 neuer Begriff'])assert(text.includes(t),t)});
 if(process.env.BILD){await p.screenshot({path:process.env.BILD});}
 const passt=await vor().evaluate(d=>d.scrollWidth<=d.clientWidth+1);ok('Vorschau passt aufs Handy',()=>assert(passt));
 await vor().locator('[data-a=no]').click();await p.waitForTimeout(200);const danach=JSON.stringify(await lage()),st=await status().innerText();ok('Abbrechen ändert nichts',()=>{assert.equal(danach,vorher);assert(st.includes('Abgebrochen'))});await zu();
 await einlesen(datei);await vor().locator('[data-a=ok]').click();await da('drills/frisch');L=await lage();
 ok('nur Fehlendes kommt dazu',()=>{assert(L['drills/frisch2']&&L['sessions/e1']&&L['glossary/w1']);assert.equal(L['drills/eigen'].title,'Eigene Fassung');assert.equal(L['drills/aelter'].title,'Hier neuer');assert(L['drills/korb'].deleted);for(const k of['fort','arbeit','tot','hpx-1'])assert(!L['drills/'+k],k)});await zu();
 await einlesen(datei);await vor().waitFor();const zwei=await vor().locator('[data-g=neu]').count(),knopf=await vor().locator('[data-a=ok]').innerText(),aus=await vor().locator('[data-a=ok]').isDisabled();ok('zweites Einlesen bringt nichts Neues',()=>{assert.equal(zwei,0);assert(aus);assert(/Nichts/.test(knopf))});
 // Mit Haken: neuere Fassung und „In Arbeit“
 await vor().locator('[data-g=anders] [data-alle]').check();await vor().locator('[data-g=arbeit] [data-alle]').check();await vor().locator('[data-a=ok]').click();await da('drills/arbeit');L=await lage();
 ok('mit Haken kommt die neuere Fassung',()=>{assert.equal(L['drills/eigen'].title,'Fassung aus der Datei');assert(L['drills/arbeit'].draft);assert(!L['drills/fort'])});await zu();
 await p.reload();await p.waitForFunction(()=>window.eigen?.hilf?.esc&&document.querySelector('#list')?.innerHTML);L=await lage();ok('nach dem Neustart noch da',()=>{assert(L['drills/frisch']);assert(!L['drills/fort'])});
 await p.evaluate(()=>eigen.backup());await p.fill('dialog.eig[open] [data-a=in]','kein json');await p.click('dialog.eig[open] [data-a=ok]');await p.waitForTimeout(100);const f=await status().innerText();ok('kaputter Text wird gemeldet',()=>assert(f.includes('keine gültige Sicherung')));
 ok('keine Fehler auf der Seite',()=>assert.deepEqual(fehler,[]));console.log(zahl+' Prüfungen bestanden');await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
