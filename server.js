/* =========================================================
   server.js - 점진적 과부하 가이드 웹 서버
   Node.js + Express

   하는 일
     (1) docs/ 안의 HTML·CSS·JS 를 내보낸다
     (2) 로그인을 처리한다 (test / admin)
     (3) 운동 기록을 서버에 저장하고 돌려준다
     (4) 관리자에게는 전체 사용자의 기록을 보여 준다

   화면 파일만 docs/ 에 두고 그 폴더만 공개한다.
   server.js 와 data/ 는 폴더 밖에 있으므로 주소로 열 수 없다.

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

/* 브라우저에 내보낼 화면 파일만 들어 있는 폴더 */
const PUBLIC_DIR = path.join(__dirname, "docs");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}

/* 기록은 자주 읽고 쓰므로 메모리에 올려 두고, 바뀔 때마다 파일에도 남긴다. */
let users = readJson(USERS_FILE);
let records = readJson(RECORDS_FILE);

/* 파일에 남기는 데 성공하면 true, 실패하면 false 를 돌려준다.
   실패했는데 성공이라고 답하면, 사용자는 저장된 줄 알지만
   서버가 다시 켜질 때 그 기록이 사라진다. */
function saveRecords() {
  try {
    writeJson(RECORDS_FILE, records);
    return true;
  } catch (err) {
    console.log("기록 파일 저장 실패:", err.message);
    return false;
  }
}

const SAVE_FAIL = { ok: false, message: "서버에 기록을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요." };

/* ---------------------------------------------------------
   1-1. 1RM 추정 (측정 화면과 같은 네 공식의 평균)
   화면에서 계산한 값을 그대로 믿지 않고 서버가 다시 구한다.
   --------------------------------------------------------- */
function estimateRM(weight, reps) {
  if (reps === 1) {
    return weight;
  }

  const epley = weight * (1 + reps / 30);
  const brzycki = (weight * 36) / (37 - reps);
  const oconner = weight * (1 + reps / 40);
  const lander = (100 * weight) / (101.3 - 2.67123 * reps);

  return Number(((epley + brzycki + oconner + lander) / 4).toFixed(1));
}

/* 날짜는 "2026-12-03" 모양만 받는다.
   값이 없으면 오늘 날짜를 쓰고, 형식이 틀리면 null 을,
   오늘보다 뒤의 날짜면 "future" 를 돌려준다. */
const dateRule = /^\d{4}-\d{2}-\d{2}$/;

/* 서버 시계는 세계 표준시이므로 9시간을 더해 한국 날짜를 구한다.
   그러지 않으면 한국 0시~9시에는 하루 전 날짜가 나온다. */
function koreaToday() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function checkDate(value) {
  if (value === undefined || value === null || value === "") {
    return koreaToday();
  }
  if (typeof value !== "string" || dateRule.test(value) === false) {
    return null;
  }
  /* 2026-13-45 처럼 형식은 맞지만 없는 날짜를 걸러 낸다 */
  const day = new Date(`${value}T00:00:00Z`);

  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) {
    return null;
  }

  /* 아직 하지 않은 운동은 기록할 수 없다. 한국 날짜로 비교한다. */
  if (value > koreaToday()) {
    return "future";
  }
  return value;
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

/* 서버가 쓰는 기술을 알려 주는 헤더를 끄고, 기본 보안 헤더를 붙인다. */
app.disable("x-powered-by");

app.use((req, res, next) => {
  res.header("X-Content-Type-Options", "nosniff");
  res.header("Referrer-Policy", "same-origin");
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

  /* 날짜가 이른 것부터 돌려준다.
     저장한 순서대로 두면 지난 날짜를 나중에 넣었을 때
     그것이 '가장 최근 기록' 으로 잘못 잡힌다. */
  mine.sort((a, b) => {
    if (a.date === b.date) {
      return a.id - b.id;
    }
    return a.date < b.date ? -1 : 1;
  });

  res.json({ ok: true, records: mine });
});

