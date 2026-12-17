"""Isolated API integration checks. Never writes fixture data to ocep_db."""
import http.cookiejar
import io
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MYSQL = r'C:\xampp\mysql\bin\mysql.exe'
PHP = r'C:\xampp\php\php.exe'
STATE = Path.home() / '.codex/backups/OCEP/qa-state.json'
REPORT = ROOT / 'documentation/api-test-results.json'
BASE = 'http://127.0.0.1:8091/api/'
results = []


def sql(query, database=None):
    args = [MYSQL, '--host=127.0.0.1', '--user=root', '--batch', '--skip-column-names']
    if database:
        assert database.startswith('ocep_test_')
        args.append(database)
    proc = subprocess.run(args, input=query, text=True, capture_output=True, encoding='utf-8')
    if proc.returncode:
        raise RuntimeError(proc.stderr)
    return proc.stdout.strip()


class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), urllib.request.HTTPCookieProcessor(self.jar))

    def call(self, endpoint, body=None, expected=200, label='', raw=False, headers=None):
        hdr = {'X-OCEP-Request': '1'}
        if headers:
            hdr.update(headers)
        if isinstance(body, dict):
            hdr['Content-Type'] = 'application/json'
            body = json.dumps(body).encode()
        request = urllib.request.Request(BASE+endpoint, data=body, headers=hdr)
        try:
            response = self.opener.open(request, timeout=20)
        except urllib.error.HTTPError as e:
            response = e
        content = response.read()
        passed = response.status == expected
        results.append({'scenario': label or endpoint, 'expected': expected, 'actual': response.status, 'pass': passed})
        if not passed:
            raise AssertionError(f'{label}: expected {expected}, got {response.status}: {content[:500]!r}')
        return content if raw else json.loads(content)

    def post(self, endpoint, action, expected=200, label='', **body):
        if expected == 200 and action in ['period_create','class_create','group_create','material_create','template_create','announcement_create','add_candidate']:
            expected = 201
        return self.call(endpoint, {'action': action, **body}, expected, label)

    def login(self, role):
        return self.post('auth.php', 'login', identifier=f'{role}@budiluhur.ac.id', password=password, label=f'Login {role}')

    def upload(self, folder, filename='test.pdf', contents=b'%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF\n', expected=200):
        boundary = 'OCEP'+secrets.token_hex(12)
        body = (f'--{boundary}\r\nContent-Disposition: form-data; name="folder"\r\n\r\n{folder}\r\n--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\nContent-Type: application/octet-stream\r\n\r\n').encode()+contents+f'\r\n--{boundary}--\r\n'.encode()
        return self.call('upload.php', body, expected, f'Upload {folder} {filename}', headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})


