/* =========================================================
   server.js - 점진적 과부하 가이드 웹 서버
   Node.js + Express

   하는 일
     (1) HTML/CSS/JS 정적 파일을 내보낸다
     (2) 로그인을 처리한다 (test / admin)
     (3) 운동 기록을 서버에 저장하고 돌려준다
     (4) 관리자에게는 전체 사용자의 기록을 보여 준다

   실행 : node server.js  →  http://localhost:3000
   ========================================================= */

const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

/* ---------------------------------------------------------
   1. 데이터 파일 위치
   배포 직후에는 data/ 안의 기본 데이터로 시작한다.
   --------------------------------------------------------- */
const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const RECORDS_FILE = path.join(DATA_DIR, "records.json");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}

/* 기록은 자주 읽고 쓰므로 메모리에 올려 두고, 바뀔 때마다 파일에도 남긴다. */
let users = readJson(USERS_FILE);
let records = readJson(RECORDS_FILE);

function saveRecords() {
  try {
    writeJson(RECORDS_FILE, records);
  } catch (err) {
    /* 읽기 전용 환경에서는 파일 저장이 막힐 수 있다.
       그래도 서버가 살아 있는 동안에는 메모리의 기록으로 계속 동작한다. */
    console.log("기록 파일 저장 실패:", err.message);
  }
}

/* ---------------------------------------------------------
   2. 비밀번호 확인
   users.json 에는 비밀번호 대신 소금(salt)과 해시만 둔다.
   --------------------------------------------------------- */
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 32).toString("hex");
}

function findUser(id) {
  for (let i = 0; i < users.length; i = i + 1) {
    if (users[i].id === id) {
      return users[i];
    }
  }
  return null;
}

/* ---------------------------------------------------------
   3. 로그인 토큰
   서버만 아는 비밀값으로 서명해, 토큰을 고쳐 보내면 걸러진다.
   --------------------------------------------------------- */
/* 비밀값은 저장소에 적어 두지 않는다.
   배포할 때 환경 변수 SECRET 을 넣고, 없으면 서버가 켜질 때마다 새로 만든다.
   새로 만든 경우에는 서버를 다시 켤 때 기존 토큰이 풀리므로 다시 로그인해야 한다. */
const SECRET = process.env.SECRET || crypto.randomBytes(32).toString("hex");

if (process.env.SECRET === undefined) {
  console.log("환경 변수 SECRET 이 없어 임시 비밀값을 만들었습니다.");
}

function makeToken(userId) {
  const sign = crypto
    .createHmac("sha256", SECRET)
    .update(userId)
    .digest("hex");
  return `${userId}.${sign}`;
}

function readToken(token) {
  if (typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  if (makeToken(parts[0]) !== token) {
    return null;
  }

  return findUser(parts[0]);
}

/* 요청 헤더에서 로그인한 사용자를 찾아 req.user 에 넣는다. */
function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const user = readToken(header.replace("Bearer ", ""));

  if (user === null) {
    return res.status(401).json({ ok: false, message: "로그인이 필요합니다." });
  }

  req.user = user;
  next();
}

/* ---------------------------------------------------------
   4. 공통 설정
   --------------------------------------------------------- */
app.use(express.json());

/* 들어온 요청을 한 줄씩 남긴다. 어떤 화면이 무엇을 불렀는지 확인할 때 쓴다. */
app.use((req, res, next) => {
  if (req.path.indexOf("/api/") === 0) {
    console.log(`${req.method} ${req.originalUrl}`);
  }
  next();
});

/* GitHub Pages 에 올린 화면에서도 이 서버를 부를 수 있게 한다. */
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

/* 서버 파일과 데이터 파일은 브라우저로 직접 열 수 없게 막는다. */
app.use((req, res, next) => {
  const blocked = ["/data", "/server.js", "/package.json", "/package-lock.json"];

  for (let i = 0; i < blocked.length; i = i + 1) {
    if (req.path === blocked[i] || req.path.indexOf(blocked[i] + "/") === 0) {
      return res.status(404).send("Not found");
    }
  }
  next();
});

/* ---------------------------------------------------------
   5. 로그인
   --------------------------------------------------------- */
