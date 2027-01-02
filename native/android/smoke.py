"""Smoke tests on a disposable API 35 emulator."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET

APP = 'io.github.visualdevops7355.velora.preview'

def adb(*args):
    return subprocess.check_output(['adb', *args], timeout=35).decode('utf-8', 'replace').strip()

def snapshot():
    adb('shell', 'uiautomator', 'dump', '/sdcard/window.xml')
    doc = ET.fromstring(adb('exec-out', 'cat', '/sdcard/window.xml'))
    return [node.attrib for node in doc.iter('node') if node.get('package') == APP]

def find(*names, attempts=6):
    latest = []
    for _ in range(attempts):
        time.sleep(1)
        try:
            latest = snapshot()
        except (ET.ParseError, subprocess.CalledProcessError):
            continue
        for node in latest:
            labels = [node.get('text'), node.get('content-desc')]
            if any(name in labels for name in names):
                return node
    raise AssertionError(('Missing control',names,[(x.get('text','')[:60],x.get('content-desc','')[:55]) for x in latest][:35]))

def tap(*names):
    node = find(*names)
    print('Tap',names[0],node['bounds'],flush=True)
    l,t,r,b = map(int,re.findall(r'\d+',node['bounds']))
    adb('shell','input','tap',str((l+r)//2),str((t+b)//2))

def launch():
    print(adb('shell','am','start','-W','-n',APP+'/.MainActivity'))
    time.sleep(3)
    assert adb('shell','pidof',APP)

launch()
find('Velora menu')
find('Customize','✧ Customize','Reminders')
tap('Velora menu')
find('Bookmarks','History')
# The dialog and toolbar deliberately have similar accessible names. Verify
# the menu is gone before interacting with a field underneath it.
tap('Close menu')
time.sleep(1)
if any('Close menu' in (n.get('text'),n.get('content-desc')) for n in snapshot()):
    print('Dismissing the menu with Android Back',flush=True)
    adb('shell','input','keyevent','4')
find('Customize','✧ Customize','Reminders')
fields=[n for n in snapshot() if n.get('class')=='android.widget.EditText']
assert fields, 'The address bar must be an editable text field'
l,t,r,b=map(int,re.findall(r'\d+',fields[0]['bounds']))
adb('shell','input','tap',str((l+r)//2),str((t+b)//2))
time.sleep(1)
adb('shell','input','text','example.org')
adb('shell','input','keyevent','66')
find('Example Domain',attempts=7)
print('Loaded example.org inside Android WebView',flush=True)
adb('shell','input','keyevent','4')
find('Customize','✧ Customize','Reminders')
adb('shell','am','force-stop',APP)
launch()
find('Velora menu')
find('Customize','✧ Customize','Reminders')
print('PASS Android emulator launch, menu, HTTPS browsing, Back and cold restart')
