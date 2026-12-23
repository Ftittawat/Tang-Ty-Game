# Tang-Ty Game 🎲

เกมของแก๊ง Tang-Ty แยกออกมาจาก [Tang-Ty Go](../tangty-go) — UI และโครงสร้างเหมือนเดิม (Next.js + SQLite + Better Auth)

หน้าแรก `/` รวมทุกเกม — ทุกเกมเปิดได้โดยไม่ต้อง login

## สุ่มเลขบิงโก (`/bingo`)

กดสุ่มแล้วได้เลข 1–99 กับคำถาม 1 ข้อ แสดงตัวใหญ่สำหรับขึ้นจอ พร้อมประวัติเลขก่อนหน้า

- **เลขและคำถามไม่ซ้ำ** จนกว่าแอดมินจะกดรีเซ็ตเกมที่ `/back-office/bingo`
- **คำถาม** อยู่ใน `src/lib/bingo-questions.json` (แก้แล้วต้อง build ใหม่; `id` ห้ามซ้ำ)

## จับสลากของขวัญ (`/draw`)

จับว่าใครได้ของขวัญของใคร แสดงชื่อเจ้าของของขวัญตัวใหญ่สำหรับขึ้นจอ

- **กดครั้งแรก** สุ่มคนเริ่มจับ จากนั้นใครถูกจับชื่อได้จะเป็นคนจับต่อ คนสุดท้ายได้ของคนเริ่ม ทุกคนจึงให้และได้คนละ 1 ชิ้น
- **ครอบครัวเดียวกันไม่ได้ของกันเอง** ตั้งได้ที่ `/back-office/draw` โดยใส่ชื่อครอบครัวให้ตรงกัน ระบบเลือกให้จับต่อได้จนครบเสมอ (ครอบครัวหนึ่งต้องไม่เกินครึ่งของทั้งหมด)
- **รายชื่อ** เพิ่ม/ลบได้ที่หน้าเดียวกัน (บรรทัดละ 1 ชื่อ ชื่อซ้ำจะถูกข้าม) ระหว่างจับจะแก้ไม่ได้จนกว่าจะกด “เริ่มจับใหม่”
- หน้า `/draw` เปิดได้โดยไม่ต้อง login ใครมีลิงก์จะเห็นรายชื่อและกดจับได้

## นับคะแนน (`/score`)

นับคะแนนทีม A กับทีม B จาก 2 เครื่อง

- **จอ (คอม):** `/score` → “สร้างห้องใหม่” → ได้รหัสห้อง 6 หลักที่มุมจอ (รีเฟรชแล้วยังอยู่ห้องเดิม) มีปุ่มเต็มจอ และ “ปิดห้อง” (ลบห้องและคะแนนทันที รีโมตทุกเครื่องขึ้นว่าห้องถูกปิด)
- **กลับห้องเดิม:** คอมจำห้องล่าสุดที่เปิดเป็นจอไว้ ถ้าห้องยังอยู่ `/score` จะมีปุ่ม “กลับห้องเดิม” ให้ใช้ต่อแทนการสร้างใหม่
- **รีโมต (โทรศัพท์):** `/score` → ใส่รหัส → ปุ่ม +1 / −1, ใส่ตัวเลขเองแล้วกด “บวก” / “ลบ”, รีเซ็ต (มีถามยืนยัน) — เข้าหลายเครื่องพร้อมกันได้
- **อัปเดตทันที:** จอรับคะแนนผ่าน Server-Sent Events (`/api/score/<รหัส>/events`) รีโมตเปลี่ยนเลขบนเครื่องทันทีที่กดแล้วส่งไปเบื้องหลัง กดรัวๆ จะรวมเป็น request เดียว
- ใครมีรหัสห้องก็คุมคะแนนได้ — ห้องที่ไม่มีใครกดคะแนนเกิน 1 วันจะถูกลบเมื่อมีการสร้างห้องใหม่
- ห้องและคะแนนเก็บในตาราง `score_rooms` ส่วน realtime ใช้ EventEmitter ในโปรเซส จึงต้องรันแค่ container เดียว

## หลังบ้าน (`/back-office`)

เข้าสู่ระบบด้วย Google — เฉพาะอีเมลใน `ADMIN_EMAILS` เท่านั้น คนอื่นจะเห็น 404

## รันบนเครื่อง

```bash
cp .env.example .env.local   # แล้วกรอกค่า
npm install
npm run dev                  # http://localhost:3300
```

ข้อมูลอยู่ที่ `./data/app.db` (หรือ `DATA_DIR`)

## Deploy ผ่าน Jenkins บน Raspberry Pi 5

Jenkins (บน Pi) checkout ตาม git tag → `docker build` บน Pi → `docker compose up -d` — พอร์ต **3300** (tangty-go ใช้ 3200)

### Jenkins Credentials (Secret text)

ทุกตัวขึ้นต้นด้วย `TANGTY_GAME_` เพื่อไม่ชนกับของ tangty-go

| Credential ID | ค่า |
| --- | --- |
| `TANGTY_GAME_BETTER_AUTH_SECRET` | สุ่มใหม่ `openssl rand -base64 32` (อย่าใช้ค่าเดียวกับ tangty-go) |
| `TANGTY_GAME_BETTER_AUTH_URL` | โดเมนจริง เช่น `https://game.tittawat.dev` |
| `TANGTY_GAME_GOOGLE_CLIENT_ID` | OAuth client (ใช้ของ tangty-go ได้) |
| `TANGTY_GAME_GOOGLE_CLIENT_SECRET` | ของ client เดียวกัน |
| `TANGTY_GAME_ADMIN_EMAILS` | อีเมลแอดมิน คั่นด้วย `,` |

### Google OAuth

Google Cloud Console → Credentials → OAuth client → **Authorized redirect URIs** เพิ่ม
`<BETTER_AUTH_URL>/api/auth/callback/google` (และ `http://localhost:3300/api/auth/callback/google` สำหรับ dev)

### Cloudflare Tunnel

Zero Trust → Networks → Tunnels → tunnel เดิม → Public Hostname ใหม่ → Service `http://<pi-ip>:3300`

### Release

```bash
git tag v0.1.0 && git push origin v0.1.0
```

แล้ว Jenkins → *Build with Parameters* → `GIT_TAG=v0.1.0`

### ดู log

```bash
docker logs -f tangty-game
```

ข้อมูลอยู่ใน named volume `tangty-game_tangty-game-data` (ไม่หายตอน redeploy)

## Tech Stack

- Next.js 16
- SQLite (better-sqlite3)
- Better Auth (Google sign-in)
- Tailwind 4