/* 기록 추가
   1RM 은 보내온 값을 믿지 않고 서버가 무게와 횟수로 다시 계산한다.
   화면을 거치지 않고 요청을 보내 기록을 부풀릴 수 없게 하기 위해서다. */
app.post("/api/records", auth, (req, res) => {
  const lift = req.body.lift;
  const weight = Number(req.body.weight);
  const reps = Number(req.body.reps);

  const lifts = ["squat", "bench", "deadlift", "ohp"];

  if (lifts.indexOf(lift) === -1) {
    return res.status(400).json({ ok: false, message: "운동 종목이 올바르지 않습니다." });
  }

  /* Number() 는 숫자가 아닌 값에 NaN 을 돌려주는데, NaN 은 어떤 비교에도
     거짓이 되어 범위 검사를 그냥 지나간다. 그래서 숫자인지 먼저 확인한다. */
  if (Number.isFinite(weight) === false || Number.isFinite(reps) === false) {
    return res.status(400).json({ ok: false, message: "무게와 횟수는 숫자로 보내 주세요." });
  }
  if (Number.isInteger(reps) === false) {
    return res.status(400).json({ ok: false, message: "반복 횟수는 정수여야 합니다." });
  }
  if (weight <= 0 || weight > 500) {
    return res.status(400).json({ ok: false, message: "무게는 0kg 보다 크고 500kg 이하여야 합니다." });
  }
  if (reps < 1 || reps > 12) {
    return res.status(400).json({ ok: false, message: "반복 횟수는 1회 이상 12회 이하여야 합니다." });
  }

  const date = checkDate(req.body.date);

  if (date === null) {
    return res.status(400).json({ ok: false, message: "날짜 형식이 올바르지 않습니다." });
  }
  if (date === "future") {
    return res.status(400).json({ ok: false, message: "아직 오지 않은 날짜는 기록할 수 없습니다." });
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
    date: date,
    weight: weight,
    reps: reps,
    rm: estimateRM(weight, reps)
  };

  records.push(record);

  /* 파일에 남기지 못했으면 메모리에 넣은 것도 되돌린다 */
  if (saveRecords() === false) {
    records.pop();
    return res.status(500).json(SAVE_FAIL);
  }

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

  const removed = records.splice(found, 1)[0];

  if (saveRecords() === false) {
    records.splice(found, 0, removed);
    return res.status(500).json(SAVE_FAIL);
  }

  res.json({ ok: true });
});

/* 현재 종목의 내 기록 전체 삭제.
   종목을 반드시 받는다. 빠뜨렸을 때 전 종목이 지워지면 피해가 너무 크다. */
app.delete("/api/records", auth, (req, res) => {
  const lift = req.query.lift;
  const lifts = ["squat", "bench", "deadlift", "ohp"];

  if (lifts.indexOf(lift) === -1) {
    return res.status(400).json({ ok: false, message: "지울 종목을 지정해 주세요." });
  }

  const left = [];

  records.forEach((record) => {
    const mine = record.userId === req.user.id;
    const sameLift = record.lift === lift;

    if (mine === true && sameLift === true) {
      return;
    }
    left.push(record);
  });

  const before = records;
  records = left;

  if (saveRecords() === false) {
    records = before;
    return res.status(500).json(SAVE_FAIL);
  }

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
   docs/ 안의 화면 파일만 내보낸다. server.js 와 data/ 는 이 폴더
   밖에 있으므로 주소를 어떻게 적어도 꺼낼 수 없다.
   --------------------------------------------------------- */
app.use(express.static(PUBLIC_DIR));

/* 없는 주소로 들어온 경우 */
app.use((req, res) => {
  if (req.path.indexOf("/api/") === 0) {
    return res.status(404).json({ ok: false, message: "없는 주소입니다." });
  }
  res.status(404).sendFile(path.join(PUBLIC_DIR, "404.html"));
});

app.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
  console.log(`사용자 ${users.length}명, 기본 기록 ${records.length}건을 불러왔습니다.`);
});
