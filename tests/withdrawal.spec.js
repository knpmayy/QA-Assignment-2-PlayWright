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

test.describe('Withdrawal', () => {
        test(`should withdrawal`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[2].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[2].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ถอนเงินWithdrawal').click();

            const amounts = [100, 1000, 50000];

            for (const amount of amounts) {
                let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                await page.getByPlaceholder('0').click();
                await page.getByPlaceholder('0').fill(amount.toString());
                await page.getByRole('button', { name: 'ถอนเงิน ฿' }).click();
                await page.waitForTimeout(500);
                await expect(page.locator('span[role="status"]')).toContainText('Notification ถอนเงินสำเร็จ');
                let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();

                await expect(newBalance).not.toBe(balance);

                balance = parseInt(balance.substring(23).replace(',', ''));
                newBalance = parseInt(newBalance.substring(23).replace(',', ''));

                await expect(newBalance).toBeLessThan(balance);
                await expect(newBalance).toBe(balance - amount);
            }
        });

        test(`shouldn't withdrawl (not enough money)`, async ({ page }) => {
                await page.goto('https://atm-buddy-lite.lovable.app/');
                await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
                await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
                await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
                await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
                await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
                await page.getByText('ถอนเงินWithdrawal').click();
                await page.getByPlaceholder('0').click();
                
                let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                balance = balance.substring(23).replace(',', '');
                await page.getByPlaceholder('0').fill(balance);

                await page.getByRole('button', { name: 'ถอนเงิน ฿' }).click();
                await page.getByPlaceholder('0').click();
                await page.getByPlaceholder('0').fill('100');
                await page.waitForTimeout(1000);
                await expect(page.locator('form').locator('button').last()).toBeDisabled({ timeout: 10000 });
        });

        test(`shouldn't withdrawal (not step of 100 and exceeds limits)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ถอนเงินWithdrawal').click();

            const invalidAmounts = [98, 99, 50001, 100000];
            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            balance = parseInt(balance.substring(23).replace(',', ''));

            for (const amount of invalidAmounts) {
                await page.getByPlaceholder('0').click();
                await page.getByPlaceholder('0').fill(amount.toString());
                const amountInput = page.locator('input').first();
                const message = await amountInput.evaluate((el) => el.validationMessage);
                await expect(message.length).toBeGreaterThan(0);
            }

            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            newBalance = parseInt(newBalance.substring(23).replace(',', ''));
            await expect(newBalance).toEqual(balance);
        });
});
