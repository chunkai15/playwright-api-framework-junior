# Học Playwright API Testing — Viết Thẳng, Không Framework

> **Dành cho:** Junior developer / QA mới học API testing
> **Cách dùng:** Đọc giải thích trước, rồi mới gõ code theo. Đừng copy-paste mù quáng.
> **Mục tiêu cuối:** Hiểu tại sao từng dòng code tồn tại, không chỉ làm cho nó chạy được.

---

## 🧠 Đọc Trước — Mindset Cho Người Mới

### "Viết thẳng" nghĩa là gì?

Tài liệu framework đầy đủ có nhiều layer: BaseClient, Fixture, Validator... Đó là cách làm đúng cho production. Nhưng khi mới học, quá nhiều lớp trừu tượng che mất điều quan trọng nhất: **HTTP request hoạt động thế nào**.

Trong kế hoạch này, bạn sẽ viết trực tiếp:

```
Test file → gọi request.get() / request.post() → nhận response → kiểm tra kết quả
```

Không có class ở giữa. Không có fixture inject. Bạn tự thấy mọi thứ.

### API Testing là gì?

Khi bạn dùng Postman gọi `GET https://dummyjson.com/products/1`, bạn đang làm API testing thủ công. Playwright API testing là **viết code để Postman tự chạy** và tự kiểm tra kết quả.

---

## 📋 Tổng Quan 4 Giai Đoạn

```
Giai đoạn 1 (ngày 1-2) : Setup + hiểu async/await + test đầu tiên chạy được
Giai đoạn 2 (ngày 3-5) : GET endpoints — pagination, sort, filter, search
Giai đoạn 3 (ngày 6-8) : Mutations (POST/PUT/PATCH/DELETE) + Auth JWT
Giai đoạn 4 (ngày 9-10): Tách data, helper functions, hiểu tại sao framework ra đời
```

---

# GIAI ĐOẠN 1 — Setup và Test Đầu Tiên

## Bước 1.1 — Cài Đặt

```bash
mkdir learn-playwright-api
cd learn-playwright-api
npm init -y
npm install -D @playwright/test typescript @types/node dotenv
npx tsc --init
```

**Giải thích từng lệnh:**

`npm init -y` → Tạo file `package.json`. File này là "hồ sơ" của project: tên, version, danh sách thư viện. `-y` tức là tự đồng ý tất cả, không hỏi lại.

`npm install -D ...` → Cài thư viện. `-D` là "devDependency" — chỉ cần khi develop/test, không lên production.
- `@playwright/test` → Framework test chính, có sẵn HTTP client bên trong
- `typescript` → Compiler chuyển TypeScript thành JavaScript Node.js chạy được
- `@types/node` → Nói với TypeScript: "tôi đang dùng Node.js, đây là danh sách các hàm built-in của nó"
- `dotenv` → Đọc file `.env` vào `process.env`

`npx tsc --init` → Tạo file `tsconfig.json` với nội dung mặc định để chỉnh sửa.

---

## Bước 1.2 — Tạo File Cấu Hình

### `tsconfig.json`

