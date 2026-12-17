import hashlib
import re
import sqlite3
from flask import Blueprint, jsonify, request
from db import get_db, log_security_event
from routes.audit import log_security_audit
from routes.rate_limit import auth_rate_limiter, get_client_ip, rate_limit_response

ctf_bp = Blueprint('ctf', __name__, url_prefix='/api/ctf')

# React Arena challenge IDs are s<stage>-c<challenge>, stages/challenges 1-10.
ARENA_CHALLENGE_ID_RE = re.compile(r'^s(10|[1-9])-c(10|[1-9])$')
ARENA_MIN_POINTS = 100
ARENA_MAX_POINTS = 300

def hash_flag(plain_flag: str) -> str:
    """Computes SHA-256 digest of normalized flag string."""
    return hashlib.sha256(plain_flag.strip().encode('utf-8')).hexdigest()


# Server-side Arena catalogue. Only SHA-256 hashes of normalized flags are stored here;
# the browser sends the submitted flag and the backend decides points and title.
ARENA_CHALLENGES = {
    's1-c1': {'stage_id': 1, 'title': 'Robots.txt Recon', 'points': 100, 'flag_hash': '6fe85c231d147930b0af5b8592876a3b8a21d6db628bd9fe8a06c5d600c6dec8'},
    's1-c2': {'stage_id': 1, 'title': 'DNS TXT Record Leak', 'points': 100, 'flag_hash': '50087c834bcbc28fe32bb177520cc3ec302e847a676fec78a53eeae552b42f7b'},
    's1-c3': {'stage_id': 1, 'title': 'WHOIS Contact Pivot', 'points': 100, 'flag_hash': '8040b7c6cd76bf57cc2e6bf68e459dbb7709dc27edff514c81f81bce435ba351'},
    's1-c4': {'stage_id': 1, 'title': 'Git Config Exposure', 'points': 120, 'flag_hash': 'e7936ac62ef3fe070ce41ca8c86b642f7bb77b8ba5ac6f4cb75d03013e69b676'},
    's1-c5': {'stage_id': 1, 'title': 'Subdomain Enumeration Log', 'points': 120, 'flag_hash': '73d6699ff269ac06f593d560fc8870d8d616fbf67c95120512bf8651587e0adb'},
    's1-c6': {'stage_id': 1, 'title': 'HTML Source Comment', 'points': 100, 'flag_hash': 'c70e7f574ff1766a3089b6c07ff916ae74a871c23ef7782c4ce7bb69d3050b6a'},
    's1-c7': {'stage_id': 1, 'title': 'HTTP Response Header Leak', 'points': 120, 'flag_hash': '21c8d1cc1b5e8ae91edd0881d36653895b1bff042cc9b48da56ac069ad6bda85'},
    's1-c8': {'stage_id': 1, 'title': 'Leaked .env Backup', 'points': 140, 'flag_hash': '1cf7d04e5869e346f4ed9691f82fa9ea749d220ceae8fcb98d8a833e5554dcc3'},
    's1-c9': {'stage_id': 1, 'title': 'Security.txt Recon', 'points': 130, 'flag_hash': 'd764f449ab0984d7dd4053973ef4102555e5431c83649f1676f51c19eb3896bd'},
    's1-c10': {'stage_id': 1, 'title': 'OSINT Employee Badge', 'points': 150, 'flag_hash': '9a72d315a20b1b53a1eb111489fe0187ab0c1846041f2eae8f8401e981faf6f6'},
    's2-c1': {'stage_id': 2, 'title': 'SQLi Auth Bypass 101', 'points': 120, 'flag_hash': '6580f287bca00811c19bcc5bcd39326630d409b031c3e6d41a464e91cec89a13'},
    's2-c2': {'stage_id': 2, 'title': 'Reflected XSS Probe', 'points': 120, 'flag_hash': '25afe6219e8a83eab04b85488cf98f5d5eb7774585cd46ee721cb2afb427aefc'},
    's2-c3': {'stage_id': 2, 'title': 'IDOR Profile Enumeration', 'points': 130, 'flag_hash': 'e87b6e65c41ae32f0ecb13cdf573eaa3ec350b269900541105359dda74ea6fd7'},
    's2-c4': {'stage_id': 2, 'title': 'Client-Side JS Secret', 'points': 110, 'flag_hash': 'cb58916ef1449df0fa9f8b4886f3234a3071ff8b0ccf2e2d82e36224b3f6a7d1'},
    's2-c5': {'stage_id': 2, 'title': 'Cookie Role Tampering', 'points': 140, 'flag_hash': 'f188525e4ec1496c8dcff1271c2a97c99072bd37d412bd82dae360a7e86fbf15'},
    's2-c6': {'stage_id': 2, 'title': 'Directory Traversal Read', 'points': 150, 'flag_hash': '73377b1b7f74453ab240d584d7ad3d4ffe35a1aa87c69a49bd41a65a77a84ea5'},
    's2-c7': {'stage_id': 2, 'title': 'HTTP Header Spoofing', 'points': 150, 'flag_hash': '28a4e69a8408847694ecabb12a04caa7ac77bb068c769597eb7f72263c6099fb'},
    's2-c8': {'stage_id': 2, 'title': 'Hidden Form Field Price Hack', 'points': 120, 'flag_hash': '44284dd2ab252aa5c196bd19f2757b1347af2060b4fa558806ad12c4342c3e7b'},
    's2-c9': {'stage_id': 2, 'title': 'Open Redirect Parameter', 'points': 140, 'flag_hash': 'db376e3d3ac9bde36fdf5c8a18b6b0620ad7d2e15885b1dcac58d84d5de58a66'},
    's2-c10': {'stage_id': 2, 'title': 'Default Admin Credentials', 'points': 130, 'flag_hash': 'ac297fdb0d4e8513ff0b4660761cb24a08503bb0bd2ff38f9c79045fdf81c43c'},
    's3-c1': {'stage_id': 3, 'title': 'Base64 Intercept', 'points': 100, 'flag_hash': '9a529de121effc3fd207d7f17f88ac75d942db550a5d12070143c32a92511c82'},
    's3-c2': {'stage_id': 3, 'title': 'Hexadecimal Dump', 'points': 100, 'flag_hash': '7055744964eb4391d8a40f0b745f3528f7f4f4a55bac526806365198398d22ee'},
    's3-c3': {'stage_id': 3, 'title': 'Binary Bitstream', 'points': 110, 'flag_hash': '57e4bfe617ad3679bf92c8e2c0d8b29d18a876939b36d6847a95f1f71392bb11'},
    's3-c4': {'stage_id': 3, 'title': 'Caesar Shift +7', 'points': 120, 'flag_hash': '0ebf32bf42c1ea8e2996a83795546e93953153e98720e07c47b945a2a4283e47'},
    's3-c5': {'stage_id': 3, 'title': 'ROT13 Classic', 'points': 110, 'flag_hash': 'f31022cb287a7b0a6bc33db1e38fef79259c8da55aede2f14ce5f700a7076fb1'},
    's3-c6': {'stage_id': 3, 'title': 'Single-Byte XOR Key', 'points': 150, 'flag_hash': '8a4326028f2b2bfe7dfa499f31a2db9338165521cb5daaa874f51e3256f8bf27'},
    's3-c7': {'stage_id': 3, 'title': 'Repeating-Key XOR', 'points': 170, 'flag_hash': 'e1608779df6d4758a8d91e4df515feb8b90483cdd680cdc699692d5a16fc0c13'},
    's3-c8': {'stage_id': 3, 'title': 'Multi-Layer Encoding', 'points': 160, 'flag_hash': '54d2668cafc841e1bd40968aaed0395607d5f61f77e2391b2e61da5c4bdae32a'},
    's3-c9': {'stage_id': 3, 'title': 'Small-Prime RSA', 'points': 200, 'flag_hash': 'dc8a9041a160277b09a377b90a5ec5ea1761b3f1cfb279f57e7c987aae303f69'},
    's3-c10': {'stage_id': 3, 'title': 'Base64 + Caesar Combo', 'points': 180, 'flag_hash': 'ab57c6260d2e1aa4d17e44ae1a74f0b9ffe8d6ed30eed9907a430bc5b0e17448'},
    's4-c1': {'stage_id': 4, 'title': 'Cleartext HTTP Basic Auth', 'points': 150, 'flag_hash': '45bd17ba115f7cfc48a9a179f286f767c5c9cee910ee71f7093b4dce2ae4ba3c'},
    's4-c2': {'stage_id': 4, 'title': 'DNS Exfiltration Beacon', 'points': 160, 'flag_hash': 'a7ad4d7d50e2c40008d510a1bd8ae312e0f9c3d284d73bb2be37833103653b90'},
    's4-c3': {'stage_id': 4, 'title': 'Rogue Listening Port', 'points': 150, 'flag_hash': '3ce02a80a1fd6063b129a268cd84b3cfbe14444d64b119c0569083339eaa39ec'},
    's4-c4': {'stage_id': 4, 'title': 'ICMP Ping Tunnel Payload', 'points': 160, 'flag_hash': '897f33b7d3381e268e602675f90eb8acf56a980cf832e9dfdb024a6edeed4f1c'},
    's4-c5': {'stage_id': 4, 'title': 'FTP Cleartext Credentials', 'points': 130, 'flag_hash': '897afd277b70d73001b69bcd57e6669f4bd890cc5f8f3e5425d294115f5b833e'},
    's4-c6': {'stage_id': 4, 'title': 'ARP Spoofing Alert', 'points': 160, 'flag_hash': 'd083fe17c1f9b04fd05e9d2694e9809afe11d930048433cd3e65c5edb2bb58c1'},
    's4-c7': {'stage_id': 4, 'title': 'User-Agent C2 Beacon', 'points': 160, 'flag_hash': '3d79827f22e456792040df1e3e9fef84d7727eb960701877fe5892a01d59ac6d'},
    's4-c8': {'stage_id': 4, 'title': 'TLS SNI Anomaly', 'points': 170, 'flag_hash': 'a84cb6a154896c5716b7cf001997e96ce210d3a3a586c9031d60ccf628bdf7c1'},
    's4-c9': {'stage_id': 4, 'title': 'SSH Brute Force Source', 'points': 170, 'flag_hash': 'eac15079b5ffe6ab4fcac04daffcef1edee62112a74c8b3f43fdce59456fb9e7'},
    's4-c10': {'stage_id': 4, 'title': 'SYN Scan Fingerprinting', 'points': 180, 'flag_hash': '122f98dedfed211cbd77d68c4964e986e2cc8d761c9761faa17f5014f1f80587'},
    's5-c1': {'stage_id': 5, 'title': 'JWT Role Elevation', 'points': 160, 'flag_hash': 'a2eb23ab3feb18e9793fb90258edb8b645f82477f2f40c24a115c63cd4afc459'},
    's5-c2': {'stage_id': 5, 'title': 'Session Cookie Prediction', 'points': 160, 'flag_hash': '6eea4643cb1cd7e2933989f242c6fb13cb57e5559633266f92c391ec697ce0e1'},
    's5-c3': {'stage_id': 5, 'title': 'JWT Base64 Secret Leak', 'points': 150, 'flag_hash': '811cf4a3c98e0f2df9359e251a96789bd3fd2a1c11ef4f7a31b7d5ad438b5cd3'},
    's5-c4': {'stage_id': 5, 'title': 'Password Reset Token Leak', 'points': 160, 'flag_hash': '0e3790e25e77761491e7fd93a27668c2be8c3137f0ac08b269562d2451799b01'},
    's5-c5': {'stage_id': 5, 'title': '2FA Backup Code Exposure', 'points': 160, 'flag_hash': 'ef2e522dc768f018bca4c1ca73e97f25621aff2373a51df9406bf08f73bf8f1f'},
    's5-c6': {'stage_id': 5, 'title': 'Weak Admin PIN Bypass', 'points': 140, 'flag_hash': '2bd1bae68d743dcc07df38444522d95b1f3d0d304b8063dd203c314b3a12f0b6'},
    's5-c7': {'stage_id': 5, 'title': 'Admin Header Impersonation', 'points': 170, 'flag_hash': 'd7f37ef930dc8fa403b29b7337b6a1a149958b951e5225006af5b2984906c514'},
    's5-c8': {'stage_id': 5, 'title': 'JWT Admin Flag Claim', 'points': 170, 'flag_hash': '3c17401eb1bbf3fc3b9d5af98ab3ecb4daa312941b03dc5048c370396e37524d'},
    's5-c9': {'stage_id': 5, 'title': 'Debug Cookie Override', 'points': 160, 'flag_hash': 'b2a92c4af46f7d69c1277b42889f55225a42efd8c2f2ce3d1a06f9539d124089'},
    's5-c10': {'stage_id': 5, 'title': 'OAuth Callback Token', 'points': 200, 'flag_hash': 'f4f8c0dac11a8502590b687f8a1561291ad2dabe6bcbe82c7b1032c0b76126de'},
    's6-c1': {'stage_id': 6, 'title': 'Sudoers NOPASSWD Audit', 'points': 170, 'flag_hash': '2dfd4f80d68f2c8c98514e7ac1e155364496214ddcf06b6ee1596601961bcd5d'},
    's6-c2': {'stage_id': 6, 'title': 'SUID Binary Discovery', 'points': 180, 'flag_hash': 'ff220c1b5f877cee40aed966112a0103e9521aae6babfad3911cee395c182552'},
    's6-c3': {'stage_id': 6, 'title': 'Cron Job Writable Script', 'points': 180, 'flag_hash': '28f8db019cf46c3797fb444997386e7d269edf3708d91bd0c1dec04f753d68d6'},
    's6-c4': {'stage_id': 6, 'title': 'Bash History Credential Leak', 'points': 150, 'flag_hash': 'be42476ad744d04c834a900713563280734969cca69d3aee42ca1f33df0e36da'},
    's6-c5': {'stage_id': 6, 'title': 'SSH Private Key Exposure', 'points': 170, 'flag_hash': '4ab5024f02d29f8a8a215c75846b92e47f486c922fbd31cf9a6d732225a7b3d8'},
    's6-c6': {'stage_id': 6, 'title': 'Docker Socket Escape Check', 'points': 200, 'flag_hash': '4ae504469e4d2430231d2974ce266ccf787ddc7abf8bcd51361393a81b6b0a86'},
    's6-c7': {'stage_id': 6, 'title': 'World-Writable /etc/passwd Audit', 'points': 180, 'flag_hash': '3fe556e0d023106c3977860bb10047c5c95c58315816d18b6ff74e6a5ff4077d'},
    's6-c8': {'stage_id': 6, 'title': 'PATH Hijacking Vulnerability', 'points': 190, 'flag_hash': '2066e162ea4d0c856f7c27502ad9223bd084a8ae1e38f933fdbd07e7f80cf97e'},
    's6-c9': {'stage_id': 6, 'title': 'Environment Variable Secret', 'points': 150, 'flag_hash': '68d0728fc86dbc7fabb37dae8d5fb79aae0be74bc3e12883527b92787328b742'},
    's6-c10': {'stage_id': 6, 'title': 'Capabilities CAP_SETUID', 'points': 210, 'flag_hash': '9fd9b1340b19ba848fb0a2cf319a710f2ce904f2d53ed1dd0a97182e20800963'},
    's7-c1': {'stage_id': 7, 'title': 'Strings in Binary Blob', 'points': 160, 'flag_hash': '68091076679ab929eda3afa34d5a32fdacfebea7683924ee904574c0005041fa'},
    's7-c2': {'stage_id': 7, 'title': 'EXIF GPS & Comment Stego', 'points': 170, 'flag_hash': '931d36646c70264160e074a9fe3f41446482170e5c8f499482c57739e7ba35c5'},
    's7-c3': {'stage_id': 7, 'title': 'Base64 PowerShell Script', 'points': 180, 'flag_hash': '3e1f0c15e139fdddc6b84478fda3ec7f731634b0e98f7c3019046594376651df'},
    's7-c4': {'stage_id': 7, 'title': 'Deleted File Recovery Note', 'points': 190, 'flag_hash': 'c0d3c01e06b58267ee1a5f77717f44c3b0e914959821e6ea1a69db15fd35e25d'},
    's7-c5': {'stage_id': 7, 'title': 'PNG Appended Archive', 'points': 200, 'flag_hash': 'c9be03369f0201bea7da9bd0f43b24a3cf03274f627fe52e66d4c7e558c077aa'},
    's7-c6': {'stage_id': 7, 'title': 'Windows Registry Run Key', 'points': 170, 'flag_hash': '3031a3b29dfe20f220ccbe693e562feec8e68ae1a7c5b95ef5f2e003fba4c3d7'},
    's7-c7': {'stage_id': 7, 'title': 'Zero-Width Unicode Stego', 'points': 200, 'flag_hash': '0e294179b72a9af5f6b7db118974feddfdb8fcfdf6cfbac5b49f1e8212c30944'},
    's7-c8': {'stage_id': 7, 'title': 'Zip File Header Magic', 'points': 170, 'flag_hash': 'a0b715d269e1b88e273d4ee3bd3bf3d5b1f190b90316fb11de7589047dd11acc'},
    's7-c9': {'stage_id': 7, 'title': 'Browser History SQLite Dump', 'points': 180, 'flag_hash': 'b02e060c6729ec1ca7fefe0bcb6d5252844b5dc50e4c4176ac1636916c892525'},
    's7-c10': {'stage_id': 7, 'title': 'Timestomping MACE Anomaly', 'points': 210, 'flag_hash': '2b5e38c0aeee83f82ebbb92cbbbc093fc2a4faf4dba3190827b1fd5eb72b188e'},
    's8-c1': {'stage_id': 8, 'title': 'Hardcoded Serial Check', 'points': 180, 'flag_hash': 'f64822fc0617fefc72cb3bf2e123342c77ce9ee103bb675b10996a41c5eb065a'},
    's8-c2': {'stage_id': 8, 'title': 'Integer Arithmetic Gate', 'points': 190, 'flag_hash': 'f045e12f04e92a921cb380c9bf65b431fa0e8e1ca9c0cb6aab784a09ab3b6ad3'},
    's8-c3': {'stage_id': 8, 'title': 'Bitwise XOR Keygen', 'points': 200, 'flag_hash': '19ee09a81e63a45fa74c57301146952934d34e99dc963e5a2bb1a376f67a51e8'},
    's8-c4': {'stage_id': 8, 'title': 'Length & Prefix Validator', 'points': 180, 'flag_hash': '5a1131962134c4aa8073255bdb66b45dbfd0ca7c386b62fbacd35cfefd4e3fc8'},
    's8-c5': {'stage_id': 8, 'title': 'ASCII Sum Checksum', 'points': 200, 'flag_hash': 'c7814e791ba6dd450c1f18bfb45caad590c8eb7d77a18a140c1532f5aa4bf816'},
    's8-c6': {'stage_id': 8, 'title': 'x86 Register Trace', 'points': 210, 'flag_hash': '655940956cba266ea1e78146193f3e8c6199a8c0e6b73fd226f296d75d7109b6'},
    's8-c7': {'stage_id': 8, 'title': 'Reversed String Password', 'points': 180, 'flag_hash': '26f397920a9343f8284329db6ece17aaa92f3e05e19aa33853317cd546f0b98d'},
    's8-c8': {'stage_id': 8, 'title': 'Modulo Trap Condition', 'points': 200, 'flag_hash': 'b3cd76a1b6a642bedff1d4c8de0ce2a28faa8ada6df330cdde77a0844dadce2c'},
    's8-c9': {'stage_id': 8, 'title': 'Anti-Debug Flag Bypass', 'points': 210, 'flag_hash': '302614796a3a8be5296d896255951852465772630be3f0627e87b382920f7000'},
    's8-c10': {'stage_id': 8, 'title': 'Stack Canary Value', 'points': 230, 'flag_hash': '45237e9ed9b26910292d4914cdf65bfa413722d7f1fcaba458d80b8b7b798bb6'},
    's9-c1': {'stage_id': 9, 'title': 'Cloud Metadata SSRF', 'points': 200, 'flag_hash': 'a1257d7518d9158e7242450cb171382dd6e96c2b042cd142bda8b8075dd879e8'},
    's9-c2': {'stage_id': 9, 'title': 'Public S3 Bucket Listing', 'points': 170, 'flag_hash': '7243238a81652c3f0080812359b798030f8efdc305d998867bcaecc73faa1280'},
    's9-c3': {'stage_id': 9, 'title': 'GraphQL Introspection Leak', 'points': 200, 'flag_hash': 'aabd4742b0ec82987cb1543d58c713b8db78aea3b291ecd40027d73266fd8c32'},
    's9-c4': {'stage_id': 9, 'title': 'BOLA / API Object Enumeration', 'points': 180, 'flag_hash': '5d4e1788f21117095635ee978ec786fa2f5285d70e82fd83e3d67913625e4d2f'},
    's9-c5': {'stage_id': 9, 'title': 'Swagger / OpenAPI Exposure', 'points': 170, 'flag_hash': '07462ff300fc3b8bdffd40661b8c7cd402b7a82029f34229b6fcf881a905fb23'},
    's9-c6': {'stage_id': 9, 'title': 'Kubernetes Secret Manifest', 'points': 190, 'flag_hash': '982563ee2942cc3269e626786d44e7887dfa1539e3a71603ec1796a79eb8160e'},
    's9-c7': {'stage_id': 9, 'title': 'CORS Wildcard Misconfig', 'points': 180, 'flag_hash': '5bffd3cd52f864f6bd47ce9c297e53b78a31fcb32d10516da51d31f301089bea'},
    's9-c8': {'stage_id': 9, 'title': 'AWS IAM Policy Wildcard', 'points': 180, 'flag_hash': '605332243acd3d0a76498d60446ec81a954fb1d0647e0fb863dc1ed083e9eccd'},
    's9-c9': {'stage_id': 9, 'title': 'Rate Limit Bypass Header', 'points': 200, 'flag_hash': '562f65155a1417c8bf5bc4f400f8588806b4ae3afe3cc387b566f1a1b5f93051'},
    's9-c10': {'stage_id': 9, 'title': 'CI/CD Pipeline Env Leak', 'points': 210, 'flag_hash': '4d5136db4debc41880dd09eca106abcd47054a0234a9ce9cb5d0fa32b431fa32'},
    's10-c1': {'stage_id': 10, 'title': 'Boss I: Incident Triage Log', 'points': 250, 'flag_hash': 'e76bed2e10b718546566a123fdd51148815577e64fe3c6f7c7f82f653a60349a'},
    's10-c2': {'stage_id': 10, 'title': 'Boss II: Vault SQLi + Admin', 'points': 250, 'flag_hash': 'f80bd468f06d5ad4592bcdaf7ebf95cec20c8cb072029184246f892a378860c9'},
    's10-c3': {'stage_id': 10, 'title': 'Boss III: XOR C2 Config', 'points': 250, 'flag_hash': 'cdb12e87a969945d4165932337e63f56abf5a0557a863fd2a101a3297f317183'},
    's10-c4': {'stage_id': 10, 'title': 'Boss IV: Kill-Switch Keygen', 'points': 260, 'flag_hash': 'da938e856c69439818fc67bd063c7d1b6aac8940a85a9d953f10b9f0bbb64986'},
    's10-c5': {'stage_id': 10, 'title': 'Boss V: JWT Sovereign Override', 'points': 260, 'flag_hash': 'ba197626904a1dbbb4eee90ce4b7f0392073ba426f803036b6c795b1f8b6f622'},
    's10-c6': {'stage_id': 10, 'title': 'Boss VI: Lateral Movement PCAP', 'points': 260, 'flag_hash': '7832b33f03b25b47a09ca13eb9e5f6f4f027441235c9636fb691b67037c161bb'},
    's10-c7': {'stage_id': 10, 'title': 'Boss VII: Cloud IAM Pivot', 'points': 270, 'flag_hash': '1ce442368ef3182ec16be211c6415b6077e1226719e88ad2f9d79d7e62419806'},
    's10-c8': {'stage_id': 10, 'title': 'Boss VIII: Memory Forensics YARA', 'points': 270, 'flag_hash': '52a117a69bc43648901d66e636388a3fcfe166ec24a0e2d6af044a3aa3372edb'},
    's10-c9': {'stage_id': 10, 'title': 'Boss IX: Multi-Stage RSA', 'points': 280, 'flag_hash': '0447a0d59e3ba0c21dec21047bf60c1d55c6a759f28e61b308634bc67d3f6e58'},
    's10-c10': {'stage_id': 10, 'title': 'Boss X: CyberFortress Sovereign Flag', 'points': 300, 'flag_hash': '9f64769a640383ee9eda872de6b708b26a44aa48639543d8178f583891e951aa'},
}

