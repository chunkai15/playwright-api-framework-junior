/**
 * First Test - Basic GET Request
 * 
 * File này là test đầu tiên để hiểu fundamentals:
 * 1. Cách gọi HTTP request với Playwright
 * 2. Cách kiểm tra (assert) response
 * 3. Async/await trong API testing
 * 
 * Đây là foundation cho tất cả tests sau này.
 */

import { test, expect } from '@playwright/test';

/**
 * Test: GET /products/1
 * 
 * Mục đích: Lấy thông tin của 1 product cụ thể
 * 
 * API endpoint: GET https://dummyjson.com/products/1
 * - Method: GET (đọc data, không thay đổi data)
 * - Path: /products/1 (1 là product ID)
 * 
 * Expected response:
 * - Status: 200 OK
 * - Body: JSON object với product details
 * 
 * Các assertions:
 * 1. Status code = 200 (request thành công)
 * 2. Body có property 'id'
 * 3. id = 1 (đúng product đã request)
 * 4. title tồn tại (không null/undefined/empty)
 * 5. price > 0 (giá phải dương)
 */
test('GET /products/1 – nhận về product với id = 1', async ({ request }) => {
  /**
   * request.get() - Gửi HTTP GET request
   * 
   * Tham số:
   * - '/products/1': URL path (baseURL từ config sẽ tự thêm vào)
   * - Thực tế gọi: https://dummyjson.com/products/1
   * 
   * await - Đợi server phản hồi
   * - API call là async operation (mất thời gian network)
   * - Nếu quên await: response sẽ là Promise pending, không phải data
   * 
   * Ví dụ SAI (quên await):
   * const response = request.get('/products/1');  // ❌ response = Promise
   * const body = response.json();  // ❌ Error: .json() không tồn tại trên Promise
   * 
   * Ví dụ ĐÚNG:
   * const response = await request.get('/products/1');  // ✅ response = APIResponse
   * const body = await response.json();  // ✅ body = object
   */
  const response = await request.get('/products/1');
  
  /**
   * response.status() - Lấy HTTP status code
   * 
   * Không cần await vì status đã có sẵn trong response headers
   * 
   * Common status codes:
   * - 200: OK (thành công)
   * - 201: Created (tạo mới thành công)
   * - 400: Bad Request (data gửi sai)
   * - 401: Unauthorized (chưa login)
   * - 403: Forbidden (không có quyền)
   * - 404: Not Found (không tìm thấy)
   * - 500: Internal Server Error (lỗi server)
   */
  expect(response.status()).toBe(200);
  
  /**
   * response.json() - Parse response body thành JavaScript object
   * 
   * CẦN AWAIT vì:
   * - Phải đọc toàn bộ response body stream
   * - Parse JSON thành object
   * - Mất thời gian (async operation)
   * 
   * Lưu ý quan trọng:
   * - Chỉ gọi .json() MỘT LẦN
   * - Gọi lần 2 sẽ error: "body used already"
   * - Nếu cần dùng nhiều lần, lưu vào biến
   * 
   * Ví dụ SAI:
   * const title = (await response.json()).title;  // Gọi lần 1
   * const price = (await response.json()).price;  // ❌ Error!
   * 
   * Ví dụ ĐÚNG:
   * const body = await response.json();  // Parse 1 lần
   * const title = body.title;  // Dùng nhiều lần
   * const price = body.price;
   */
  const body = await response.json();
  
  /**
   * Assertions - Kiểm tra kết quả
   * 
   * expect() là function từ Jest/Playwright để viết assertions
   * Mỗi assertion kiểm tra 1 điều kiện
   * 
   * Các matchers thường dùng:
   * - .toBe(value): So sánh bằng (===)
   * - .toEqual(object): So sánh object deep equality
   * - .toBeTruthy(): Kiểm tra truthy (khác null/undefined/0/false/'')
   * - .toBeGreaterThan(n): Lớn hơn n
   * - .toHaveProperty('key'): Object có property này
   */
  
  // Kiểm tra response có field 'id'
  expect(body).toHaveProperty('id');
  
  // Kiểm tra id = 1 (chính xác)
  expect(body.id).toBe(1);
  
  // Kiểm tra title tồn tại (truthy)
  // toBeTruthy() pass với: string không rỗng, số khác 0, object, array, true
  // toBeTruthy() fail với: null, undefined, '', 0, false, NaN
  expect(body.title).toBeTruthy();
  
  // Kiểm tra price > 0
  // Product phải có giá dương
  expect(body.price).toBeGreaterThan(0);
  
  // Log response để debug/học
  // Trong thực tế, nên xóa hoặc dùng conditional log (chỉ log khi fail)
  console.log('Response:', JSON.stringify(body, null, 2));
});
