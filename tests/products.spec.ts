/**
 * Products API Tests - GET Endpoints
 * 
 * File này test toàn bộ CRUD operations cho products:
 * - GET /products: Lấy danh sách (pagination, sorting, filtering, search)
 * - GET /products/:id: Lấy 1 product cụ thể
 * - GET /products/categories: Lấy danh sách categories
 * 
 * DummyJSON API response format cho collection endpoints:
 * {
 *   "products": [...],  // Array items
 *   "total": 100,       // Tổng số items trong DB
 *   "skip": 0,          // Số items đã skip
 *   "limit": 30         // Số items trả về (mặc định 30)
 * }
 * 
 * Query parameters phổ biến:
 * - limit: Số items mỗi page (mặc định 30)
 * - skip: Số items bỏ qua (dùng cho pagination)
 * - sortBy: Field để sort (price, title, rating, ...)
 * - order: asc (tăng) hoặc desc (giảm)
 * - q: Từ khóa search
 */

import { test, expect } from '@playwright/test';

test.describe('Products API', () => {

  // ================================================================
  // NHÓM 1: GET /products – Danh sách cơ bản
  // Học: Response shape, array validation, data types
  // ================================================================

  /**
   * TC-001: Kiểm tra response shape của collection endpoint
   * 
   * Mục đích: Đảm bảo API trả về đúng format
   * 
   * Tại sao check status trước khi check body?
   * - Nếu server lỗi (500), body sẽ không có 'products'
   * - Check status trước: fail với message rõ "Expected 200, Received 500"
   * - Check body trước: crash với "Cannot read property 'products' of undefined"
   */
  test('TC-001 | GET /products trả về danh sách có đúng shape', async ({ request }) => {
    const response = await request.get('/products');
    expect(response.status()).toBe(200);

    const body = await response.json();
    
    // DummyJSON trả về LUÔN LUÔN theo dạng này cho mọi collection endpoint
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
    // Không cần check tất cả fields, chỉ những fields quan trọng
    const firstProduct = body.products[0];
    expect(firstProduct).toHaveProperty('id');
    expect(firstProduct).toHaveProperty('title');
    expect(firstProduct).toHaveProperty('price');
    
    // Kiểm tra data type - price phải là number, không phải string "99.99"
    // Điều này quan trọng vì code dùng price: if (price > 100) ...
    // Nếu price là string, so sánh sẽ sai: "99" > 100 = false (string comparison)
    expect(typeof firstProduct.price).toBe('number');
  });

  /**
   * TC-002: Lấy 1 product cụ thể
   * 
   * Mục đích: Test single resource endpoint
   * 
   * RESTful pattern:
   * - GET /products: Collection (nhiều items)
   * - GET /products/1: Single resource (1 item)
   */
  test('TC-002 | GET /products/:id trả về đúng product', async ({ request }) => {
    const response = await request.get('/products/1');
    expect(response.status()).toBe(200);

    const body = await response.json();
    
    // Verify đúng product
    expect(body.id).toBe(1);
    expect(body.title).toBeTruthy();
    expect(typeof body.price).toBe('number');
  });

  /**
   * TC-003: Xử lý ID không tồn tại
   * 
   * Mục đích: Test error handling cho invalid resource ID
   * 
   * 404 Not Found:
   * - Resource không tồn tại
   * - URL sai (typo, missing param)
   * 
   * Khác với 400 Bad Request:
   * - 400: Data gửi lên sai (validation error)
   * - 404: Resource không tìm thấy (existence error)
   */
  test('TC-003 | GET /products/:id với id không tồn tại → 404', async ({ request }) => {
    const response = await request.get('/products/999999');
    expect(response.status()).toBe(404);

    const body = await response.json();
    expect(body).toHaveProperty('message');
  });

  // ================================================================
  // NHÓM 2: Pagination
  // Học: limit, skip, overlap prevention
  // ================================================================

  /**
   * TC-004: Pagination với limit
   * 
   * limit=10 → chỉ trả 10 items
   * 
   * Tại sao cần pagination?
   * - Database có thể có hàng triệu records
   * - Trả hết 1 lần: chậm, tốn bandwidth, crash browser
   * - Pagination: chia nhỏ, load nhanh, UX tốt
   */
  test('TC-004 | Pagination limit=10 trả về đúng 10 items', async ({ request }) => {
    const response = await request.get('/products?limit=10');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products).toHaveLength(10);
    expect(body.limit).toBe(10);
  });

  /**
   * TC-005: Pagination với skip
   * 
   * skip=10 → bỏ qua 10 items đầu tiên
   * 
   * Ví dụ: Page 1 (skip=0), Page 2 (skip=10), Page 3 (skip=20)
   */
  test('TC-005 | Pagination skip=10 bỏ qua 10 items đầu', async ({ request }) => {
    const firstPageResp = await request.get('/products?limit=10&skip=0');
    const firstPage = await firstPageResp.json();

    const secondPageResp = await request.get('/products?limit=10&skip=10');
    const secondPage = await secondPageResp.json();

    // Items ở page 1 và page 2 phải khác nhau
    expect(firstPage.products[0].id).not.toBe(secondPage.products[0].id);
  });

  /**
   * TC-006: Kiểm tra pagination không overlap
   * 
   * Mục đích: Đảm bảo skip + limit hoạt động đúng
   * 
   * Overlap = items xuất hiện ở cả 2 pages → bug pagination
   * 
   * Ví dụ SAI:
   * Page 1: items 1,2,3,4,5 (skip=0, limit=5)
   * Page 2: items 3,4,5,6,7 (skip=2, limit=5) → overlap items 3,4,5
   */
  test('TC-006 | Pagination skip + limit không overlap', async ({ request }) => {
    const page1Resp = await request.get('/products?limit=5&skip=0');
    const page1 = await page1Resp.json();
    const page1Ids = page1.products.map((p: any) => p.id);

    const page2Resp = await request.get('/products?limit=5&skip=5');
    const page2 = await page2Resp.json();
    const page2Ids = page2.products.map((p: any) => p.id);

    // Tìm items xuất hiện ở cả 2 pages
    const overlap = page1Ids.filter((id: number) => page2Ids.includes(id));
    
    // Không được có overlap
    expect(overlap).toHaveLength(0);
  });

  // ================================================================
  // NHÓM 3: Sort
  // Học: sortBy, order, ascending/descending
  // ================================================================

  /**
   * TC-007: Sort ascending (tăng dần)
   * 
   * order=asc → giá trị tăng dần
   * Ví dụ: 10, 20, 30, 40 (giá tăng)
   */
  test('TC-007 | Sort by price ascending', async ({ request }) => {
    const response = await request.get('/products?sortBy=price&order=asc');
    expect(response.status()).toBe(200);

    const body = await response.json();
    const products = body.products;

    // Kiểm tra: mỗi item phải ≤ item sau
    for (let i = 0; i < products.length - 1; i++) {
      expect(products[i].price).toBeLessThanOrEqual(products[i + 1].price);
    }
  });

  /**
   * TC-008: Sort descending (giảm dần)
   * 
   * order=desc → giá trị giảm dần
   * Ví dụ: 40, 30, 20, 10 (giá giảm)
   */
  test('TC-008 | Sort by price descending', async ({ request }) => {
    const response = await request.get('/products?sortBy=price&order=desc');
    expect(response.status()).toBe(200);

    const body = await response.json();
    const products = body.products;

    // Kiểm tra: mỗi item phải ≥ item sau
    for (let i = 0; i < products.length - 1; i++) {
      expect(products[i].price).toBeGreaterThanOrEqual(products[i + 1].price);
    }
  });

  /**
   * TC-009: Sort alphabetically (theo chữ cái)
   * 
   * sortBy=title → sort theo tên
   * order=asc → A, B, C, ... Z
   */
  test('TC-009 | Sort by title alphabetically', async ({ request }) => {
    const response = await request.get('/products?sortBy=title&order=asc&limit=5');
    expect(response.status()).toBe(200);

    const body = await response.json();
    const products = body.products;
    
    expect(products.length).toBeGreaterThan(0);

    // Kiểm tra alphabetical order (case-insensitive)
    for (let i = 0; i < products.length - 1; i++) {
      const curr = products[i].title.toLowerCase();
      const next = products[i + 1].title.toLowerCase();
      expect(curr <= next, `Sort failed at index ${i}: "${curr}" should be <= "${next}"`).toBe(true);
    }
  });

  // ================================================================
  // NHÓM 4: Search & Filter
  // Học: Search query, category filter
  // ================================================================

  /**
   * TC-010: Search với từ khóa
   * 
   * q=phone → tìm products có "phone" trong title/description
   * 
   * Search là full-text search, không phải exact match
   */
  test('TC-010 | Search q=phone trả về kết quả liên quan', async ({ request }) => {
    const response = await request.get('/products/search?q=phone');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products.length).toBeGreaterThan(0);

    // Kiểm tra: ít nhất 1 product có "phone" trong title hoặc description
    const firstProduct = body.products[0];
    const titleLower = firstProduct.title.toLowerCase();
    const descLower = (firstProduct.description || '').toLowerCase();
    const hasPhone = titleLower.includes('phone') || descLower.includes('phone');
    
    expect(hasPhone, `Expected product to contain 'phone'. Title: "${firstProduct.title}"`).toBe(true);
  });

  /**
   * TC-011: Search không có kết quả
   * 
   * Mục đích: Test edge case - search với từ khóa không tồn tại
   * 
   * Expected: products rỗng, total = 0
   */
  test('TC-011 | Search không tìm thấy → products rỗng', async ({ request }) => {
    const response = await request.get('/products/search?q=zzznoresult');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products).toHaveLength(0);
    expect(body.total).toBe(0);
  });

  /**
   * TC-012: Filter by category
   * 
   * /products/category/smartphones → chỉ trả products có category = smartphones
   * 
   * Category filter là exact match, không phải search
   */
  test('TC-012 | Filter by category', async ({ request }) => {
    const response = await request.get('/products/category/smartphones');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products.length).toBeGreaterThan(0);

    // Tất cả products phải có category = smartphones
    body.products.forEach((product: any) => {
      expect(product.category).toBe('smartphones');
    });
  });

  /**
   * TC-013: Lấy danh sách categories
   * 
   * Mục đích: Test endpoint trả về metadata (categories list)
   * 
   * Categories là static data, dùng để:
   * - Build category filter UI
   * - Validate category input
   * - Analytics
   */
  test('TC-013 | GET /products/categories trả về danh sách categories', async ({ request }) => {
    const response = await request.get('/products/categories');
    expect(response.status()).toBe(200);

    const categories = await response.json();
    expect(categories).toBeInstanceOf(Array);
    expect(categories.length).toBeGreaterThan(0);
    
    // API trả về objects với slug property, không phải plain strings
    const slugs = categories.map((cat: any) => cat.slug);
    expect(slugs).toContain('smartphones');
  });
});