@ctf_bp.route('/challenges', methods=['GET'])
def get_challenges():
    """
    Returns available CTF challenges WITHOUT exposing flag hashes.
    Includes solved status for each challenge.
    """
    db = get_db()
    challenges = db.execute(
        '''SELECT challenge_id, challenge_title, description, difficulty, points, hint
           FROM ctf_challenges
           ORDER BY points ASC'''
    ).fetchall()

    solved_ids = {
        row['challenge_id']
        for row in db.execute('SELECT DISTINCT challenge_id FROM ctf_scores').fetchall()
    }

    result = []
    for c in challenges:
        c_dict = dict(c)
        c_dict['is_solved'] = c_dict['challenge_id'] in solved_ids
        result.append(c_dict)

    return jsonify({
        'status': 'success',
        'count': len(result),
        'challenges': result
    }), 200

@ctf_bp.route('/submit', methods=['POST'])
def submit_flag():
    """
    Validates a submitted CTF flag against the challenge's SHA-256 hash.
    Upon successful solve, records points in ctf_scores once per challenge
    and emits a SOC audit event.
    """
    client_ip = get_client_ip()
    allowed, retry_after = auth_rate_limiter.check('ctf_submit', client_ip)
    if not allowed:
        return rate_limit_response(retry_after)

    data = request.get_json(silent=True) or {}
    raw_challenge_id = data.get('challenge_id')
    flag_input = (data.get('flag') or data.get('answer') or '').strip()

    if raw_challenge_id is None or not flag_input:
        return jsonify({
            'status': 'error',
            'message': 'Both challenge_id and flag are required.'
        }), 400

    try:
        challenge_id = int(raw_challenge_id)
    except (ValueError, TypeError):
        return jsonify({'status': 'error', 'message': 'challenge_id must be an integer.'}), 400

    db = get_db()
    challenge = db.execute(
        '''SELECT challenge_id, challenge_title, points, flag_hash
           FROM ctf_challenges
           WHERE challenge_id = ?''',
        (challenge_id,)
    ).fetchone()

    if not challenge:
        auth_rate_limiter.record_failure('ctf_submit', client_ip)
        return jsonify({'status': 'error', 'message': f'Challenge #{challenge_id} not found.'}), 404

    # Hash submitted flag and verify
    submitted_hash = hash_flag(flag_input)

    if submitted_hash == challenge['flag_hash']:
        # Correct flag! Award points strictly once per challenge_id
        already_solved = db.execute(
            'SELECT score_id FROM ctf_scores WHERE challenge_id = ?',
            (challenge_id,)
        ).fetchone() is not None

        points_awarded = 0
        if not already_solved:
            try:
                db.execute(
                    'INSERT INTO ctf_scores (challenge_id, score) VALUES (?, ?)',
                    (challenge_id, challenge['points'])
                )
                db.commit()
                points_awarded = challenge['points']

                # Cross-Feature Integration: Log flag capture to SOC dashboard
                log_security_event(
                    'CTF Flag Captured',
                    'Low',
                    f'User solved CTF Challenge #{challenge_id} ("{challenge["challenge_title"]}") and earned {challenge["points"]} XP.',
                    'Reviewed'
                )
            except sqlite3.IntegrityError:
                db.rollback()
                already_solved = True
                points_awarded = 0

        message = (
            f'Challenge "{challenge["challenge_title"]}" already solved. No duplicate points awarded.'
            if already_solved
            else f'Congratulations! Flag captured for "{challenge["challenge_title"]}".'
        )
        return jsonify({
            'status': 'success',
            'correct': True,
            'challenge_id': challenge_id,
            'challenge_title': challenge['challenge_title'],
            'points_awarded': points_awarded,
            'already_solved': already_solved,
            'message': message
        }), 200
    else:
        auth_rate_limiter.record_failure('ctf_submit', client_ip)
        log_security_audit('ctf_invalid_flag', challenge_id=challenge_id, path=request.path)
        log_security_event(
            'CTF Flag Attempt Failed',
            'Medium',
            f'Incorrect CTF flag submitted for Challenge #{challenge_id} ("{challenge["challenge_title"]}").',
            'Open'
        )
        return jsonify({
            'status': 'error',
            'correct': False,
            'challenge_id': challenge_id,
            'message': 'Incorrect flag. Check the cipher, headers, or logs and try again.'
        }), 400

