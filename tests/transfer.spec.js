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

test.describe('Transfer', () => {
        test(`should transfer`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ฝากเงินDeposit').click();

            // Deposit 100000 twice
            for (let i = 0; i < 2; i++) {
                await page.getByPlaceholder('0').fill('100000');
                await page.getByRole('button', { name: 'ฝากเงิน' }).click();
                await page.waitForTimeout(500);
                await expect(page.locator('span[role="status"]')).toContainText('Notification ฝากเงินสำเร็จ');
            }
            await page.getByRole('button', { name: 'กลับ' }).click();

            await page.getByText('โอนเงินTransfer').click();
            await expect(page.getByText('ฝากเงินDeposit')).toBeHidden();
            await expect(page.getByText('ถอนเงินWithdrawal')).toBeHidden();

            const transferAmounts = [1, 100, 200000];
            
            for (const amount of transferAmounts) {
                let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                balance = parseInt(balance.substring(23).replace(',', ''));

                await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
                await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill(data_test[2].username);
                await page.getByPlaceholder('0').click();
                await page.getByPlaceholder('0').fill(amount.toString());
                await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
                await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('test');
                await page.getByRole('button', { name: 'โอนเงิน ฿' }).click();

                await page.waitForTimeout(500);
                await expect(page.locator('span[role="status"]')).toContainText('Notification โอนเงินสำเร็จ');

                let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                newBalance = parseInt(newBalance.substring(23).replace(',', ''));
                await expect(newBalance).toEqual(balance - amount);
            }
        });

        test(`shouldn't transfer (transfer more than own balance)`, async ({ page }) => {
                await page.goto('https://atm-buddy-lite.lovable.app/');
                await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
                await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
                await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
                await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
                await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
                await page.getByText('โอนเงินTransfer').click();

                await expect(page.getByText('ฝากเงินDeposit')).toBeHidden();
                await expect(page.getByText('ถอนเงินWithdrawal')).toBeHidden();

                await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
                await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill(data_test[2].username);
                
                let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                balance = parseInt(balance.substring(23).replace(',', ''));

                await page.getByPlaceholder('0').click();
                await page.getByPlaceholder('0').fill((balance+1).toString());
                await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
                await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('ayyi');
                await expect(page.getByRole('button', { name: 'โอนเงิน ฿' })).toBeDisabled();

                let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                newBalance = parseInt(newBalance.substring(23).replace(',', ''));
                await expect(newBalance).toEqual(balance);
        });

        test(`shouldn't transfer (character more than 50)`, async ({ page }) => {
                await page.goto('https://atm-buddy-lite.lovable.app/');
                await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
                await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
                await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
                await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
                await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
                await page.getByText('โอนเงินTransfer').click();

                await expect(page.getByText('ฝากเงินDeposit')).toBeHidden();
                await expect(page.getByText('ถอนเงินWithdrawal')).toBeHidden();

                await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
                await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill(data_test[2].username);
                
                let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                balance = parseInt(balance.substring(23).replace(',', ''));

                await page.getByPlaceholder('0').click();
                await page.getByPlaceholder('0').fill((1).toString());

                await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
                await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('a'.repeat(51));
                const inputNote = await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).inputValue();
                await expect(inputNote).toBe('a'.repeat(50));
                await expect(page.getByRole('button', { name: 'โอนเงิน ฿' })).toBeEnabled();
                await page.getByRole('button', { name: 'โอนเงิน ฿' }).click();

                await page.waitForTimeout(500);
                await expect(page.locator('span[role="status"]')).toContainText('Notification โอนเงินสำเร็จ');

                let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
                newBalance = parseInt(newBalance.substring(23).replace(',', ''));
                await expect(newBalance).toEqual(balance-1);
        });    

        test(`shouldn't transfer (invalid input)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();

            await page.getByText('โอนเงินTransfer').click();

            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill(data_test[2].username);
            await page.getByPlaceholder('0').click();
            await page.getByPlaceholder('0').fill('0');
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('test');
            await expect(page.getByRole('button', { name: 'โอนเงิน ฿' })).toBeDisabled();
            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await expect(newBalance).toBe(balance);
        });

        test(`shouldn't transfer (invalid input - exceeds maximum)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('ฝากเงินDeposit').click();

            // Deposit 100000 twice
            for (let i = 0; i < 2; i++) {
            await page.getByPlaceholder('0').fill('100000');
            await page.getByRole('button', { name: 'ฝากเงิน' }).click();
            await page.waitForTimeout(500);
            await expect(page.locator('span[role="status"]')).toContainText('Notification ฝากเงินสำเร็จ');
            }
            await page.getByRole('button', { name: 'กลับ' }).click();

            await page.getByText('โอนเงินTransfer').click();

            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill(data_test[2].username);
            await page.getByPlaceholder('0').click();
            await page.getByPlaceholder('0').fill('200001');
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('test');
            await page.getByRole('button', { name: 'โอนเงิน ฿' }).click();

            await page.waitForTimeout(500);

            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await expect(newBalance).toEqual(balance);
        });


        test(`shouldn't transfer (own account)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('โอนเงินTransfer').click();
             
            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();

            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill(data_test[1].username);
            await page.getByPlaceholder('0').click();
            await page.getByPlaceholder('0').fill('100');
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('test');
            await page.getByRole('button', { name: 'โอนเงิน ฿' }).click();
            await page.waitForTimeout(500);
            
            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await expect(newBalance).toBe(balance);
        });

        test(`shouldn't transfer (nonexistent account)`, async ({ page }) => {
            await page.goto('https://atm-buddy-lite.lovable.app/');
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).click();
            await page.getByRole('textbox', { name: 'ตัวอย่าง:' }).fill(data_test[1].username);
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).click();
            await page.getByRole('textbox', { name: 'รหัส PIN 4 หลัก' }).fill(data_test[1].password);
            await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
            await page.getByText('โอนเงินTransfer').click();

            let balance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();

            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).click();
            await page.getByRole('textbox', { name: 'กรอกหมายเลขบัญชี 6 หลัก' }).fill('999999');
            await page.getByPlaceholder('0').click();
            await page.getByPlaceholder('0').fill('100');
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).click();
            await page.getByRole('textbox', { name: 'เช่น เงินค่าอาหาร, ค่าเช่าบ้าน' }).fill('test');
            await page.getByRole('button', { name: 'โอนเงิน ฿' }).click();
            await page.waitForTimeout(500);
            
            let newBalance = await page.locator('div').filter({ hasText: 'ปัจจุบัน฿' }).nth(4).textContent();
            await expect(newBalance).toBe(balance);
        });
});
