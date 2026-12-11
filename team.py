"""Private preview teams. Only the local preview server exposes this API."""
from contextlib import closing
from datetime import datetime, timezone
from hashlib import pbkdf2_hmac, sha256
from pathlib import Path
import hmac
import json
import os
import re
import secrets
import sqlite3
import time

DB = Path(os.getenv('RURA_DB', Path.home() / '.rura-preview' / 'projects.sqlite3'))


class TeamError(ValueError):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def password_hash(password, salt):
    return pbkdf2_hmac('sha256', password.encode(), salt, 600000)


def handle(data, token):
    DB.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB, timeout=10)) as db, db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                team TEXT, user TEXT, salt BLOB, digest BLOB, owner INTEGER, PRIMARY KEY(team,user));
            CREATE TABLE IF NOT EXISTS sessions (
                sid TEXT PRIMARY KEY, team TEXT, user TEXT, expires INTEGER);
            CREATE TABLE IF NOT EXISTS records (
                team TEXT, kind TEXT, name TEXT, content TEXT, updated TEXT, PRIMARY KEY(team,kind,name));
        """)
        db.execute('BEGIN IMMEDIATE')
        db.execute('DELETE FROM sessions WHERE expires <= ?', (time.time(),))
        sid = sha256(token.encode()).digest()
        account = db.execute('SELECT team,user,owner FROM sessions JOIN users USING(team,user) WHERE sid=?', (sid,)).fetchone()
        action = data.get('action') if data is not None else 'read'
        cookie = None
        if action == 'logout':
            db.execute('DELETE FROM sessions WHERE sid=?', (sid,))
            return {'user': None}, ''
        if action in ('register', 'login', 'invite'):
            if action == 'invite' and not (account and account[2]):
                raise TeamError(403, 'Alleen de eigenaar kan een medewerker toevoegen.')
            team = account[0] if action == 'invite' else data['team'].strip()
            user = data['user'].strip()
            password = data['password']
            if not all(2 <= len(v) <= 60 for v in (user, team)) or not isinstance(password, str) or not 10 <= len(password) <= 128:
                raise TeamError(400, 'Controleer uw teamnaam, gebruikersnaam en wachtwoord.')
            if action == 'login':
                row = db.execute('SELECT salt,digest,owner FROM users WHERE team=? AND user=?', (team,user)).fetchone()
                digest = password_hash(password, row[0] if row else secrets.token_bytes(16))
                if not row or not hmac.compare_digest(row[1], digest):
                    raise TeamError(401, 'Controleer uw inloggegevens.')
                account = team,user,row[2]
            else:
                if action == 'register' and db.execute('SELECT 1 FROM users WHERE team=?', (team,)).fetchone():
                    raise TeamError(409, 'Deze teamnaam is al in gebruik.')
                salt = secrets.token_bytes(16)
                try:
                    db.execute('INSERT INTO users VALUES (?,?,?,?,?)',
                               (team,user,salt,password_hash(password,salt),action=='register'))
                except sqlite3.IntegrityError:
                    raise TeamError(409, 'Deze medewerker bestaat al.')
                if action == 'register':
                    account = team,user,True
            if action != 'invite':
                cookie = secrets.token_urlsafe(32)
                db.execute('DELETE FROM sessions WHERE sid=?', (sid,))
                db.execute('INSERT INTO sessions VALUES (?,?,?,?)',
                           (sha256(cookie.encode()).digest(),team,user,time.time()+43200))
        elif action == 'read' and not account:
            return {'user': None}, None
        elif not account:
            raise TeamError(401, 'Meld u opnieuw aan.')
        elif action in ('save','order'):
            if data.get('team')!=account[0]:
                raise TeamError(409, 'Het actieve team is gewijzigd.')
            name = data['name'].strip() if action=='save' else data['number']
            rows = data['rows']
            if not name or len(name)>80 or (action=='order' and not re.fullmatch(r'R-[A-Z0-9-]{5,50}', name)):
                raise TeamError(400, 'Controleer de naam.')
            if not isinstance(rows,list) or not 1<=len(rows)<=100 or any(
                type(row['id']) is not int or type(row['qty']) is not int or not 1<=row['qty']<=99 for row in rows):
                raise TeamError(400, 'Controleer de producten en aantallen.')
            key = account[0],action,name
            current = db.execute('SELECT updated,content FROM records WHERE team=? AND kind=? AND name=?',key).fetchone()
            content = json.dumps(rows,allow_nan=False)
            if current and current[1]!=content and (action=='order' or current[0]!=data.get('expectedUpdated')):
                raise TeamError(409, 'Het project is gewijzigd. Vernieuw de pagina of kies een andere naam.')
            if not current or current[1]!=content:
                db.execute('INSERT OR REPLACE INTO records VALUES (?,?,?,?,?)',
                           (*key,content,datetime.now(timezone.utc).isoformat()))
        elif action != 'read':
            raise TeamError(400, 'Onbekende actie.')
        team,user,owner = account
        result = dict(team=team,user=user,owner=bool(owner),projects=[],orders=[],
                      members=[r[0] for r in db.execute('SELECT user FROM users WHERE team=? ORDER BY user',(team,))])
        for kind,name,content,updated in db.execute('SELECT kind,name,content,updated FROM records WHERE team=? ORDER BY updated DESC',(team,)):
            record = dict(rows=json.loads(content),updated=updated)
            if kind=='save':
                result['projects'].append(dict(record,name=name))
            else:
                result['orders'].append(dict(record,number=name,status='Testbestelling ontvangen'))
        return result,cookie
