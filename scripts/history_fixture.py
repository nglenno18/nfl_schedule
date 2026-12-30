"""Fake Firebase at the browser boundary. Never contacts Firebase or uses real credentials."""
import hashlib
import re
from pathlib import Path

def mock_account(page, initial="owner"):
    digest = hashlib.sha256(b"owner@example.test").hexdigest()
    source = (Path(__file__).resolve().parents[1] / "js/history-access.js").read_text()
    source = re.sub(r'const ownerDigest = "[^"]+";', f'const ownerDigest = "{digest}";', source)
    page.route("**/js/history-access.js*", lambda r: r.fulfill(content_type="text/javascript", body=source))
    modules = {
        "app": "export const initializeApp = () => ({});",
        "firestore": """export const initializeFirestore = () => ({}), persistentLocalCache = () => ({}),
            doc = () => ({}), onSnapshot = () => () => {};""",
        "auth": """
            export const getAuth = () => ({});
            export function onAuthStateChanged(auth, callback) {
              window.testAccount = id => callback(id ? { uid:id, displayName:id } : null);
              if (INITIAL !== "deferred") window.testAccount(INITIAL);
            }
            export async function getIdTokenResult({uid}) {
              if (uid === 'slow') await new Promise(resolve => window.finishToken = resolve);
              if (uid === 'error') throw Error('Offline');
              return {signInProvider:'google.com', claims:{sub:uid, email_verified:uid !== 'unverified',
                email:uid === 'other' ? 'other@example.test' : 'Owner@Example.test'}};
            }
        """.replace("INITIAL", repr(initial))
    }
    for key, body in modules.items():
        page.route("https://www.gstatic.com/firebasejs/*/firebase-"+key+".js",
                   lambda r, *, body=body: r.fulfill(content_type="text/javascript",body=body,
                                                 headers={"Access-Control-Allow-Origin":"*"}))


def expand_team_filters(page):
    """Open the optional native controls alongside the shared team picker."""
    summary = page.locator("#past .archive-refine summary")
    summary.wait_for()
    if not page.locator("#past .archive-refine[open]").count():
        summary.click()
