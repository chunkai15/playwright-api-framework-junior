/**
 * Refactored Tests - Phase 4 Code Organization
 * 
 * File này demonstrate best practices sau khi học fundamentals:
 * 1. Tách test data ra file riêng (data/test-data.ts)
 * 2. Dùng helper functions (utils/helpers.ts)
 * 3. Tránh hardcoding, giảm code duplication
 * 4. Dễ maintain khi API thay đổi
 * 
 * Lợi ích:
 * - Test data thay đổi: sửa 1 chỗ (data/test-data.ts), tất cả test updated
 * - Helper functions: viết 1 lần, dùng nhiều nơi
 * - Code sạch: test logic rõ ràng, không bị "noise" từ data setup
 * 
 * Pattern: Separation of Concerns
 * - Test logic: tests/refactored.spec.ts
 * - Test data: data/test-data.ts
 * - Utility functions: utils/helpers.ts
 */

import { test, expect } from '@playwright/test';
import { productIds, credentials, searchTerms } from '../data/test-data';
import { isSorted, isJwt } from '../utils/helpers';

test.describe('Products API - Refactored with helpers', () => {

  /**
   * TC-REF-001: Sử dụng centralized test data
   * 
   * Trước (hardcode):
   * const response = await request.get('/products/1');
   * 
   * Sau (dùng test data):
   * const response = await request.get(`/products/${productIds.exists[0]}`);
   * 
   * Lợi ích:
   * - Nếu DummyJSON xóa product id=1, chỉ update data/test-data.ts
   * - Không cần tìm kiếm trong 5 file test
   * - Rõ ràng: exists[0] = "product chắc chắn tồn tại"
   */
  test('TC-REF-001 | Sử dụng test data từ file', async ({ request }) => {
    // productIds.exists[0] = 1
    // Ý nghĩa: "ID chắc chắn tồn tại trong DummyJSON"
    const response = await request.get(`/products/${productIds.exists[0]}`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.id).toBe(productIds.exists[0]);
  });

  /**
   * TC-REF-002: Sử dụng helper function để check sort
   * 
   * Trước (vòng for loop):
   * for (let i = 0; i < products.length - 1; i++) {
   *   expect(products[i].price).toBeLessThanOrEqual(products[i + 1].price);
   * }
   * 
   * Sau (helper function):
   * const result = isSorted(products, 'price', 'asc');
   * expect(result.ok).toBe(true);
   * 
   * Lợi ích:
   * - Viết 1 lần (utils/helpers.ts), dùng nhiều lần
   * - Khi fix bug sort check, tự động update tất cả tests
   * - Code test sạch, dễ đọc
   */
  test('TC-REF-002 | Sử dụng helper để check sort', async ({ request }) => {
    const response = await request.get('/products?sortBy=price&order=asc');
    expect(response.status()).toBe(200);

    const body = await response.json();
    
    // isSorted(array, field, order): { ok: boolean, at?: number, values?: [any, any] }
    // Trả về object chi tiết để dễ debug nếu fail
    const result = isSorted(body.products, 'price', 'asc');
    
    expect(result.ok, `Sort failed at index ${result.at}: ${result.values}`).toBe(true);
  });

  /**
   * TC-REF-003: Sử dụng credentials từ test data
   * 
   * Trước (hardcode):
   * data: { username: 'emilys', password: 'emilyspass' }
   * 
   * Sau (test data):
   * data: credentials.valid
   * 
   * Lợi ích:
   * - Credentials đặt ở 1 chỗ, dễ quản lý
   * - Dễ thêm nhiều bộ credentials (admin, user, guest, ...)
   */
  test('TC-REF-003 | Sử dụng credentials từ test data', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: credentials.valid,
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    
    // isJwt(token): kiểm tra string có format JWT không
    // Lợi ích: reusable, dễ test, dễ maintain
    expect(isJwt(body.accessToken)).toBe(true);
  });

  /**
   * TC-REF-004: Search với data từ file
   * 
   * searchTerms.products.hasResults = 'phone'
   * → Từ khóa chắc chắn có kết quả
   * 
   * Nếu DummyJSON thay đổi product list:
   * - Cập nhật 1 chỗ (data/test-data.ts)
   * - Tất cả tests vẫn pass
   */
  test('TC-REF-004 | Search với data từ file', async ({ request }) => {
    const response = await request.get(`/products/search?q=${searchTerms.products.hasResults}`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products.length).toBeGreaterThan(0);
  });

  /**
   * TC-REF-005: Test với ID không tồn tại
   * 
   * productIds.notExists[0] = 999999
   * → ID chắc chắn KHÔNG tồn tại
   */
  test('TC-REF-005 | Test với ID không tồn tại', async ({ request }) => {
    const response = await request.get(`/products/${productIds.notExists[0]}`);
    expect(response.status()).toBe(404);
  });
});

/**
 * Tóm tắt Phase 4 - Refactoring:
 * 
 * Vấn đề ở Phase 1-3:
 * - Hardcoded data: '1', 'emilys', 'emilyspass' rải rác khắp file
 * - Duplicated logic: vòng for check sort lặp lại 3 lần
 * - Khó maintain: thay data phải tìm 10 chỗ
 * 
 * Giải pháp Phase 4:
 * - data/test-data.ts: Tập trung data
 * - utils/helpers.ts: Reusable logic
 * - tests/refactored.spec.ts: Clean, readable test code
 * 
 * Đây là foundation để hiểu:
 * - Tại sao framework có BaseClient (tập trung URL building)
 * - Tại sao framework có Fixtures (tập trung setup logic)
 * - Tại sao framework có Validators (tập trung assertion logic)
 * 
 * Khi đọc production framework, bạn sẽ thấy:
 * "Ah, đây là solution cho vấn đề mà tôi đã gặp ở Phase 1-3!"
 */
