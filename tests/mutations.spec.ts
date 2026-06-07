/**
 * Mutations API Tests - POST, PUT, PATCH, DELETE
 * 
 * File này test các operations thay đổi data:
 * - POST: Tạo mới (Create)
 * - PUT: Update toàn bộ (Replace)
 * - PATCH: Update một phần (Partial update)
 * - DELETE: Xóa (Delete)
 * 
 * HTTP Methods:
 * - GET: Đọc data (idempotent, safe)
 * - POST: Tạo mới (không idempotent)
 * - PUT: Thay thế toàn bộ (idempotent)
 * - PATCH: Cập nhật một phần (không idempotent)
 * - DELETE: Xóa (idempotent)
 * 
 * Idempotent = Gọi nhiều lần cùng kết quả
 * - PUT /products/1 (gọi 3 lần) → product 1 được update 3 lần nhưng kết quả giống nhau
 * - POST /products/add (gọi 3 lần) → tạo 3 products khác nhau
 * 
 * Status codes cho mutations:
 * - 201 Created: Tạo mới thành công
 * - 200 OK: Update/Delete thành công
 * - 204 No Content: Delete thành công (không trả body)
 * - 404 Not Found: Resource không tồn tại
 */

import { test, expect } from '@playwright/test';

test.describe('Mutations API', () => {

  // ================================================================
  // POST - Create (Tạo mới)
  // ================================================================

  /**
   * TC-MUT-001: Tạo product mới
   * 
   * Mục đích: Test POST request với request body
   * 
   * Request body (JSON):
   * - Phải set header Content-Type: application/json
   * - Playwright config đã set sẵn header này
   * 
   * Response:
   * - Status 201 Created (khác 200)
   * - Body chứa data vừa tạo + ID mới
   * - Server "reflects back" data client gửi
   */
  test('TC-MUT-001 | POST /products/add tạo product mới → 201', async ({ request }) => {
    const newProduct = {
      title: 'Test Product',
      price: 99.99,
      description: 'A test product',
      category: 'electronics',
    };

    const response = await request.post('/products/add', {
      data: newProduct,
    });

    // POST thành công → 201 Created
    // Khác 200 OK (dùng cho GET, PUT, DELETE)
    expect(response.status()).toBe(201);

    const body = await response.json();
    
    // Data reflection: Server trả lại đúng data client gửi
    expect(body.title).toBe(newProduct.title);
    expect(body.price).toBe(newProduct.price);
    expect(body.description).toBe(newProduct.description);
    expect(body.category).toBe(newProduct.category);
    
    // Server gán ID mới cho resource
    expect(body).toHaveProperty('id');
    expect(typeof body.id).toBe('number');
  });

  /**
   * TC-MUT-002: POST với data thiếu fields
   * 
   * Mục đích: Test validation (hoặc thiếu validation)
   * 
   * DummyJSON không validate → vẫn trả 201
   * Real API nên validate và trả 400 Bad Request
   */
  test('TC-MUT-002 | POST /products/add với data thiếu required fields', async ({ request }) => {
    const response = await request.post('/products/add', {
      data: { title: 'Only Title' },
    });

    // DummyJSON demo behavior: không validate
    // Real API: expect(response.status()).toBe(400);
    expect(response.status()).toBe(201);
  });

  // ================================================================
  // PUT - Full Update (Thay thế toàn bộ)
  // ================================================================

  /**
   * TC-MUT-003: Update toàn bộ product
   * 
   * PUT = Replace toàn bộ resource
   * - Gửi toàn bộ fields
   * - Server thay thế object cũ bằng object mới
   * 
   * Khác PATCH: PATCH chỉ gửi fields cần update
   */
  test('TC-MUT-003 | PUT /products/:id update toàn bộ product', async ({ request }) => {
    const updatedData = {
      title: 'Updated Product',
      price: 199.99,
      description: 'Updated description',
      category: 'furniture',
    };

    const response = await request.put('/products/1', {
      data: updatedData,
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    
    // ID không đổi
    expect(body.id).toBe(1);
    
    // Data được update
    expect(body.title).toBe(updatedData.title);
    expect(body.price).toBe(updatedData.price);
  });

  /**
   * TC-MUT-004: PUT với ID không tồn tại
   * 
   * PUT /products/999999:
   * - Một số API: Tạo mới với ID đó (nếu client cung cấp ID)
   * - Một số API: 404 Not Found
   * 
   * DummyJSON: 404
   */
  test('TC-MUT-004 | PUT /products/:id với id không tồn tại → 404', async ({ request }) => {
    const response = await request.put('/products/999999', {
      data: { title: 'Updated' },
    });

    expect(response.status()).toBe(404);
  });

  // ================================================================
  // PATCH - Partial Update (Cập nhật một phần)
  // ================================================================

  /**
   * TC-MUT-005: Update một phần product
   * 
   * PATCH = Update 1 hoặc vài fields
   * - Gửi chỉ fields cần update
   * - Server merge với data cũ
   * - Các fields khác giữ nguyên
   */
  test('TC-MUT-005 | PATCH /products/:id update một phần', async ({ request }) => {
    const response = await request.patch('/products/1', {
      data: { price: 299.99 },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.id).toBe(1);
    expect(body.price).toBe(299.99);
    
    // Các fields khác phải vẫn còn (không bị xóa)
    expect(body).toHaveProperty('title');
    expect(body).toHaveProperty('description');
  });

  /**
   * TC-MUT-006: Hiểu sự khác biệt PUT vs PATCH
   * 
   * PUT: Gửi toàn bộ object, server replace
   * PATCH: Gửi 1 phần, server merge
   * 
   * Ví dụ:
   * PUT /products/1 { title: "New", price: 100 }
   * → Product becomes: { id: 1, title: "New", price: 100, description: null, ... }
   * 
   * PATCH /products/1 { price: 100 }
   * → Product becomes: { id: 1, title: "Old", price: 100, description: "Old desc", ... }
   */
  test('TC-MUT-006 | PATCH vs PUT - hiểu khác biệt', async ({ request }) => {
    // PATCH: gửi 1 field
    const patchResp = await request.patch('/products/1', {
      data: { price: 999 },
    });
    const patchBody = await patchResp.json();
    
    // Server reflects: price thay đổi, title vẫn còn
    expect(patchBody.price).toBe(999);
    expect(patchBody).toHaveProperty('title');
  });

  // ================================================================
  // DELETE - Xóa
  // ================================================================

  /**
   * TC-MUT-007: Xóa product
   * 
   * DELETE request:
   * - Không cần request body (thường)
   * - Response: 200 + deleted object, hoặc 204 No Content
   * 
   * DummyJSON trả về object đã xóa + isDeleted flag
   */
  test('TC-MUT-007 | DELETE /products/:id xóa product', async ({ request }) => {
    const response = await request.delete('/products/1');

    expect(response.status()).toBe(200);

    const body = await response.json();
    
    // DummyJSON trả về object đã xóa
    expect(body).toHaveProperty('id');
    expect(body.id).toBe(1);
    expect(body).toHaveProperty('isDeleted');
    expect(body.isDeleted).toBe(true);
  });

  /**
   * TC-MUT-008: DELETE với ID không tồn tại
   */
  test('TC-MUT-008 | DELETE /products/:id với id không tồn tại → 404', async ({ request }) => {
    const response = await request.delete('/products/999999');
    expect(response.status()).toBe(404);
  });

  // ================================================================
  // Important Note về DummyJSON
  // ================================================================

  /**
   * TC-MUT-009: DummyJSON không persist data
   * 
   * QUAN TRỌNG: Đây là demo API, không phải production
   * 
   * Behavior:
   * - POST /products/add → tạo product với ID mới (ví dụ 201)
   * - GET /products/201 → 404 (không tìm thấy)
   * 
   * Lý do: DummyJSON không lưu data vào database
   * - Mỗi request đều trả về fake data
   * - Mutations không thực sự thay đổi database
   * 
   * Trong production:
   * - POST → data được lưu vào DB
   * - GET → data được đọc từ DB
   * - Data persist giữa các requests
   */
  test('TC-MUT-009 | Hiểu rằng DummyJSON không persist data', async ({ request }) => {
    // Tạo product mới
    const createResp = await request.post('/products/add', {
      data: { title: 'Temporary Product', price: 50 },
    });
    const created = await createResp.json();
    const newId = created.id;

    // DummyJSON KHÔNG persist
    // GET /products/201 sẽ trả 404 hoặc random product
    console.log(`Created product with id ${newId}, but GET may return 404 - this is expected DummyJSON behavior`);
  });

  // ================================================================
  // Mutations với Auth
  // ================================================================

  /**
   * TC-MUT-010: POST với authentication
   * 
   * Một số endpoints yêu cầu auth để mutate data
   * 
   * Ví dụ: /carts/add - thêm items vào cart
   * - Cần login để biết cart của user nào
   * - Gửi token trong header
   */
  test('TC-MUT-010 | POST /carts/add với auth token', async ({ request }) => {
    // Login để lấy token
    const loginResp = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'emilyspass' },
    });
    const { accessToken } = await loginResp.json();

    // Add cart với auth
    const response = await request.post('/carts/add', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      data: {
        userId: 1,
        products: [
          { id: 1, quantity: 2 },
          { id: 2, quantity: 1 },
        ],
      },
    });

    expect(response.status()).toBe(201);

    const body = await response.json();
    expect(body).toHaveProperty('id');
    expect(body.userId).toBe(1);
    expect(body.products).toBeInstanceOf(Array);
    expect(body.products).toHaveLength(2);
  });
});