app.post("/api/login", (req, res) => {
  const id = (req.body.id || "").trim();
  const pw = req.body.pw || "";

  const user = findUser(id);

  if (user === null || hashPassword(pw, user.salt) !== user.hash) {
    return res
      .status(401)
      .json({ ok: false, message: "아이디 또는 비밀번호가 맞지 않습니다." });
  }

  res.json({
    ok: true,
    token: makeToken(user.id),
    user: { id: user.id, name: user.name, role: user.role }
  });
});

/* 토큰이 아직 쓸 수 있는지 확인한다. */
app.get("/api/me", auth, (req, res) => {
  res.json({
    ok: true,
    user: { id: req.user.id, name: req.user.name, role: req.user.role }
  });
});

/* ---------------------------------------------------------
   6. 운동 기록
   --------------------------------------------------------- */

/* 내 기록 목록. ?lift=squat 을 붙이면 그 종목만 준다. */
app.get("/api/records", auth, (req, res) => {
  const lift = req.query.lift;
  const mine = [];

  records.forEach((record) => {
    if (record.userId !== req.user.id) {
      return;
    }
    if (lift !== undefined && record.lift !== lift) {
      return;
    }
    mine.push(record);
  });

  res.json({ ok: true, records: mine });
});

/* 기록 추가 */
app.post("/api/records", auth, (req, res) => {
  const lift = req.body.lift;
  const weight = Number(req.body.weight);
  const reps = Number(req.body.reps);
  const rm = Number(req.body.rm);

  const lifts = ["squat", "bench", "deadlift", "ohp"];

  if (lifts.indexOf(lift) === -1) {
    return res.status(400).json({ ok: false, message: "운동 종목이 올바르지 않습니다." });
  }
  if (weight <= 0 || weight > 500 || reps < 1 || reps > 12 || rm <= 0) {
    return res.status(400).json({ ok: false, message: "입력값의 범위를 확인해 주세요." });
  }

  let maxId = 0;
  records.forEach((record) => {
    if (record.id > maxId) {
      maxId = record.id;
    }
  });

  const record = {
    id: maxId + 1,
    userId: req.user.id,
    lift: lift,
    date: req.body.date || new Date().toISOString().slice(0, 10),
    weight: weight,
    reps: reps,
    rm: rm
  };

  records.push(record);
  saveRecords();

  res.json({ ok: true, record: record });
});

/* 기록 하나 삭제. 자기 기록만 지울 수 있다. */
app.delete("/api/records/:id", auth, (req, res) => {
  const id = Number(req.params.id);
  let found = -1;

  for (let i = 0; i < records.length; i = i + 1) {
    if (records[i].id === id && records[i].userId === req.user.id) {
      found = i;
    }
  }

  if (found === -1) {
    return res.status(404).json({ ok: false, message: "기록을 찾지 못했습니다." });
  }

  records.splice(found, 1);
  saveRecords();

  res.json({ ok: true });
});

/* 현재 종목의 내 기록 전체 삭제 */
app.delete("/api/records", auth, (req, res) => {
  const lift = req.query.lift;
  const left = [];

  records.forEach((record) => {
    const mine = record.userId === req.user.id;
    const sameLift = lift === undefined || record.lift === lift;

    if (mine === true && sameLift === true) {
      return;
    }
    left.push(record);
  });

  records = left;
  saveRecords();

  res.json({ ok: true });
});

/* ---------------------------------------------------------
   7. 관리자 전용
   --------------------------------------------------------- */
app.get("/api/admin/records", auth, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ ok: false, message: "관리자만 볼 수 있습니다." });
  }

  const list = [];

  users.forEach((user) => {
    let count = 0;
    let latest = "";

    records.forEach((record) => {
      if (record.userId === user.id) {
        count = count + 1;
        if (record.date > latest) {
          latest = record.date;
        }
      }
    });

    list.push({
      id: user.id,
      name: user.name,
      role: user.role,
      count: count,
      latest: latest === "" ? "-" : latest
    });
  });

  res.json({ ok: true, users: list, records: records });
});

/* ---------------------------------------------------------
   8. 정적 파일과 서버 시작
   --------------------------------------------------------- */
app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
  console.log(`사용자 ${users.length}명, 기본 기록 ${records.length}건을 불러왔습니다.`);
});
