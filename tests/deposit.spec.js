import fs from "fs";
import path from "path";
import { test, expect } from "@playwright/test";
import { parse } from "csv-parse/sync";

const records = parse(fs.readFileSync(path.join("resources", "input_success.csv")), {
    columns: true,
    skip_empty_lines: true,
});

const SIZE_USER = 2;
let idx = 1;
const data_test = {}
for (const record of records) {
    if (idx > SIZE_USER)
        break;

    data_test[idx++] = {
        username: record.username,
        password: record.password
    }
}

test.describe('Deposit', () => {
        test(`should deposit`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ฝากเงินDeposit').click();

            const amounts = [1, 50000, 100000];
            
            for (const amount of amounts) {
                let balance = page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                await page.getByPlaceholder('0').fill(amount.toString());
                await page.getByRole('button', { name: 'ฝากเงิน' }).click();
                await page.waitForTimeout(500);
                await expect(page.locator('span[role="status"]')).toContainText('Notification ฝากเงินสำเร็จ');
                let newBalance = page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
        
                await expect(newBalance).not.toBe(balance);
                
                balance = parseInt((await balance).substring(23).replace(',', ''));
                newBalance = parseInt((await newBalance).substring(23).replace(',', ''));
                
                await expect(newBalance).toBeGreaterThanOrEqual(balance);
                await expect(newBalance).toBe(balance + amount);
            }
        });

        test(`shouldn't deposit (negative and zero amounts)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ฝากเงินDeposit').click();

            const testAmounts = [-1, 0];
            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            
            for (const amount of testAmounts) {
            await page.getByPlaceholder('0').fill(amount.toString());
            await expect(page.getByRole('button', { name: 'ฝากเงิน' })).toBeDisabled();
            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await expect(newBalance).toBe(balance);
            }
        });

        test(`shouldn't deposit (exceeds maximum amount)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ฝากเงินDeposit').click();

            const testAmounts = [100001, 200000];
            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            
            for (const amount of testAmounts) {
            await page.getByPlaceholder('0').fill(amount.toString());
            await page.getByRole('button', { name: 'ฝากเงิน' }).click();
            await page.waitForTimeout(500);
            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await expect(newBalance).toBe(balance);
            }
        });
});
