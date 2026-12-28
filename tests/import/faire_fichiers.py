# Fabrique les faux fichiers d'élèves et de programmes (personnes inventées) et ce qu'on doit y lire.
# Usage : python3 tests/import/faire_fichiers.py   (openpyxl, python-docx)
import csv, datetime as dt, io, json, os, zipfile
from xml.sax.saxutils import escape
import openpyxl, docx

D = os.path.join(os.path.dirname(__file__), 'fichiers'); os.makedirs(D, exist_ok=True)
p = lambda n: os.path.join(D, n)

E = [  # prénom, nom, e-mail, téléphone, objectif, note
 ('Camille', 'Rouxel', 'camille.rouxel@exemple.fr', '06 12 34 56 78', 'Reprise du sport', 'Préfère le soir'),
 ('Mehdi', 'Benali', 'mehdi.b@exemple.fr', '07 98 76 54 32', 'Prise de muscle', ''),
 ('Zoé', 'Lefèvre', 'zoe.lefevre@exemple.fr', '06 01 02 03 04', 'Perdre 6 kg, avant l’été', 'Vient à vélo'),
 ('Jean-Noël', "D'Arcy", 'jn.darcy@exemple.fr', '01 45 67 89 10', 'Semi-marathon', ''),
 ('Anaïs', 'Özdemir', 'anais.o@exemple.fr', '06 55 44 33 22', 'Tonifier', 'Deux fois par semaine'),
]
ATT = [{'nom': f'{a} {b}', 'email': c, 'tel': d, 'objectif': e} for a, b, c, d, e, f in E]
ENT = ['Prénom', 'Nom', 'Mail', 'Portable', 'Objectif', 'Poids', 'Blessures', 'Remarques']
SANTE = [('68', 'genou droit'), ('82', ''), ('71', 'lombaires'), ('77', ''), ('59', 'asthme')]
T = [ENT] + [[a, b, c, d, e, s[0], s[1], f] for (a, b, c, d, e, f), s in zip(E, SANTE)]
attendus = {}
def eleves(n, att=ATT): attendus[n] = {'genre': 'eleves', 'eleves': att}
def ecrire_csv(n, sep, enc, rows=T):
    s = io.StringIO(); csv.writer(s, delimiter=sep, lineterminator='\r\n').writerows(rows)
    open(p(n), 'wb').write(s.getvalue().replace('’', "'" if enc in ('cp1252x',) else '’').encode(enc))
for n, sep, enc in [('eleves-utf8.csv', ';', 'utf-8-sig'), ('eleves-virgules.csv', ',', 'utf-8'), ('eleves-excel-windows.csv', ';', 'cp1252'), ('eleves-excel-mac.csv', ';', 'mac_roman'), ('eleves-excel-unicode.txt', '\t', 'utf-16'), ('eleves-barres.csv', '|', 'utf-8')]:
    ecrire_csv(n, sep, enc); eleves(n)

# Excel : titre au-dessus, lignes vides, téléphones devenus des nombres, ligne « Total », feuille masquée
wb = openpyxl.Workbook(); s = wb.active; s.title = 'Clients'
s.append(['Mes clients 2026']); s.append([]); s.append(ENT)
for r in T[1:]:
    r = list(r); r[3] = int(r[3].replace(' ', '')); r[5] = int(r[5]); s.append(r)
s.append([]); s.append(['Total : 5'])
h = wb.create_sheet('Ancien'); h.append(['Nom', 'Mail']); h.append(['Ne Pas Lire', 'x@exemple.fr']); h.sheet_state = 'hidden'
wb.save(p('eleves-excel.xlsx')); eleves('eleves-excel.xlsx')

# Excel : « Nom complet » et colonnes dans le désordre
wb = openpyxl.Workbook(); s = wb.active
s.append(['Téléphone', 'Client', 'Taille', 'E-mail', 'But'])
for a in ATT: s.append([a['tel'].replace(' ', '.'), a['nom'], '1,70', a['email'], a['objectif']])
wb.save(p('eleves-desordre.xlsx')); eleves('eleves-desordre.xlsx', [dict(a, tel=a['tel'].replace(' ', '.')) for a in ATT])

def ods(n, feuilles):
    T_ = ''.join(f'<table:table table:name="{escape(nom)}">' + ''.join('<table:table-row>' + ''.join(f'<table:table-cell><text:p>{escape(str(c))}</text:p></table:table-cell>' if c != '' else '<table:table-cell/>' for c in r) + '<table:table-cell table:number-columns-repeated="1000"/></table:table-row>' for r in rows) + '<table:table-row table:number-rows-repeated="1048000"><table:table-cell/></table:table-row></table:table>' for nom, rows in feuilles)
    x = '<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:spreadsheet>' + T_ + '</office:spreadsheet></office:body></office:document-content>'
    with zipfile.ZipFile(p(n), 'w', zipfile.ZIP_DEFLATED) as z: z.writestr('mimetype', 'application/vnd.oasis.opendocument.spreadsheet'); z.writestr('content.xml', x)