@ctf_bp.route('/stats', methods=['GET'])
def get_ctf_stats():
    """
    Returns total score, solved challenges count, and leaderboard statistics.
    """
    db = get_db()
    total_challenges = db.execute('SELECT COUNT(*) FROM ctf_challenges').fetchone()[0]
    total_score_row = db.execute('SELECT COALESCE(SUM(score), 0) as total FROM ctf_scores').fetchone()
    total_score = total_score_row['total']

    solved_rows = db.execute(
        '''SELECT s.score_id, s.challenge_id, c.challenge_title, s.score, s.completion_date
           FROM ctf_scores s
           JOIN ctf_challenges c ON s.challenge_id = c.challenge_id
           ORDER BY s.score_id DESC'''
    ).fetchall()

    return jsonify({
        'status': 'success',
        'metrics': {
            'total_score': total_score,
            'challenges_solved': len(solved_rows),
            'total_challenges': total_challenges,
            'completion_rate_pct': round((len(solved_rows) / max(total_challenges, 1)) * 100, 1)
        },
        'completed_challenges': [dict(r) for r in solved_rows]
    }), 200


@ctf_bp.route('/arena/progress', methods=['GET'])
def get_arena_progress():
    """Returns all solved 10-stage CTF Arena challenges and cumulative score from SQLite."""
    db = get_db()
    rows = db.execute(
        '''SELECT challenge_key, stage_id, challenge_title, points, solved_at
           FROM ctf_arena_progress
           ORDER BY solved_at ASC'''
    ).fetchall()
    solved_ids = [r['challenge_key'] for r in rows]
    total_score = sum(r['points'] for r in rows)
    return jsonify({
        'status': 'success',
        'solved_ids': solved_ids,
        'total_score': total_score,
        'count': len(solved_ids),
    }), 200


