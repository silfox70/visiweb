"""Server SFTP, FTPS e FTP di prova: python3 server.py cartella portaSftp portaFtps portaFtp portaSsh"""
import asyncio, os, subprocess, sys, asyncssh
from pyftpdlib.authorizers import DummyAuthorizer
from pyftpdlib.handlers import FTPHandler, TLS_FTPHandler
from pyftpdlib.servers import ThreadedFTPServer
base, sftp, ftps, ftp, ssh = sys.argv[1], *map(int, sys.argv[2:6])
solo = sys.argv[6] if len(sys.argv) > 6 else None
if not solo: subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=altro.server", "-keyout", f"{base}/k.pem", "-out", f"{base}/c.pem"], check=True, capture_output=True)
for n in ("sftp", "ftps", "ftp", "ssh"): os.makedirs(f"{base}/{n}/public_html", exist_ok=True)
if not solo: open(f"{base}/kc.pem", "w").write(open(f"{base}/k.pem").read() + open(f"{base}/c.pem").read())
def avvia(nome, H, porta):
    a = DummyAuthorizer(); a.add_user("io", "segreta", f"{base}/{nome}", perm="elradfmwMT")
    class G(H): authorizer = a
    if H is TLS_FTPHandler: G.certfile = f"{base}/kc.pem"; G.tls_control_required = G.tls_data_required = True
    ThreadedFTPServer(("127.0.0.1", porta), G).serve_forever()
# Un processo per server: pyftpdlib ne regge uno solo per volta.
if solo: avvia(solo, *{"ftps": (TLS_FTPHandler, ftps), "ftp": (FTPHandler, ftp)}[solo])
for n in ("ftps", "ftp"): subprocess.Popen([sys.executable, __file__, *sys.argv[1:6], n], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
class S(asyncssh.SSHServer):
    def begin_auth(self, u): return True
    def password_auth_supported(self): return True
    def validate_password(self, u, p):
        open(f"{base}/accessi", "a").write("x"); return u == "io" and p == "segreta"
class F(asyncssh.SFTPServer):
    def __init__(self, c): super().__init__(c, chroot=f"{base}/sftp".encode())
async def comando(p):
    """Un server che esegue solo comandi, e prima saluta."""
    p.stdout.write(b"Benvenuto!\n")
    if p.command is None: p.exit(1); return
    b = await asyncio.create_subprocess_exec("/bin/sh", "-c", p.command, cwd=f"{base}/ssh", stdin=-1, stdout=-1, stderr=-1)
    await p.redirect(stdin=b.stdin, stdout=b.stdout, stderr=b.stderr)
    n = await b.wait(); await p.stdout.drain(); p.exit(n)
async def main():
    await asyncssh.listen("127.0.0.1", sftp, server_factory=S, sftp_factory=F, authorized_client_keys=f"{base}/autorizzate", server_host_keys=[asyncssh.generate_private_key("ssh-ed25519")])
    await asyncssh.listen("127.0.0.1", ssh, server_factory=S, process_factory=comando, encoding=None, authorized_client_keys=f"{base}/autorizzate", server_host_keys=[asyncssh.generate_private_key("ssh-ed25519")])
    await asyncio.sleep(1)
    print("pronto", flush=True); await asyncio.Event().wait()
asyncio.run(main())