ods('eleves-libreoffice.ods', [('Feuille1', T)]); eleves('eleves-libreoffice.ods')

d = docx.Document(); d.add_heading('Liste des adhérents', 1)
t = d.add_table(rows=0, cols=len(ENT))
for r in T:
    for c, v in zip(t.add_row().cells, r): c.text = v
d.save(p('eleves-word-tableau.docx')); eleves('eleves-word-tableau.docx')

d = docx.Document()
for i, a in enumerate(ATT): d.add_paragraph(f"{a['nom']} - {a['email']} - {a['tel']} - {a['objectif']}", style='List Bullet')
d.save(p('eleves-word-liste.docx')); eleves('eleves-word-liste.docx')

open(p('eleves-notes.txt'), 'w', encoding='utf-8').write('\n'.join(f"{i+1}. {a['nom']}, {a['email']}, {a['tel']}, {a['objectif']}" for i, a in enumerate(ATT)))
eleves('eleves-notes.txt')
open(p('eleves-simple.txt'), 'w', encoding='utf-8').write('\n'.join(f"{a['nom']} {a['tel']}" for a in ATT))
eleves('eleves-simple.txt', [{'nom': a['nom'], 'tel': a['tel'], 'email': '', 'objectif': ''} for a in ATT])

v = []
for i, a in enumerate(ATT):
    pr, nm = E[i][0], E[i][1]
    if i == 2:  # ancien format Android, encodé
        q = lambda s: ''.join(f'={b:02X}' if b > 127 else chr(b) for b in s.encode())
        v += ['BEGIN:VCARD', 'VERSION:2.1', f'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:{q(nm)};{q(pr)};;;', f"TEL;CELL:{a['tel']}", f"EMAIL;HOME:{a['email']}", 'END:VCARD']
    else:
        v += ['BEGIN:VCARD', 'VERSION:3.0', f'N:{nm};{pr};;;', f"FN:{a['nom']}", f"item1.EMAIL;type=INTERNET:{a['email']}", "TEL;type=HOME:01 00 00 00 00" if i == 0 else 'ORG:Club', f"TEL;type=CELL:{a['tel']}", 'END:VCARD']
open(p('contacts-iphone.vcf'), 'w', encoding='utf-8', newline='\r\n').write('\n'.join(v) + '\n')
eleves('contacts-iphone.vcf', [dict(a, objectif='') for a in ATT])

# Pièges : numéro et date de client avant le nom, « Nom » avant « Prénom », +33 (0)6, pas de titres de colonnes
rows = [['N° client', 'Date inscription client', 'NOM', 'Prénom', 'Adresse', 'Courriel', 'Numéro de téléphone', 'Âge']]
rows += [[str(1000 + i), '03/02/2025', b.upper(), a, '3 rue des Lilas', c, '+33 (0)' + d[1:], '34'] for i, (a, b, c, d, e, f) in enumerate(E)]
ecrire_csv('eleves-pieges.csv', ';', 'utf-8', rows)
eleves('eleves-pieges.csv', [{'nom': f'{a} {b.upper()}', 'email': c, 'tel': '+33 (0)' + d[1:], 'objectif': ''} for a, b, c, d, e, f in E])
ecrire_csv('eleves-sans-titres.csv', ';', 'utf-8', [[a['nom'], a['tel'], a['email']] for a in ATT])
eleves('eleves-sans-titres.csv', [dict(a, objectif='') for a in ATT])
open(p('eleves-excel-html.xls'), 'w', encoding='utf-8').write('<html><body><table>' + ''.join('<tr>' + ''.join(f'<td>{escape(c)}</td>' for c in r) + '</tr>' for r in T) + '</table></body></html>')

# ---------- Programmes ----------
P = [('Jour A - Push', [('Développé couché', 4, '8', 90, '40 kg'), ('Développé militaire', 3, '8-12', 90, ''), ('Dips', 3, 'max', 120, ''), ('Gainage', 3, '45 s', 60, '')]),
     ('Jour B - Pull', [('Tractions', 4, '6-8', 150, ''), ('Rowing barre', 4, '10', 90, '75%'), ('Curl biceps', 3, '12', 60, '')]),
     ('Jour C - Jambes', [('Squat', 5, '5', 180, '80%'), ('Fentes', 3, '10', 90, ''), ('Pull maison élastique', 3, '15', 45, '')])]