@ctf_bp.route('/arena/solve', methods=['POST'])
def solve_arena_challenge():
    """Verify an Arena flag on the server, then persist fixed points in SQLite."""
    client_ip = get_client_ip()
    allowed, retry_after = auth_rate_limiter.check('ctf_arena_solve', client_ip)
    if not allowed:
        return rate_limit_response(retry_after)

    data = request.get_json(silent=True) or {}
    challenge_key = str(data.get('challenge_id') or '').strip()
    submitted_flag = str(data.get('flag') or '').strip()

    challenge = ARENA_CHALLENGES.get(challenge_key)
    if challenge is None:
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({'status': 'error', 'correct': False, 'message': 'Unknown Arena challenge.'}), 404

    if not submitted_flag:
        return jsonify({'status': 'error', 'correct': False, 'message': 'flag is required.'}), 400

    submitted_hash = hashlib.sha256(submitted_flag.lower().encode('utf-8')).hexdigest()
    if submitted_hash != challenge['flag_hash']:
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        log_security_audit('ctf_arena_invalid_flag', challenge_id=challenge_key, path=request.path)
        log_security_event(
            'CTF Flag Attempt Failed',
            'Medium',
            f'Incorrect CTF flag submitted for Stage {challenge["stage_id"]} "{challenge["title"]}" ({challenge_key}).',
            'Open'
        )
        return jsonify({
            'status': 'error',
            'correct': False,
            'message': 'Incorrect flag. Inspect the lab output and try again.'
        }), 400

    stage_id = challenge['stage_id']
    challenge_title = challenge['title']
    points = challenge['points']

    db = get_db()
    existing = db.execute(
        'SELECT challenge_key FROM ctf_arena_progress WHERE challenge_key = ?',
        (challenge_key,)
    ).fetchone()

    already_solved = existing is not None
    if not already_solved:
        db.execute(
            '''INSERT INTO ctf_arena_progress (challenge_key, stage_id, challenge_title, points)
               VALUES (?, ?, ?, ?)''',
            (challenge_key, stage_id, challenge_title, points)
        )
        db.commit()
        log_security_event(
            'CTF Flag Captured',
            'Low',
            f'Stage {stage_id} CTF solved: "{challenge_title}" ({challenge_key}) +{points} XP.',
            'Reviewed'
        )

    rows = db.execute('SELECT challenge_key, points FROM ctf_arena_progress').fetchall()
    return jsonify({
        'status': 'success',
        'correct': True,
        'already_solved': already_solved,
        'points_awarded': 0 if already_solved else points,
        'solved_ids': [r['challenge_key'] for r in rows],
        'total_score': sum(r['points'] for r in rows),
    }), 200


@ctf_bp.route('/arena/progress', methods=['DELETE'])
def reset_arena_progress():
    """Clears 10-stage CTF Arena progress in SQLite when user explicitly resets."""
    db = get_db()
    db.execute('DELETE FROM ctf_arena_progress')
    db.commit()
    return jsonify({'status': 'success', 'solved_ids': [], 'total_score': 0}), 200
