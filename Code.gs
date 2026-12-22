const KEY = 'golf';

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const json = sync(JSON.stringify(body.ops), JSON.stringify(body.init));
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

// 各スマホの変更を1件ずつ反映し、最新の状態を返す
function sync(opsJson, initJson) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const store = PropertiesService.getScriptProperties();
    const state = JSON.parse(store.getProperty(KEY) || initJson);
    JSON.parse(opsJson).forEach(op => apply_(state, op));
    const json = JSON.stringify(state);
    store.setProperty(KEY, json);
    return json;
  } finally {
    lock.releaseLock();
  }
}

function apply_(state, op) {
  const path = op[0], val = op[1];
  if (path === 'reset') { Object.assign(state, val); return; }
  if (path === 'done') {
    const hole = state.holes[val[0]];
    hole.s = hole.s.map(v => v === null ? val[1] : v);
    hole.done = true;
    return;
  }
  const keys = path.split('.'), last = keys.pop();
  keys.reduce((o, k) => o[k], state)[last] = val;
}