att_p = [{'nom': n, 'ex': [{'ex': e, 's': s, 'r': r, 'rest': t} for e, s, r, t, c in L]} for n, L in P]
def prog(n, att=att_p): attendus[n] = {'genre': 'programme', 'jours': att}
def mmss(t): return f"{t//60}'{t%60:02d}\"" if t > 90 else f'{t} s'

wb = openpyxl.Workbook(); s = wb.active; s.title = 'Programme'
s.append(['Programme : Force 8 semaines']); s.append(['Séance', 'Exercice', 'Séries', 'Reps', 'Repos', 'Charge', 'Consigne'])
lig = 3
for nom, L in P:
    deb = lig
    for e, se, r, t, c in L:
        s.append([nom if lig == deb else None, e, se, int(r) if r.isdigit() else r, dt.time(0, t // 60, t % 60), c or None, None])
        if r == '8-12':  # Excel transforme « 8-12 » en 8 décembre
            s.cell(lig, 4).value = dt.date(2026, 12, 8); s.cell(lig, 4).number_format = 'd-mmm'
        if c.endswith('%'): s.cell(lig, 6).value = int(c[:-1]) / 100; s.cell(lig, 6).number_format = '0%'
        lig += 1
    s.merge_cells(start_row=deb, start_column=1, end_row=lig - 1, end_column=1)
wb.save(p('programme-excel.xlsx')); prog('programme-excel.xlsx')

wb = openpyxl.Workbook(); wb.remove(wb.active)
for nom, L in P:
    s = wb.create_sheet(nom[:31]); s.append(['Exercice', 'Séries x Reps', 'Récup'])
    for e, se, r, t, c in L: s.append([e, f'{se}x{r}', mmss(t)])
wb.save(p('programme-excel-onglets.xlsx')); prog('programme-excel-onglets.xlsx')

rows = [['Jour', 'Exercice', 'Sets', 'Répétitions', 'Repos (s)', 'Commentaire']] + [[nom, e, se, r, t, c] for nom, L in P for e, se, r, t, c in L]
ecrire_csv('programme.csv', ';', 'utf-8', rows); prog('programme.csv')
ods('programme-libreoffice.ods', [('Feuille1', rows)]); prog('programme-libreoffice.ods')

d = docx.Document(); d.add_heading('Programme Force', 0)
for nom, L in P:
    d.add_heading(nom, 2); t_ = d.add_table(rows=0, cols=4)
    for e, se, r, t, c in L:
        for cel, v_ in zip(t_.add_row().cells, [e, str(se), r, mmss(t)]): cel.text = v_
d.save(p('programme-word-tableaux.docx')); prog('programme-word-tableaux.docx')

d = docx.Document()
for nom, L in P:
    d.add_paragraph(nom + ' :')
    for e, se, r, t, c in L: d.add_paragraph(f"{e} : {se} séries de {r} (repos {mmss(t)})" + (f" {c}" if c else ''), style='List Bullet')
d.save(p('programme-word-phrases.docx')); prog('programme-word-phrases.docx')

txt = []
for nom, L in P:
    txt += ['', nom.upper()]
    for e, se, r, t, c in L: txt.append(f"- {e} {se}x{r}" + (f" @{c}" if c else '') + f" repos {mmss(t)}")
open(p('programme-notes.txt'), 'w', encoding='utf-8').write('Programme : Force 8 semaines\n' + '\n'.join(txt) + '\n'); prog('programme-notes.txt')

txt = []
for nom, L in P:
    txt += [nom]
    for e, se, r, t, c in L: txt.append(f"{se} x {r} {e} R={t}s")
open(p('programme-inverse.txt'), 'w', encoding='utf-8').write('\n'.join(txt)); prog('programme-inverse.txt')

# Fichiers qu'on ne doit pas lire de travers : message clair attendu
open(p('erreur-vide.csv'), 'w').close(); attendus['erreur-vide.csv'] = {'erreur': 'vide'}
open(p('erreur-abime.xlsx'), 'wb').write(b'PK\x03\x04' + b'\x00' * 40); attendus['erreur-abime.xlsx'] = {'erreur': 'abîmé'}
open(p('erreur-ancien.xls'), 'wb').write(b'\xd0\xcf\x11\xe0' + b'\x00' * 100); attendus['erreur-ancien.xls'] = {'erreur': 'Ancien format'}
open(p('erreur-numbers.numbers'), 'wb').write(b'PK\x03\x04abc'); attendus['erreur-numbers.numbers'] = {'erreur': 'Numbers'}
open(p('erreur-binaire.csv'), 'wb').write(bytes(range(256)) * 4); attendus['erreur-binaire.csv'] = {'erreur': 'texte lisible'}
json.dump(attendus, open(os.path.join(os.path.dirname(__file__), 'attendu.json'), 'w'), ensure_ascii=False, indent=1)
print(len(attendus), 'fichiers')