Xóa nội dung mặc định, thay bằng:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "moduleResolution": "node",
    "types": ["node", "@playwright/test"],
    "outDir": "./dist",
    "rootDir": "./"
  },
  "include": ["**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

**Giải thích các options:**

`"strict": true` → TypeScript sẽ báo lỗi ngay khi viết code nếu có chỗ có thể bị `undefined` hay sai kiểu. Khó chịu lúc đầu, nhưng bắt được rất nhiều bug trước khi chạy test.

`"resolveJsonModule": true` → Cho phép `import data from './data.json'`. Bạn sẽ cần khi tách test data ra file riêng ở Giai đoạn 4.

`"types": ["node", "@playwright/test"]` → Nói với TypeScript: "Tôi dùng Node.js và Playwright, hãy tự nhớ các hàm của chúng." Nhờ vậy `process.env` và `expect` được TypeScript nhận ra mà không cần khai báo lại.

`"esModuleInterop": true` → Fix một vấn đề kỹ thuật khi import giữa CommonJS và ES modules. Cứ để `true`, không cần hiểu sâu ở bước này.

---

### `.env`

```env
BASE_URL=https://dummyjson.com
AUTH_USERNAME=emilys
AUTH_PASSWORD=emilyspass
```

**Tại sao không viết thẳng URL vào code?**

Tưởng tượng bạn có 3 môi trường: `dev`, `staging`, `production` với 3 URL khác nhau. Nếu hardcode URL trong code, để đổi sang staging phải tìm và sửa ở mọi nơi. Với `.env`, chỉ đổi 1 dòng là xong. Ngoài ra, credentials không được commit lên git nên phải để riêng ở file này.

---

### `.gitignore`

```gitignore
node_modules/
dist/
.env
reports/
test-results/
playwright-report/
```

- `node_modules/` → Hàng ngàn file thư viện. Không commit vì `npm install` tạo lại được. Commit vào là repo nặng vô ích.
- `.env` → Chứa credentials. Không được public.
- `reports/`, `test-results/` → Output mỗi lần chạy test. Generate lại được, không cần lưu.

---

### `playwright.config.ts`

```typescript
import dotenv from 'dotenv';
import { defineConfig } from '@playwright/test';

// Dòng này đọc file .env và đưa vào process.env
// Phải gọi TRƯỚC khi dùng process.env ở bất kỳ đâu
dotenv.config();

export default defineConfig({
  // Playwright tìm file test ở đây
  testDir: './tests',

  // Mỗi test được chạy tối đa 30 giây
  // 30_000 = 30000 ms. Dấu gạch dưới chỉ để dễ đọc, không có nghĩa kỹ thuật
  timeout: 30_000,

  // Chạy các test files song song để nhanh hơn
  // API tests an toàn để chạy song song vì không share browser hay database
  fullyParallel: true,

  // Nếu test fail, thử lại bao nhiêu lần?
  // Local: 0 — fail là fail, fix ngay
  // CI (GitHub Actions): 1 — đôi khi network bị lỗi thoáng qua, retry 1 lần
  retries: process.env.CI ? 1 : 0,

  reporter: [
    ['list'],  // In kết quả từng test ra terminal ngay khi chạy
    ['html', { outputFolder: 'reports/html', open: 'never' }],  // Tạo report HTML đẹp
  ],

  use: {
    // baseURL giúp viết '/products' thay vì 'https://dummyjson.com/products'
    // Khi đổi môi trường, chỉ đổi BASE_URL trong .env là xong
    baseURL: process.env.BASE_URL || 'https://dummyjson.com',

    // Headers này tự động thêm vào MỌI request
    // Content-Type: application/json → báo server biết mình gửi JSON
    // Accept: application/json → yêu cầu server trả về JSON
    extraHTTPHeaders: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  },
});
```

---

## Bước 1.3 — Hiểu `async/await` Trước Khi Viết Test

Đây là khái niệm quan trọng nhất. Hiểu nó trước, mọi thứ sau sẽ dễ hơn.

**Cái gì:** `async/await` là cú pháp để xử lý các thao tác mất thời gian — như gọi API, đọc file.

**Tại sao cần nó:** Gọi API không trả lời ngay lập tức — mất 50ms, 200ms, đôi khi vài giây. JavaScript mặc định không chờ. Nếu không dùng `await`, code chạy tiếp khi response chưa về, và bạn sẽ xử lý `undefined` thay vì data thực.

**Hình dung:** Giống gọi đồ ăn về. Không có `await` = vừa gọi xong đã ngồi ăn mâm trống. Có `await` = gọi xong ngồi đợi, đồ ăn về mới ăn.

**Ví dụ thực tế — điều xảy ra khi quên await:**

```typescript
// ❌ SAI — trông ổn nhưng sẽ crash
const response = await request.get('/products/1');
const body = response.json();          // Quên await!
expect(body.id).toBe(1);              // body là Promise, không phải object
                                       // Kết quả: "Cannot read property 'id' of undefined"

// ✅ ĐÚNG
const response = await request.get('/products/1');
const body = await response.json();   // Đợi parse xong
expect(body.id).toBe(1);              // body là object thực
```

> 🔍 **Câu hỏi kiểm tra ngay:** Nếu `response.json()` là `async`, tại sao `response.status()` lại không cần `await`?
> → Vì `status()` chỉ đọc một số nguyên đã có sẵn trong response headers — không cần đọc thêm stream. `json()` phải đọc và parse toàn bộ response body nên cần thời gian.

---

## Bước 1.4 — Hiểu `{ request }` Là Gì

Đây là chỗ junior hay bị confused nhất: cái `request` trong `async ({ request }) => {}` từ đâu ra?

**Cái gì:** `request` là một HTTP client — giống như Postman nhưng trong code. Nó biết cách gửi GET, POST, PUT, DELETE đến server.

**Tại sao không tự tạo:** Playwright tự tạo và đưa vào cho bạn. Cơ chế này gọi là "dependency injection" — bạn chỉ cần khai báo "tôi cần `request`", Playwright lo phần còn lại.

**Tại sao Playwright lo thay bạn:** Vì nó cần cấu hình `request` với `baseURL` và `extraHTTPHeaders` từ config của bạn. Nếu tự tạo, bạn phải tự config lại — lặp code.

```typescript
// Playwright nhìn vào { request } trong tham số
// → Tự tạo APIRequestContext với baseURL và headers từ playwright.config.ts
// → Truyền vào function cho bạn dùng
test('tên test', async ({ request }) => {
  //                      ↑
  //           Playwright tạo cái này cho bạn
  //           Đã có sẵn baseURL = https://dummyjson.com
  //           Đã có sẵn Content-Type: application/json
});
```

> 🔍 **Câu hỏi kiểm tra ngay:** Nếu bạn viết `async ({ req }) => {}` thay vì `async ({ request }) => {}`, điều gì xảy ra?
> → TypeScript báo lỗi ngay: "Property 'req' does not exist". Playwright chỉ nhận ra tên đúng là `request`.

---

## Bước 1.5 — Test Đầu Tiên

Tạo folder `tests/` và file `tests/first-test.spec.ts`.

**Đoạn code này có 4 thứ mới:** `test()`, `{ request }`, `await`, và `expect()`. Đọc comment từ trên xuống — mỗi thứ giải thích ngay tại chỗ dùng.

```typescript
import { test, expect } from '@playwright/test';
// test   → function để khai báo 1 test case
// expect → function để viết assertion (kiểm tra kết quả)

// test() nhận 2 tham số:
//   1. Tên test — hiển thị trong report khi pass/fail
//   2. Async function — code thực tế của test
//
// { request } — Playwright tự tạo HTTP client và truyền vào đây
//               (xem giải thích ở Bước 1.4)
test('GET /products/1 — nhận về product với id = 1', async ({ request }) => {

  // request.get() gửi HTTP GET đến URL
  // '/products/1' → Playwright tự ghép thành https://dummyjson.com/products/1
  // await → đợi server trả lời xong (xem Bước 1.3)
  const response = await request.get('/products/1');

  // response.status() → số nguyên: 200, 404, 500...
  // .toBe(200) → kiểm tra giá trị bằng đúng 200
  expect(response.status()).toBe(200);

  // response.json() → đọc body và parse thành JavaScript object
  // Cần await vì phải đọc toàn bộ stream mới parse được
  const body = await response.json();

  // .toHaveProperty('id') → kiểm tra object có key 'id'
  expect(body).toHaveProperty('id');

  // .toBe(1) → giá trị phải bằng đúng 1 (không phải '1' string)
  expect(body.id).toBe(1);

  // .toBeTruthy() → giá trị không phải null / undefined / '' / 0 / false
  expect(body.title).toBeTruthy();

  // .toBeGreaterThan(0) → giá trị > 0
  expect(body.price).toBeGreaterThan(0);

  // Xem response trả về hình dạng gì — xóa sau khi đã hiểu
  console.log('Response:', JSON.stringify(body, null, 2));
});
```

**Chạy test:**

```bash
npx playwright test tests/first-test.spec.ts
```

Kết quả mong đợi:

```
✓  GET /products/1 — nhận về product với id = 1  (250ms)
1 passed
```

Xem HTML report:

```bash
npx playwright show-report reports/html
```

**Giải thích luồng dữ liệu vừa xảy ra:**

```
playwright.config.ts           tests/first-test.spec.ts
─────────────────────          ──────────────────────────────
baseURL = dummyjson.com   →    request.get('/products/1')
Content-Type: json        →    tự thêm vào header
                               ↓
                          HTTP GET https://dummyjson.com/products/1
                               ↓
                          DummyJSON server xử lý
                               ↓
                          response: { status: 200, body: "{id:1,...}" }
                               ↓
                          response.json() → { id: 1, title: '...', price: ... }
                               ↓
                          expect(body.id).toBe(1) → PASS ✓
```

> 🔍 **Câu hỏi kiểm tra ngay:** Nếu bạn xóa dòng `dotenv.config()` khỏi `playwright.config.ts`, test có chạy được không?
> → Vẫn chạy được — vì `|| 'https://dummyjson.com'` là fallback. Nhưng nếu sau này dùng biến môi trường khác (credentials, staging URL), sẽ bị `undefined`. Tập thói quen giữ `dotenv.config()`.

---

# GIAI ĐOẠN 2 — Hiểu Sâu GET Endpoints

## Bước 2.1 — Test Products

Tạo `tests/products.spec.ts`. File này có nhiều tests — đọc từng nhóm, hiểu pattern trước khi sang nhóm tiếp.

```typescript
import { test, expect } from '@playwright/test';

// test.describe() nhóm các tests liên quan
// Trong report hiển thị: "Products API > TC-001 > ..."
// Khi chạy có thể filter: npx playwright test --grep "Products API"
test.describe('Products API', () => {

  // ═══════════════════════════════════════════════════════════
  // NHÓM 1: GET /products — danh sách cơ bản
  // Học: response shape, array validation, data types
  // ═══════════════════════════════════════════════════════════

  test('TC-001 | GET /products trả về danh sách có đúng shape', async ({ request }) => {
    const response = await request.get('/products');

    // Tại sao check status trước body?
    // → Nếu server lỗi (500), body sẽ không có 'products' → crash với lỗi khó hiểu
    // → Check status trước: fail với message rõ "Expected 200, Received 500"
    expect(response.status()).toBe(200);

    const body = await response.json();

    // DummyJSON trả về LUÔN LUÔN theo dạng này cho mọi collection endpoint:
    // { [key]: [...], total, skip, limit }
    // Nếu thiếu 1 trong 4 fields → API đã thay đổi, test phải báo ngay
    expect(body).toHaveProperty('products');
    expect(body).toHaveProperty('total');
    expect(body).toHaveProperty('skip');
    expect(body).toHaveProperty('limit');

    // 'products' phải là Array thực, không phải {} hay null
    // toBeInstanceOf(Array) chặt hơn toBeTruthy() vì {} cũng truthy
    expect(body.products).toBeInstanceOf(Array);

    // DummyJSON default: trả 30 items khi không có limit param
    expect(body.products).toHaveLength(30);

    // total là tổng records trong DB, phải lớn hơn 30 (có nhiều pages)
    expect(body.total).toBeGreaterThan(30);

    // Kiểm tra shape của 1 item đại diện
    // Không cần check tất cả 30 — nếu item[0] đúng, các item khác cũng vậy
    const first = body.products[0];
    expect(first).toHaveProperty('id');
    expect(first).toHaveProperty('title');
    expect(first).toHaveProperty('price');
    expect(first).toHaveProperty('category');

    // Tại sao check type?
    // → API có thể trả price: "99.99" (string) thay vì 99.99 (number)
    // → Cộng trừ với string cho kết quả sai mà không báo lỗi
    expect(typeof first.id).toBe('number');
    expect(typeof first.price).toBe('number');
    expect(first.price).toBeGreaterThan(0);
  });


  test('TC-002 | GET /products/:id trả về đúng product', async ({ request }) => {
    const targetId = 1;
    const response = await request.get(`/products/${targetId}`);
    // Template literal: `/products/${targetId}` → '/products/1'

    expect(response.status()).toBe(200);
    const body = await response.json();

    // Tại sao check body.id === targetId?
    // → Có bug thực tế: server nhận GET /products/5 nhưng trả về product id=1
    // → Nếu không check, test pass nhưng data sai
    expect(body.id).toBe(targetId);

    expect(body.title).toBeTruthy();
    expect(body.price).toBeGreaterThan(0);
    expect(Array.isArray(body.images)).toBe(true);
  });


  test('TC-003 | GET /products/:id với id không tồn tại → 404', async ({ request }) => {
    // Test "negative case" — hành vi khi gọi sai
    // Quan trọng vì: server phải trả 404, không phải 500 (lỗi code)
    // hoặc 200 với body rỗng (anti-pattern nguy hiểm)
    const response = await request.get('/products/999999');

    expect(response.status()).toBe(404);

    const body = await response.json();
    // Error response cũng phải có message giải thích — không trả {} rỗng
    expect(body).toHaveProperty('message');
  });


  // ═══════════════════════════════════════════════════════════
  // NHÓM 2: Pagination — params limit và skip
  // Học: query params, trang không overlap, skip logic
  // ═══════════════════════════════════════════════════════════

  test('TC-004 | ?limit=5 → đúng 5 items', async ({ request }) => {
    // Query param thêm sau dấu ?
    // /products?limit=5 → chỉ trả 5 thay vì 30
    const response = await request.get('/products?limit=5');

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(body.products).toHaveLength(5);
    expect(body.limit).toBe(5);

    // total KHÔNG thay đổi khi limit thay đổi
    // limit chỉ ảnh hưởng số items trả về, không ảnh hưởng tổng số trong DB
    expect(body.total).toBeGreaterThan(5);
  });


  test('TC-005 | Pagination không có overlap giữa page 1 và page 2', async ({ request }) => {
    // skip = bỏ qua bao nhiêu items từ đầu
    // Page 1: skip=0, limit=3 → items index 0,1,2
    // Page 2: skip=3, limit=3 → items index 3,4,5
    const resp1 = await request.get('/products?limit=3&skip=0');
    const resp2 = await request.get('/products?limit=3&skip=3');

    const page1 = await resp1.json();
    const page2 = await resp2.json();

    // .map((p) => p.id) → lấy ra mảng chỉ chứa IDs
    const page1Ids = page1.products.map((p: any) => p.id);
    const page2Ids = page2.products.map((p: any) => p.id);

    // .filter(id => page2Ids.includes(id)) → lọc ra những ID xuất hiện ở cả 2 pages
    // Nếu có overlap → pagination bị sai
    const overlap = page1Ids.filter((id: number) => page2Ids.includes(id));
    expect(overlap).toHaveLength(0);

    expect(page2.skip).toBe(3);
  });


  test('TC-006 | ?select=id,title → chỉ trả về 2 fields', async ({ request }) => {
    const response = await request.get('/products?limit=3&select=id,title');
    const body = await response.json();

    for (const product of body.products) {
      expect(product).toHaveProperty('id');
      expect(product).toHaveProperty('title');

      // Verify select thực sự lọc fields, không trả tất cả rồi bỏ qua
      expect(product).not.toHaveProperty('price');
      expect(product).not.toHaveProperty('description');
    }
  });


  // ═══════════════════════════════════════════════════════════
  // NHÓM 3: Sorting
  // Học: kiểm tra thứ tự bằng cách so sánh cặp liền kề
  // ═══════════════════════════════════════════════════════════

  test('TC-007 | ?sortBy=price&order=asc → giá tăng dần', async ({ request }) => {
    const response = await request.get('/products?sortBy=price&order=asc&limit=20');
    const body = await response.json();
    const products = body.products;

    // Cách kiểm tra sort: duyệt từng cặp liền kề
    // Nếu products[i].price > products[i+1].price → sort sai
    for (let i = 0; i < products.length - 1; i++) {
      const curr = products[i].price;
      const next = products[i + 1].price;
      // toBeLessThanOrEqual: curr <= next (cho phép bằng nhau)
      expect(curr).toBeLessThanOrEqual(next);
    }
  });


  test('TC-008 | ?sortBy=price&order=desc → giá giảm dần', async ({ request }) => {
    const response = await request.get('/products?sortBy=price&order=desc&limit=20');
    const body = await response.json();
    const products = body.products;

    for (let i = 0; i < products.length - 1; i++) {
      // Giá hiện tại phải >= giá tiếp theo trong sort giảm dần
      expect(products[i].price).toBeGreaterThanOrEqual(products[i + 1].price);
    }
  });


  // ═══════════════════════════════════════════════════════════
  // NHÓM 4: Search và Categories
  // Học: search relevance, empty results (không phải 404), filter
  // ═══════════════════════════════════════════════════════════

  test('TC-009 | search "phone" → kết quả liên quan đến từ khoá', async ({ request }) => {
    const keyword = 'phone';
    const response = await request.get(`/products/search?q=${keyword}`);

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(body.total).toBeGreaterThan(0);

    for (const product of body.products) {
      // Ghép title + description + category để tìm keyword
      // toLowerCase() để không phân biệt hoa thường: 'Phone' === 'phone'
      const text = `${product.title} ${product.description} ${product.category}`.toLowerCase();
      expect(text).toContain(keyword);
    }
  });


  test('TC-010 | search từ không có kết quả → 200 + array rỗng (KHÔNG phải 404)', async ({ request }) => {
    const response = await request.get('/products/search?q=zzznoresultxyz999');

    // PHÂN BIỆT QUAN TRỌNG:
    // 404 = endpoint không tồn tại (ví dụ: /products/xyz-endpoint-sai)
    // 200 + [] = endpoint tồn tại, chạy được, nhưng không có kết quả
    //
    // Search không có kết quả → 200 + [], không phải 404
    // Nếu server trả 404 ở đây → thiết kế API sai
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products).toHaveLength(0);
    expect(body.total).toBe(0);
  });


  test('TC-011 | /products/category/smartphones → tất cả đúng category', async ({ request }) => {
    const response = await request.get('/products/category/smartphones');
    const body = await response.json();

    expect(body.products.length).toBeGreaterThan(0);

    // Đây là test LOGIC, không chỉ test shape
    // Verify filter thực sự hoạt động — không trả tất cả rồi bỏ qua filter
    for (const product of body.products) {
      expect(product.category).toBe('smartphones');
    }
  });
});
```

**Chạy:**

```bash
npx playwright test tests/products.spec.ts
```

> 🔍 **Câu hỏi kiểm tra:** Tại sao TC-005 cần sort `page1Ids` và `page2Ids` trước khi so sánh không? (Gợi ý: thứ tự trả về của 2 requests có thể khác nhau không?)

---

## Bước 2.2 — Test Users (Tự Viết Nhiều Hơn)

Tạo `tests/users.spec.ts`. Section này ít comment hơn — bạn đã quen pattern:

```typescript
import { test, expect } from '@playwright/test';

test.describe('Users API', () => {

  test('TC-USER-001 | GET /users trả về danh sách', async ({ request }) => {
    const response = await request.get('/users?limit=10');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.users).toBeInstanceOf(Array);
    expect(body.users).toHaveLength(10);
    expect(body.total).toBeGreaterThan(10);
  });


  test('TC-USER-002 | User có đủ fields VÀ không có password', async ({ request }) => {
    const response = await request.get('/users/1');
    const body = await response.json();

    expect(body).toHaveProperty('id');
    expect(body).toHaveProperty('firstName');
    expect(body).toHaveProperty('lastName');
    expect(body).toHaveProperty('email');
    expect(body).toHaveProperty('username');

    // TEST SECURITY QUAN TRỌNG:
    // Password không bao giờ được xuất hiện trong API response
    // Nếu xuất hiện → bug nghiêm trọng, lộ thông tin nhạy cảm
    expect(body).not.toHaveProperty('password');
  });


  test('TC-USER-003 | Email đúng format', async ({ request }) => {
    const response = await request.get('/users?limit=5');
    const body = await response.json();

    // /pattern/ là regular expression — cách kiểm tra format string trong JavaScript
    // \S+ = một hoặc nhiều ký tự không phải khoảng trắng
    // Regex này match: user@example.com, a@b.co, ...
    const emailRegex = /\S+@\S+\.\S+/;

    for (const user of body.users) {
      expect(user.email).toMatch(emailRegex);
    }
  });


  test('TC-USER-004 | /users/:id/carts chỉ trả về carts của user đó', async ({ request }) => {
    const userId = 1;
    const response = await request.get(`/users/${userId}/carts`);

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.carts).toBeInstanceOf(Array);

    // "Relational consistency test": verify data không bị lẫn của user khác
    for (const cart of body.carts) {
      expect(cart.userId).toBe(userId);
    }
  });


  test('TC-USER-005 | /users/1/carts và /carts/user/1 trả về cùng data', async ({ request }) => {
    // Cùng data, 2 đường đến khác nhau → phải nhất quán

    // Promise.all — đây là lần đầu bạn thấy nó
    // Nhắc lại: await đợi 1 Promise. Promise.all đợi NHIỀU Promises CÙNG LÚC.
    // Thay vì: await request1, rồi await request2 (tuần tự, tổng = t1+t2)
    // Dùng:    await Promise.all([req1, req2])  (song song, tổng = max(t1,t2))
    const [resp1, resp2] = await Promise.all([
      request.get('/users/1/carts'),
      request.get('/carts/user/1'),
    ]);

    const viaUser = await resp1.json();
    const viaCart = await resp2.json();

    expect(viaUser.carts.length).toBe(viaCart.carts.length);

    // .sort() để thứ tự không ảnh hưởng kết quả so sánh
    const ids1 = viaUser.carts.map((c: any) => c.id).sort();
    const ids2 = viaCart.carts.map((c: any) => c.id).sort();

    // toEqual: so sánh sâu (array, object)
    // toBe chỉ dùng cho số, string, boolean — không so sánh được array
    expect(ids1).toEqual(ids2);
  });
});
```

---

# GIAI ĐOẠN 3 — Mutations và Auth

## Bước 3.1 — POST/PUT/PATCH/DELETE

Tạo `tests/mutations.spec.ts`.

**Đọc phần này trước khi gõ code:**

DummyJSON không lưu data thực sự. Khi bạn gọi `POST /products/add`, server trả về response như thể đã tạo — nhưng database không có gì thay đổi. Gọi `GET /products/195` (ID vừa nhận) → sẽ 404.

Điều này ảnh hưởng trực tiếp đến cách viết test:
- ✅ Test được: server nhận đúng data và trả về response đúng format
- ❌ Không test được: "data tồn tại sau khi tạo"

Đây là giới hạn của mock API. Real API (bạn sẽ gặp ở công việc thực) sẽ persist data thật.

```typescript
import { test, expect } from '@playwright/test';

test.describe('Product Mutations', () => {

  // ═══════════════════════════════════════════════════════════
  // POST — Tạo mới
  // ═══════════════════════════════════════════════════════════

  test('TC-MUT-001 | POST /products/add → 201 + data reflection', async ({ request }) => {
    // request.post() = gửi HTTP POST
    // Tham số thứ 2: options object
    //   data: → Playwright serialize thành JSON và gửi trong request body
    //           Content-Type: application/json đã tự động thêm từ config
    const response = await request.post('/products/add', {
      data: {
        title: 'Test Product',
        description: 'Tạo bởi Playwright test',
        price: 99.99,
        category: 'smartphones',
      },
    });

    // 201 Created: status đúng convention khi tạo resource mới
    // Khác 200: 200 = "xử lý xong", 201 = "tạo mới thành công"
    expect(response.status()).toBe(201);

    const body = await response.json();

    // Server phải trả về id cho resource mới
    expect(body).toHaveProperty('id');
    expect(typeof body.id).toBe('number');

    // "Data reflection": server phải echo lại đúng data bạn gửi
    // Nếu gửi title A mà nhận về title B → server có bug mapping
    expect(body.title).toBe('Test Product');
    expect(body.price).toBe(99.99);

    // ❌ KHÔNG làm điều này — DummyJSON không persist:
    // const getResp = await request.get(`/products/${body.id}`);
    // expect(getResp.status()).toBe(200); // → sẽ 404
  });


  // ═══════════════════════════════════════════════════════════
  // PUT vs PATCH — Hai cách update khác nhau
  // PUT  = thay thế toàn bộ resource
  // PATCH = chỉ update fields được gửi, giữ nguyên phần còn lại
  // ═══════════════════════════════════════════════════════════

  test('TC-MUT-002 | PUT /products/1 → replace toàn bộ', async ({ request }) => {
    const response = await request.put('/products/1', {
      data: {
        title: 'Replaced Title',
        price: 500,
        category: 'laptops',
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(body.id).toBe(1);
    expect(body.title).toBe('Replaced Title');
    expect(body.price).toBe(500);
  });


  test('TC-MUT-003 | PATCH /products/1 → chỉ đổi price, title giữ nguyên', async ({ request }) => {
    // Bước 1: Lấy giá trị title hiện tại để dùng làm baseline
    const originalResp = await request.get('/products/1');
    const original = await originalResp.json();
    const originalTitle = original.title;

    // Bước 2: PATCH — chỉ gửi price, không gửi title
    const response = await request.patch('/products/1', {
      data: { price: 999 },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();

    // Price phải được update
    expect(body.price).toBe(999);

    // Title phải KHÔNG đổi — đây chính là điểm PATCH khác PUT
    // Nếu đây là PUT: title sẽ bị null/undefined vì không gửi
    // Vì đây là PATCH: title giữ nguyên giá trị cũ
    expect(body.title).toBe(originalTitle);
  });


  // ═══════════════════════════════════════════════════════════
  // DELETE — Xóa
  // ═══════════════════════════════════════════════════════════

  test('TC-MUT-004 | DELETE /products/1 → confirmation response', async ({ request }) => {
    const response = await request.delete('/products/1');

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(body.id).toBe(1);
    expect(body.isDeleted).toBe(true);
    expect(body.deletedOn).toBeTruthy();

    // Verify deletedOn là date string hợp lệ
    // new Date('invalid string').getTime() → NaN
    // new Date('2024-01-01').getTime() → số hợp lệ
    const date = new Date(body.deletedOn);
    expect(isNaN(date.getTime())).toBe(false);
  });


  test('TC-MUT-005 | PUT product không tồn tại → 404', async ({ request }) => {
    const response = await request.put('/products/999999', {
      data: { title: 'Ghost' },
    });
    expect(response.status()).toBe(404);
  });
});
```

---

## Bước 3.2 — Authentication (JWT Flow)

**Đọc phần này trước khi gõ code — JWT là gì và tại sao cần nó:**

Bình thường, để biết bạn là ai, server yêu cầu username/password mỗi lần. Tưởng tượng mỗi lần vào concert lại phải xuất vé — mất thời gian, không thực tế.

JWT giải quyết điều này như wristband concert: xuất vé 1 lần, nhận wristband, sau đó vào ra bao nhiêu lần chỉ cần giơ wristband. Server nhìn là biết bạn là ai mà không cần hỏi lại.

**Flow đầy đủ:**

```
Bước 1: Login → gửi username/password
Bước 2: Server xác thực → trả về accessToken + refreshToken
Bước 3: Mọi request sau → đính accessToken vào header
Bước 4: Token hết hạn → dùng refreshToken để lấy accessToken mới
```

**Format JWT:** 3 phần cách nhau bởi dấu chấm: `xxxxx.yyyyy.zzzzz`
- Phần 1 (header): loại thuật toán mã hoá
- Phần 2 (payload): thông tin user (id, username, hết hạn lúc nào)
- Phần 3 (signature): chữ ký để verify token không bị giả mạo

```typescript
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {

  test('TC-AUTH-001 | Login thành công → nhận accessToken + refreshToken', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: {
        username: 'emilys',
        password: 'emilyspass',
        expiresInMins: 30,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');

    // Validate JWT format: phải có đúng 3 phần
    const parts = body.accessToken.split('.');
    expect(parts).toHaveLength(3);
    // Mỗi phần không được rỗng
    parts.forEach((part: string) => expect(part.length).toBeGreaterThan(0));

    // User info trả về cùng lúc với token
    expect(body.username).toBe('emilys');
    expect(body).toHaveProperty('email');

    // In ra để xem hình dạng token thực sự trông thế nào
    console.log('Token preview:', body.accessToken.substring(0, 60) + '...');
  });


  test('TC-AUTH-002 | Login sai password → 400', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'SAIPASSWORD' },
    });

    // 400 Bad Request: data gửi lên không hợp lệ
    // Khác 401: 401 = "bạn chưa xác thực" | 400 = "data bạn gửi sai"
    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body).toHaveProperty('message');
    expect(body.message.length).toBeGreaterThan(0);
  });


  test('TC-AUTH-003 | Dùng token để lấy thông tin user hiện tại', async ({ request }) => {
    // Bước 1: Login lấy token
    const loginResp = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'emilyspass' },
    });
    const loginBody = await loginResp.json();
    const accessToken = loginBody.accessToken;

    // Bước 2: Gọi endpoint cần auth
    // Authorization header với format: "Bearer [token]"
    // "Bearer" là tên scheme — quy ước của ngành, không tự đặt tên khác
    // Giống như khi vào thang máy có thẻ từ phải quẹt đúng chỗ quy định
    const meResp = await request.get('/auth/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(meResp.status()).toBe(200);
    const me = await meResp.json();

    expect(me.username).toBe('emilys');
    expect(me).toHaveProperty('email');
    // Password không được trả về — bao giờ cũng vậy
    expect(me).not.toHaveProperty('password');
  });


  test('TC-AUTH-004 | Không có token → 401 Unauthorized', async ({ request }) => {
    const response = await request.get('/auth/me');
    // 401 = "Bạn chưa xác thực" (chưa có token)
    // 403 = "Bạn đã xác thực nhưng không có quyền"
    expect(response.status()).toBe(401);
  });


  test('TC-AUTH-005 | Token giả → 401', async ({ request }) => {
    const response = await request.get('/auth/me', {
      headers: {
        // Format đúng (3 phần) nhưng chữ ký sai → server verify thất bại
        Authorization: 'Bearer fake.jwt.token',
      },
    });
    expect(response.status()).toBe(401);
  });


  test('TC-AUTH-006 | Refresh token → nhận accessToken mới', async ({ request }) => {
    // Nhắc lại destructuring — pattern đã dùng trước:
    // const { a, b } = obj  ≡  const a = obj.a; const b = obj.b;
    // Ở đây: lấy refreshToken từ login response, đổi tên accessToken → originalToken
    const loginResp = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'emilyspass' },
    });
    const { refreshToken, accessToken: originalToken } = await loginResp.json();

    const refreshResp = await request.post('/auth/refresh', {
      data: { refreshToken, expiresInMins: 30 },
    });

    expect(refreshResp.status()).toBe(200);
    const refreshBody = await refreshResp.json();

    expect(refreshBody).toHaveProperty('accessToken');
    // Token mới phải là JWT hợp lệ
    expect(refreshBody.accessToken.split('.')).toHaveLength(3);
  });
});
```

> 🔍 **Câu hỏi kiểm tra:** Trong TC-AUTH-003, nếu bạn viết `Authorization: accessToken` (thiếu chữ "Bearer "), điều gì xảy ra?
> → Server trả 401. Header sai format — server không nhận ra đây là Bearer token scheme.

---

## Bước 3.3 — Test Todos (Bài Tập Tự Làm)

Tạo `tests/todos.spec.ts`. Đây là bài tập tự làm — không có code mẫu, chỉ có danh sách và gợi ý.

```
TC-TODO-001 | GET /todos trả về danh sách paginated
TC-TODO-002 | Mỗi todo có: id, todo, completed, userId
TC-TODO-003 | completed là boolean thực (không phải string)  ← quan trọng nhất
TC-TODO-004 | GET /todos/:id trả về đúng todo
TC-TODO-005 | GET /todos/:id id không tồn tại → 404
TC-TODO-006 | GET /todos/random → 1 todo hợp lệ
TC-TODO-007 | GET /todos/random/5 → đúng 5 todos
TC-TODO-008 | POST /todos/add → 201 + data reflection
TC-TODO-009 | PUT /todos/:id update completed status
TC-TODO-010 | DELETE /todos/:id → confirmation
```

**Gợi ý riêng cho TC-TODO-003 — đây là test tinh tế nhất:**

```typescript
// ❌ KHÔNG ĐỦ — "true" (string) cũng pass vì truthy
expect(todo.completed).toBeTruthy();

// ✅ ĐỦ — kiểm tra TYPE thực sự
expect(typeof todo.completed).toBe('boolean');

// Tại sao quan trọng?
// Kịch bản thực tế: server đang hoạt động đúng, rồi ai đó refactor
// và vô tình serialise boolean thành string "true" / "false"
// → toBeTruthy() vẫn pass (bỏ sót bug)
// → typeof check fail ngay (bắt được)
//
// Code dùng completed:
// if (todo.completed)          → cả hai đều true (không phát hiện)
// if (todo.completed === true) → "true" !== true (phát hiện được)
```

---

# GIAI ĐOẠN 4 — Tách Data, Helper Functions, Hiểu Framework

## Bước 4.1 — Nhận Ra Vấn Đề Trước Khi Giải Quyết

Sau khi viết 3 giai đoạn, nhìn lại code và tìm những chỗ **lặp đi lặp lại**:

**Lặp 1 — ID hardcode:**
```typescript
// Trong products.spec.ts:
await request.get('/products/999999');  // không tồn tại
await request.get('/products/1');       // tồn tại

// Trong mutations.spec.ts:
await request.put('/products/999999', ...);
await request.delete('/products/1');

// → Nếu DummyJSON xóa product id=1, phải tìm và sửa ở nhiều nơi
```

**Lặp 2 — Credentials:**
```typescript
// Trong auth.spec.ts — test 001:
data: { username: 'emilys', password: 'emilyspass' }

// Trong auth.spec.ts — test 003:
data: { username: 'emilys', password: 'emilyspass' }

// Trong auth.spec.ts — test 006:
data: { username: 'emilys', password: 'emilyspass' }
// → 3 chỗ copy-paste. Đổi password → sửa 3 chỗ
```

**Lặp 3 — Sort check logic:**
```typescript
// Trong TC-007 và TC-008 gần như giống hệt nhau
// Chỉ khác toBeLessThanOrEqual vs toBeGreaterThanOrEqual
```

Bước 4 giải quyết 3 lặp này.

---

## Bước 4.2 — Tách Test Data Ra File Riêng

Tạo `data/test-data.ts`:

```typescript
// Dùng TypeScript (không phải JSON) vì:
// → Cho phép comment — giải thích tại sao chọn những giá trị này
// → TypeScript bắt lỗi nếu dùng sai field (JSON thì không)

export const productIds = {
  // IDs chắc chắn tồn tại trong DummyJSON (stable data)
  exists: [1, 2, 3],
  // IDs chắc chắn không tồn tại
  notExists: [999999],
};

export const credentials = {
  // Credentials public của DummyJSON — an toàn để để trong code
  valid: { username: 'emilys', password: 'emilyspass' },
  invalid: { username: 'notauser', password: 'wrongpassword' },
};

export const searchTerms = {
  products: {
    hasResults: 'phone',      // DummyJSON có sản phẩm liên quan đến 'phone'
    noResults: 'zzznoresult', // Không có sản phẩm nào có từ này
  },
};

export const categories = {
  valid: 'smartphones',
  invalid: 'nonexistent-category-xyz',
};
```

**Dùng trong test — thay vì hardcode:**

```typescript
import { productIds, credentials } from '../data/test-data';

// Trước:
await request.get('/products/999999');
await request.post('/auth/login', { data: { username: 'emilys', password: 'emilyspass' } });

// Sau:
await request.get(`/products/${productIds.notExists[0]}`);
await request.post('/auth/login', { data: credentials.valid });
```

---

## Bước 4.3 — Helper Functions Dùng Lại

Tạo `utils/helpers.ts`:

```typescript
// Quy tắc: file này không import gì từ Playwright hay test framework
// "Pure functions": nhận input → trả output → không làm gì khác
// → Dễ hiểu, dễ test, dùng được ở bất kỳ đâu

/**
 * Kiểm tra array đã sort đúng chưa
 *
 * Trả về object thay vì boolean để dễ debug:
 * { ok: true }                          → sort đúng
 * { ok: false, at: 3, values: [9, 2] }  → sai tại index 3: 9 > 2
 */
export function isSorted(
  array: any[],
  field: string,
  order: 'asc' | 'desc'
): { ok: boolean; at?: number; values?: [any, any] } {
  for (let i = 0; i < array.length - 1; i++) {
    const curr = array[i][field];
    const next = array[i + 1][field];
    const isWrong = order === 'asc' ? curr > next : curr < next;

    if (isWrong) {
      return { ok: false, at: i, values: [curr, next] };
    }
  }
  return { ok: true };
}

/**
 * Tạo tên unique tránh conflict giữa test runs
 * uniqueName('Product') → 'Product_1717123456789'
 */
export function uniqueName(prefix: string): string {
  return `${prefix}_${Date.now()}`;
}

/**
 * Kiểm tra string có format JWT không
 */
export function isJwt(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  return parts.length === 3 && parts.every(p => p.length > 0);
}
```

**Dùng `isSorted` thay cho vòng for lặp:**

```typescript
import { isSorted } from '../utils/helpers';

// Trước — 5 dòng lặp lại:
for (let i = 0; i < products.length - 1; i++) {
  expect(products[i].price).toBeLessThanOrEqual(products[i + 1].price);
}

// Sau — 2 dòng, có message debug rõ hơn:
const result = isSorted(products, 'price', 'asc');
expect(result.ok, `Sort sai tại index ${result.at}: ${result.values}`).toBe(true);
```

---

## Bước 4.4 — Anti-patterns Cần Tránh

Đây là những lỗi phổ biến nhất. Mỗi lỗi kèm theo failure message thực tế bạn sẽ thấy — để nhận ra ngay khi gặp.

---

**❌ Quên `await` trước `response.json()`**

```typescript
// SAI — trông ổn nhưng luôn fail
const body = response.json();   // body = Promise { <pending> }, không phải object!
expect(body.id).toBe(1);

// Failure message bạn sẽ thấy:
// "TypeError: Cannot read properties of undefined (reading 'id')"
// Hoặc: "Expected: 1, Received: undefined"
// → Khó hiểu vì không nói gì về await

// ĐÚNG
const body = await response.json();
expect(body.id).toBe(1);
```

---

**❌ Gọi `response.json()` hai lần**

```typescript
// SAI — lần đầu consume stream, lần sau throw error
const body1 = await response.json();
const body2 = await response.json(); // → Error: body used already

// Failure message: "Error: Response body is unavailable"

// ĐÚNG — parse 1 lần, dùng nhiều lần
const body = await response.json();
expect(body.id).toBe(1);
expect(body.title).toBeTruthy();
```

---

**❌ Dùng `toBeTruthy()` khi cần check type**

```typescript
// SAI — "true" (string) cũng pass toBeTruthy()
expect(todo.completed).toBeTruthy();

// Failure message khi bug xảy ra: KHÔNG CÓ — test vẫn pass dù data sai type

// ĐÚNG — kiểm tra đúng type
expect(typeof todo.completed).toBe('boolean');
// Failure message rõ: "Expected: 'boolean', Received: 'string'"
```

---

**❌ Tests phụ thuộc nhau qua shared variable**

```typescript
// SAI — test 2 crash nếu test 1 fail hoặc chạy riêng lẻ
let createdId: number;

test('tạo product', async ({ request }) => {
  const body = await (await request.post('/products/add', { data: {...} })).json();
  createdId = body.id; // Shared state — nguy hiểm!
});

test('xóa product vừa tạo', async ({ request }) => {
  await request.delete(`/products/${createdId}`); // Phụ thuộc test trên
  // Failure message: "DELETE /products/undefined → 404"
});

// ĐÚNG — mỗi test hoàn toàn độc lập
test('xóa product', async ({ request }) => {
  const response = await request.delete('/products/1');
  expect(response.status()).toBe(200);
});
```

---

**❌ Dùng `toBe` để so sánh array hoặc object**

```typescript
// SAI — toBe so sánh reference, không so sánh nội dung
const arr1 = [1, 2, 3];
const arr2 = [1, 2, 3];
expect(arr1).toBe(arr2); // FAIL — arr1 và arr2 là 2 object khác nhau trong memory

// Failure message: "Expected: [1,2,3], Received: [1,2,3]"
// Trông y hệt nhau nhưng vẫn fail — rất khó hiểu

// ĐÚNG — toEqual so sánh nội dung (deep equality)
expect(arr1).toEqual(arr2); // PASS
```

---

## Bước 4.5 — Chạy Toàn Bộ và Đọc Report

```bash
# Chạy tất cả
npx playwright test

# Chỉ 1 file
npx playwright test tests/auth.spec.ts

# Chỉ 1 test theo tên
npx playwright test --grep "TC-AUTH-001"

# Xem HTML report
npx playwright show-report reports/html
```

**Cách đọc khi có test fail:**

Report hiển thị:
1. Tên test fail
2. Dòng code gây ra fail
3. `Expected: 200 / Received: 404` — đây là thông tin quan trọng nhất
4. Stack trace — đọc từ dòng đầu tiên chứa tên file của bạn

Kỹ năng đọc failure message quan trọng không kém kỹ năng viết test.

---

## Bước 4.6 — Tại Sao Framework Tồn Tại

Sau khi viết xong 4 giai đoạn, bạn đã tự tay gặp 3 vấn đề:

```
Vấn đề 1 — Login lặp lại:
  auth.spec.ts test 003, 006 đều có đoạn login giống nhau
  → Framework giải quyết bằng Fixture: setup 1 lần, inject vào mọi test

Vấn đề 2 — Endpoint hardcode:
  '/products/1', '/products/999999' rải rác khắp nơi
  → Framework giải quyết bằng API Client: /products/:id sống ở 1 chỗ

Vấn đề 3 — Assertions lặp:
  Mỗi test GET /products đều check { products, total, skip, limit }
  → Framework giải quyết bằng Validator: validate.products.list(response)
```

Framework không phải "best practice để tuân theo" — nó là **giải pháp cho vấn đề bạn vừa tự tay gặp**. Bây giờ khi đọc lại framework v2, bạn sẽ thấy nó hợp lý thay vì phức tạp không cần thiết.

---

## 📋 Checklist Tự Kiểm Tra

**Hiểu khái niệm:**
- [ ] Giải thích được `async/await` và điều gì xảy ra nếu thiếu `await`
- [ ] Giải thích được `{ request }` từ đâu ra, ai tạo nó
- [ ] Phân biệt được 200 / 201 / 400 / 401 / 403 / 404 / 500
- [ ] Giải thích PUT vs PATCH khác nhau thế nào — ví dụ cụ thể
- [ ] Giải thích JWT: 3 phần là gì, tại sao dùng thay vì gửi password mỗi lần
- [ ] Giải thích tại sao DummyJSON mutation không persist và điều đó ảnh hưởng test thế nào

**Viết test:**
- [ ] Viết được GET với pagination (limit + skip) và verify không overlap
- [ ] Viết được POST với request body và verify data reflection
- [ ] Viết được auth flow: login → lấy token → gọi endpoint cần auth
- [ ] Test cả happy path (200/201) và negative case (400/401/404)
- [ ] Mọi assertion đều có custom error message

**Tránh được anti-patterns:**
- [ ] Không quên `await` trước `response.json()`
- [ ] Không gọi `response.json()` hai lần
- [ ] Không dùng `toBeTruthy()` khi cần check boolean type
- [ ] Không để tests phụ thuộc nhau
- [ ] Dùng `toEqual` cho array/object, `toBe` cho primitive

---

## 🔗 Bước Tiếp Theo

Khi thoải mái với cách viết thẳng, đọc lại **Framework v2**. Thứ tự đọc để thấy từng layer giải quyết vấn đề gì:

1. `api/base.client.ts` → giải quyết duplicate URL building
2. `api/products.client.ts` → giải quyết hardcoded endpoints  
3. `validators/response.validator.ts` → giải quyết duplicate assertions
4. `fixtures/api.fixture.ts` → giải quyết duplicate login/setup
5. Migration Guide → pattern để thêm resource mới

---

## 📚 Tài Liệu Tham Khảo

| Tài liệu | Đọc khi nào |
|----------|-------------|
| [playwright.dev/docs/api-testing](https://playwright.dev/docs/api-testing) | Muốn hiểu sâu `APIRequestContext` |
| [dummyjson.com/docs](https://dummyjson.com/docs) | Cần kiểm tra endpoint/params của DummyJSON |
| [jestjs.io/docs/expect](https://jestjs.io/docs/expect) | Danh sách đầy đủ matchers (`toBe`, `toEqual`, `toHaveProperty`...) |
| [typescriptlang.org/docs](https://www.typescriptlang.org/docs/) | Khi TypeScript báo lỗi khó hiểu |