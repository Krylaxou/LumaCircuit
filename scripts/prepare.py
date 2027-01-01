"""Build locally with optional version bump. Never publishes or modifies Git."""
import argparse, hashlib, json, os, re, shutil, subprocess
from pathlib import Path

os.chdir(Path(__file__).resolve().parents[1])
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('version', nargs='?', help='next stable version, e.g. 0.9.8')
parser.add_argument('--version-only', action='store_true', help='only synchronize version references')
args = parser.parse_args()
package = json.loads(Path('package.json').read_text(encoding='utf-8'))
old = package['version']
version = args.version or old
if not re.fullmatch(r'(?:0|[1-9][0-9]{0,6})(?:\.(?:0|[1-9][0-9]{0,6})){2}', version):
    parser.error('Expected X.Y.Z')
if tuple(map(int,version.split('.'))) < tuple(map(int,old.split('.'))):
    parser.error('Version downgrade refused')
if version != old:
    edits = {}
    for filename in ['package.json','src/App.tsx','src/Updates.tsx','electron/engine-download.cjs',
                     'electron/preload.cjs','Installer LumaCircuit.cmd']:
        path = Path(filename)
        before = path.read_bytes()
        if old.encode() not in before:
            parser.error('Check current version in '+filename)
        edits[path] = before.replace(old.encode(),version.encode())
    lock = Path('package-lock.json')
    data = json.loads(lock.read_text(encoding='utf-8'))
    if data['version'] != old or data['packages']['']['version'] != old:
        parser.error('Inconsistent package-lock.json')
    data['version'] = data['packages']['']['version'] = version
    edits[lock] = (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()
    for path, content in edits.items():
        path.write_bytes(content)
print('LumaCircuit',version)
if args.version_only:
    raise SystemExit(0)

def run(tool, *args):
    program=shutil.which(tool)
    if not program:
        parser.error('Missing dependency '+tool)
    subprocess.run([program,*args],check=True)
run('npm','ci')
run('zig','cc','-target','x86_64-windows-gnu','-Os','-s','native/Pulse.c','-luser32','-o','assets/LumaPulse.exe')
run('zig','cc','-target','x86_64-windows-gnu','-Os','-s','native/Loopback.c','-lole32','-luuid','-o','assets/LumaAudio.exe')
run('npm','run','dist')
exe=Path('release-public',f'LumaCircuit-Setup-{version}.exe')
with exe.open('rb') as binary:
    digest=hashlib.file_digest(binary,'sha256').hexdigest()
exe.with_suffix('.exe.sha256').write_text(f'{digest}  {exe.name}\n',encoding='ascii')
print(exe,digest)