if __name__ == '__main__':
    database = 'ocep_test_' + secrets.token_hex(5)
    password = 'Test' + secrets.token_hex(12)
    sql(f'CREATE DATABASE `{database}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
    sql((ROOT/'database/ocep_db.sql').read_text(encoding='utf-8'), database)
    env = {**os.environ, 'OCEP_DB_NAME': database, 'OCEP_TEST_PASSWORD': password}
    subprocess.run([PHP, str(ROOT/'scripts/test-fixtures.php')], env=env, check=True, capture_output=True)
    runtime = STATE.parent
    log = open(runtime/'php-test.log', 'w')
    process = subprocess.Popen([PHP, '-d', 'upload_max_filesize=10M', '-d', 'post_max_size=12M', '-S', '127.0.0.1:8091', '-t', str(ROOT)], env=env, stdout=log, stderr=log, creationflags=subprocess.CREATE_NO_WINDOW)
    STATE.write_text(json.dumps({'database': database, 'password': password, 'pid': process.pid, 'base': BASE}), encoding='utf-8')
    time.sleep(1)
    try:
        anonymous = Client()
        anonymous.call('auth.php', label='Anonymous session contains no portal data')
        anonymous.call('index.php', expected=401, label='Internal portal requires login')
        anonymous.post('index.php', 'reset', expected=404, label='Reset endpoint removed')
        anonymous.upload('ktm', expected=401)
        anonymous.call('file.php?folder=ktm&file=test.pdf', expected=401, label='Anonymous download denied')
        for role in ['koordinator', 'kaprodi', 'mentor', 'mentor2']:
            c = Client()
            c.login(role)
        coordinator, kaprodi, mentor, other = Client(), Client(), Client(), Client()
        coordinator.login('koordinator'); kaprodi.login('kaprodi'); mentor.login('mentor'); other.login('mentor2')
        coordinator.post('users.php', 'change_role', userId='test-koordinator', role='mentor', expected=422, label='Last coordinator cannot be demoted')
        coordinator.post('users.php', 'toggle_active', userId='test-koordinator', isActive=False, expected=422, label='Last coordinator cannot be disabled')
        kaprodi.post('students.php', 'verify', userId='x', status='valid', expected=403, label='Kaprodi cannot verify administration')
        mentor.post('students.php', 'set_completion', userId='x', status='lulus', expected=403, label='Mentor cannot finalize completion')
        coordinator.post('students.php', 'set_selection', userId='x', status='lolos', expected=403, label='Coordinator cannot take over selection')
        period = coordinator.post('academic.php', 'period_create', name='QA Registration', openRegDate='2026-01-01', closeRegDate='2027-01-01', startDate='2027-01-02', endDate='2027-06-01', status='pendaftaran')['data']['periods'][0]['id']
        coordinator.post('academic.php', 'period_create', name='Invalid dates', openRegDate='2027-01-01', closeRegDate='2026-01-01', startDate='2027-01-02', endDate='2027-06-01', expected=422, label='Period dates must be ordered')
        account = {'name': 'QA Mahasiswa', 'email': '241150129@budiluhur.ac.id', 'phone': '081234567891', 'password': password, 'passwordConfirmation': password}
        anonymous.post('auth.php', 'register', expected=422, label='Wrong campus domain rejected', **{**account, 'email':'qa@example.com'})
        anonymous.post('auth.php', 'register', expected=403, label='Public staff role rejected', role='koordinator', **account)
        anonymous.post('auth.php', 'register', expected=201, label='Student account registration', **account)
        anonymous.post('auth.php', 'register', expected=409, label='Duplicate email rejected', **account)
        assert sql("SELECT COUNT(*) FROM pendaftaran_mhs", database) == '0'
        results.append({'scenario':'Account registration creates no program registration','pass': True})
        student = Client()
        login = student.post('auth.php', 'login', identifier=account['email'], password=password, label='Student login')
        uid = login['user']['id']
        student.call('auth.php', label='Session persists after refresh')
        student.post('students.php', 'submit_registration', periodId=period, nim='241150129', dosenPa='Dosen QA', statusPengajuan='draft', label='Save incomplete draft')
        coordinator.post('students.php', 'verify', periodId=period, userId=uid, status='valid', expected=422, label='Draft cannot be verified')
        student.post('students.php', 'submit_registration', periodId=period, nim='241150129', dosenPa='Dosen QA', statusPengajuan='diajukan', expected=422, label='Missing documents cannot be submitted')
        student.post('users.php', 'change_role', userId=uid, role='koordinator', expected=403, label='Student cannot elevate role')
        for action in ['attendance_mark','attendance_import','session_create']:
            student.post('academic.php', action, expected=403, label=f'Student denied {action}')
        student.post('students.php', 'set_selection', expected=403, label='Student cannot access selection')
        student.post('students.php', 'set_completion', expected=403, label='Student cannot access completion')
        student.upload('ktm', 'bad.php', b'<?php echo 1;', expected=422)
        student.upload('ktm', 'bad.pdf', b'<?php echo 1;', expected=422)
        tpl = coordinator.upload('template')['fileName']
        tdata = coordinator.post('academic.php', 'template_create', title='QA Commitment', fileName=tpl, category='surat_komitmen', version='v1')['data']
        tpl_id = tdata['templates'][0]['id']
        files = {}
        for kind in ['ktm','jadwal','komitmen']:
            files[kind] = student.upload(kind)['fileName']
            student.post('students.php', 'update_document', periodId=period, docType=kind, document={'name':files[kind], 'templateId':tpl_id}, label=f'Attach own {kind}')
        student.post('students.php', 'submit_registration', periodId=period, nim='241150129', dosenPa='Dosen QA', statusPengajuan='diajukan', label='Submit complete registration')
        reg_id = sql(f"SELECT id_pendaftaran FROM pendaftaran_mhs WHERE id_user='{uid}'", database)
        coordinator.post('students.php', 'assign_kaprodi', registrationId=reg_id, kaprodiId='test-kaprodi', label='Explicit selection assignment')
        kaprodi.post('students.php', 'set_selection', periodId=period, userId=uid, status='lolos', expected=422, label='Selection before valid administration denied')
        coordinator.post('students.php', 'verify', periodId=period, userId=uid, status='revisi', note='Perbaiki KTM', label='Request document revision')
        student.post('students.php', 'update_document', periodId=period, docType='ktm', document={'name':files['ktm']}, label='Revision stays editable')
        assert sql(f"SELECT status_verif_admin FROM pendaftaran_mhs WHERE id_user='{uid}'", database) == 'revisi'
        student.post('students.php', 'submit_registration', periodId=period, nim='241150129', dosenPa='Dosen QA', statusPengajuan='diajukan', label='Resubmit revision')
        coordinator.post('students.php', 'verify', periodId=period, userId=uid, status='valid', label='Coordinator verifies administration')
        coordinator.post('students.php', 'assign_class', periodId=period, userId=uid, classId='missing', expected=422, label='Placement before selection denied')
        kaprodi.post('students.php', 'set_selection', periodId=period, userId=uid, status='lolos', label='Kaprodi selects valid registration')
        class_body = dict(name='QA Class', periodId=period, mentorId='test-mentor', day='Sabtu', time='09:00', quota=1)
        class_data = coordinator.post('academic.php', 'class_create', **class_body)['data']
        cls = next(c['id'] for c in class_data['classes'] if c['name']=='QA Class')
        c2data = coordinator.post('academic.php', 'class_create', **{**class_body,'name':'Other Class','mentorId':'test-mentor2'})['data']
        cls2 = next(c['id'] for c in c2data['classes'] if c['name']=='Other Class')
        coordinator.post('students.php', 'assign_class', periodId=period, userId=uid, classId=cls, label='Place participant in valid class')
        coordinator.post('students.php', 'assign_class', periodId=period, userId=uid, classId=cls2, expected=422, label='Duplicate placement/move without procedure denied')
        gdata = mentor.post('academic.php', 'group_create', classId=cls, name='QA Group', quota=1)['data']
        group = gdata['groups'][0]['id']
        other.post('academic.php', 'group_create', classId=cls, name='Bad group', expected=403, label='Mentor cannot create group in another class')
        mentor.post('students.php', 'assign_group', periodId=period, userId=uid, groupId=group, label='Assigned mentor groups participant')
        other.post('students.php', 'assign_group', periodId=period, userId=uid, groupId=group, expected=403, label='Other mentor cannot group participant')
        session_data = coordinator.post('academic.php', 'session_create', classId=cls, sessionNumber=1, title='QA Meeting', date='2027-02-01')['data']
        meeting = next(s['id'] for s in session_data['sessions'] if s['classId']==cls)
        other_session = coordinator.post('academic.php', 'session_create', classId=cls2, sessionNumber=1, title='Other Meeting', date='2027-02-01')['data']
        meeting2 = next(s['id'] for s in other_session['sessions'] if s['classId']==cls2)
        mentor.post('academic.php','session_create', classId=cls, expected=403, label='Mentor cannot alter coordinator schedule')
        mentor.post('academic.php','attendance_mark', classId=cls2, meetingId=meeting2, studentId=uid, status='hadir', expected=403, label='Attendance outside mentor assignment denied')
        coordinator.post('academic.php','attendance_mark', classId=cls2, meetingId=meeting2, studentId=uid, status='hadir', expected=422, label='Attendance student from different class denied')
        mentor.post('academic.php','attendance_mark', classId=cls, meetingId=meeting, studentId=uid, status='hadir', note='QA evaluation', label='Input attendance')
        mentor.post('academic.php','attendance_mark', classId=cls, meetingId=meeting, studentId=uid, status='izin', label='Update attendance without duplicate')
        assert sql('SELECT COUNT(*) FROM absensi', database) == '1'
        rows = [{'nim':'241150129','status':'hadir','note':'Import QA'}]
        mentor.post('academic.php','attendance_import', classId=cls, meetingId=meeting, rows=rows, preview=True, label='Preview attendance before import')
        mentor.post('academic.php','attendance_import', classId=cls, meetingId=meeting, rows=rows, expected=409, label='Import overwrite requires confirmation')
        mentor.post('academic.php','attendance_import', classId=cls, meetingId=meeting, rows=rows, confirmOverwrite=True, label='Confirmed attendance import')
        mentor.post('academic.php','attendance_import', classId=cls, meetingId=meeting, rows=rows+rows, confirmOverwrite=True, expected=422, label='Duplicate Excel rows rejected')
        xlsx = mentor.call(f'academic.php?action=export_xlsx&classId={cls}', raw=True, label='Export genuine XLSX')
        with zipfile.ZipFile(io.BytesIO(xlsx)) as z:
            assert 'xl/worksheets/sheet1.xml' in z.namelist()
        mentor.upload('xlsx_absensi', 'attendance.xlsx', xlsx)
        pdf = coordinator.upload('materi')['fileName']
        material = coordinator.post('academic.php','material_create', title='QA Module', classId=cls, fileName=pdf, fileType='PDF')['data']['materials'][0]
        student.call(f'file.php?folder=materi&file={pdf}', raw=True, label='Student downloads own class material')
        other.call(f'file.php?folder=materi&file={pdf}', expected=403, label='Other mentor cannot download material')
        student.call(f"file.php?folder=ktm&file={files['ktm']}", raw=True, label='Student downloads own private document')
        mentor.call(f"file.php?folder=ktm&file={files['ktm']}", expected=403, label='Mentor denied private administrative files')
        anonymous.call(f"file.php?folder=ktm&file={files['ktm']}", expected=401, label='Unauthenticated private file denied')
        student.call('file.php?folder=ktm&file=../test.pdf', expected=422, label='Path traversal rejected')
        coordinator.post('academic.php','announcement_create', title='Wrong scope', classId=cls, periodId='missing', zoomLink='https://zoom.us/j/1', expected=422, label='Announcement period mismatch rejected')
        coordinator.post('academic.php','announcement_create', title='QA Zoom', classId=cls, periodId=period, zoomLink='https://zoom.us/j/1', note='Pertemuan QA', label='Publish scoped announcement')
        student_data = student.call(f'auth.php?periodId={period}', label='Student scoped payload')['data']
        assert student_data['attendance'] == [] and len(student_data['users']) == 1
        forbidden = ['statusSeleksiProdi','selectionStatus','catatanSeleksiProdi','statusKelulusan','completionStatus','catatanKelulusan']
        def assert_private(value):
            if isinstance(value, dict):
                assert not any(k in value for k in forbidden)
                for v in value.values(): assert_private(v)
            elif isinstance(value, list):
                for v in value: assert_private(v)
        assert_private(student_data)
        results.append({'scenario':'No selection/completion/attendance leakage in student JSON','pass':True})
        other_data = other.call(f'auth.php?periodId={period}', label='Other mentor scoped payload')['data']
        assert not other_data['attendance'] and uid not in [u['id'] for u in other_data['users']]
        results.append({'scenario':'Other mentor receives no participant records','pass':True})
        coordinator.post('students.php','set_completion', periodId=period, userId=uid, status='lulus', expected=422, label='Early completion denied')
        coordinator.post('students.php','set_completion', periodId=period, userId=uid, status='tidak_lulus', expected=422, label='Undefined failure policy not activated')
        sql(f"UPDATE periode_ocep SET tanggal_selesai='2026-01-01' WHERE id_periode='{period}'", database)
        coordinator.post('students.php','set_completion', periodId=period, userId=uid, status='lulus', note='Keputusan Koordinator QA', label='Manual completion after end date')
        coordinator.post('users.php','toggle_active', userId=uid, isActive=False, label='Disable student account')
        student.call('index.php', expected=401, label='Disabled account loses existing session access')
        student.post('auth.php','login', identifier=account['email'], password=password, expected=401, label='Disabled account cannot login')
        mentor.post('auth.php','logout', label='Logout clears session')
        mentor.call('index.php', expected=401, label='Session invalid after logout')
        anonymous.post('auth.php','login', identifier='koordinator', password=password, expected=401, label='Role name is not a login identifier')
        coordinator.call('users.php', {'action':'create'}, expected=403, label='CSRF origin rejected', headers={'Origin':'https://untrusted.invalid'})
        coordinator.post('users.php','toggle_active', userId=uid, isActive=True, label='Restore isolated student fixture for further checks')
        student.post('auth.php','login',identifier=account['email'],password=password)
        mentor.login('mentor')
        k2 = Client(); k2.login('kaprodi2')
        k2.post('students.php','set_selection',periodId=period,userId=uid,status='lolos',expected=403,label='Unassigned Kaprodi cannot select another candidate')
        k2.call(f'file.php?folder=ktm&file={files["ktm"]}',expected=403,label='Unassigned Kaprodi cannot download private file')
        candidate = kaprodi.post('students.php','add_candidate',periodId=period,nim='241150130',name='Calon QA',email='241150130@budiluhur.ac.id',phone='081234567892',dosenPa='PA QA',password=password,label='Kaprodi inputs candidate as draft')['data']
        candidate_uid = next(u['id'] for u in candidate['users'] if u['email']=='241150130@budiluhur.ac.id')
        kaprodi.post('students.php','set_selection',periodId=period,userId=candidate_uid,status='lolos',expected=422,label='Kaprodi input cannot bypass coordinator verification')
        second = Client(); second.post('auth.php','login',identifier='241150130@budiluhur.ac.id',password=password)
        second.call(f'file.php?folder=ktm&file={files["ktm"]}',expected=403,label='Another student cannot download private file')
        second.post('students.php','update_document',periodId=period,docType='ktm',document={'name':files['ktm']},expected=422,label='Cannot attach another students upload')
        # Verified fixtures isolate capacity and cross-relation checks; no live data is edited.
        sql(f"UPDATE pendaftaran_mhs SET status_pengajuan='diajukan',status_verif_admin='valid',status_seleksi_prodi='lolos' WHERE id_user='{candidate_uid}'",database)
        coordinator.post('students.php','assign_class',periodId=period,userId=candidate_uid,classId=cls,expected=422,label='Class quota cannot be exceeded')
        coordinator.post('academic.php','class_update_quota',classId=cls,quota=2,label='Coordinator increases class capacity')
        coordinator.post('students.php','assign_class',periodId=period,userId=candidate_uid,classId=cls,label='Placement succeeds with remaining capacity')
        coordinator.post('academic.php','class_update_quota',classId=cls,quota=1,expected=422,label='Class quota cannot shrink below participant count')
        mentor.post('students.php','assign_group',periodId=period,userId=candidate_uid,groupId=group,expected=422,label='Group quota cannot be exceeded')
        other_group_data = coordinator.post('academic.php','group_create',classId=cls2,name='Other Group',quota=5)['data']
        other_group = next(g['id'] for g in other_group_data['groups'] if g['classId']==cls2)
        mentor.post('students.php','assign_group',periodId=period,userId=candidate_uid,groupId=other_group,expected=422,label='Group must belong to participant class')
        coordinator.post('academic.php','group_update',groupId=group,classId=cls,name='QA Group Updated',quota=2,waLink='https://chat.whatsapp.com/test',label='Group update retains members')
        mentor.post('students.php','assign_group',periodId=period,userId=candidate_uid,groupId=group,label='Grouping succeeds after increasing quota')
        coordinator.post('academic.php','group_update',groupId=group,classId=cls,name='QA Group',quota=1,expected=422,label='Group quota cannot shrink below members')
        coordinator.post('academic.php','material_update',id=material['id'],classId=cls,title='QA Updated Module',description='Updated description',label='Update existing material metadata')
        coordinator.post('academic.php','template_update',id=tpl_id,title='QA Updated Template',category='surat_komitmen',version='v2',label='Update template metadata')
        coordinator.post('academic.php','template_delete',id=tpl_id,expected=422,label='Template in use cannot be deleted')
        periods = coordinator.post('academic.php','period_create',name='QA New Period',openRegDate='2026-01-01',closeRegDate='2027-01-01',startDate='2027-02-01',endDate='2027-06-01',status='pendaftaran')['data']['periods']
        new_period = next(p['id'] for p in periods if p['name']=='QA New Period')
        student.post('students.php','submit_registration',periodId=new_period,nim='999999999',dosenPa='PA QA',statusPengajuan='draft',expected=422,label='NIM cannot change between periods')
        student.post('students.php','submit_registration',periodId=new_period,nim='241150129',dosenPa='PA QA',statusPengajuan='draft',label='Alumni may save new-period draft without losing history')
        history = student.call(f'auth.php?periodId={new_period}')['data']['registrations']
        assert len(history)==2
        results.append({'scenario':'Multi-period history retained','pass':True})
        new_class_data = coordinator.post('academic.php','class_create',name='New-period class',periodId=new_period,mentorId='test-mentor',quota=5)['data']
        new_class = next(c['id'] for c in new_class_data['classes'] if c['periodId']==new_period)
        sql(f"UPDATE pendaftaran_mhs SET status_pengajuan='diajukan',status_verif_admin='valid',status_seleksi_prodi='lolos' WHERE id_user='{uid}' AND id_periode='{new_period}'",database)
        coordinator.post('students.php','assign_class',periodId=new_period,userId=uid,classId=cls,expected=422,label='Class and registration period must match')
        coordinator.post('academic.php','class_update',classId=cls,name='QA Class',periodId=new_period,mentorId='test-mentor',quota=2,expected=422,label='Class period with participants cannot be changed')
        coordinator.post('users.php','create',name='Role QA',email='roleqa@budiluhur.ac.id',phone='081234567893',password=password,role='mentor',expected=201,label='Coordinator creates staff account')
        role_uid = sql("SELECT id_user FROM users WHERE email='roleqa@budiluhur.ac.id'",database)
        role_client = Client(); role_client.post('auth.php','login',identifier='roleqa@budiluhur.ac.id',password=password)
        coordinator.post('users.php','change_role',userId=role_uid,role='kaprodi',label='Coordinator changes unassigned user role')
        assert role_client.call('auth.php')['user']['role']=='kaprodi'
        results.append({'scenario':'Existing session uses current database role','pass':True})
        assert sql('SELECT COUNT(*) FROM log_perubahan_role',database)=='1'
        results.append({'scenario':'Role change recorded exactly once','pass':True})
        migration=(ROOT/'database/migrations/20261214_integrity.sql').read_text().replace('USE ocep_db;',f'USE `{database}`;')
        sql(migration,database); sql(migration,database)
        roles_migration=(ROOT/'database/migrations/20261214_roles.sql').read_text().replace('USE ocep_db;',f'USE `{database}`;')
        sql(roles_migration,database); sql(roles_migration,database)
        results.append({'scenario':'Migration can be reapplied without data loss','pass':sql('SELECT COUNT(*) FROM pendaftaran_mhs',database)=='3'})
        sql((ROOT/'database/migrations/20261214_rollback.sql').read_text().replace('USE ocep_db;',f'USE `{database}`;'),database)
        sql(migration,database)
        sql((ROOT/'database/migrations/20261214_roles_rollback.sql').read_text().replace('USE ocep_db;',f'USE `{database}`;'),database)
        sql(roles_migration,database)
        results.append({'scenario':'Additive rollback and reapply preserve records','pass':sql('SELECT COUNT(*) FROM absensi',database)=='1'})
        sql('DELETE FROM login_attempts',database)
        for i in range(12):
            anonymous.post('auth.php','login',identifier='wrong@budiluhur.ac.id',password='wrong',expected=401,label=f'Failed login attempt {i+1}')
        anonymous.post('auth.php','login',identifier='wrong@budiluhur.ac.id',password='wrong',expected=429,label='Brute-force limit enforced')
        sql('DELETE FROM login_attempts',database)
        STATE.write_text(json.dumps({'database':database,'password':password,'pid':process.pid,'base':BASE,'period':period,'classId':cls,'meetingId':meeting,'studentId':uid}),encoding='utf-8')
    finally:
        if sys.exc_info()[0]:
            process.terminate()
        REPORT.parent.mkdir(exist_ok=True)
        REPORT.write_text(json.dumps(results, indent=2),encoding='utf-8')
        print(json.dumps({'passed':sum(r['pass'] for r in results),'total':len(results),'database':database,'server_pid':process.pid}))
