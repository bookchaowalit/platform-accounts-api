import { expect, test, type Page } from "@playwright/test";
import { totp } from "../lib/password";
import { apiPort, password, totpSecret } from "./made-up";

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
});
test.afterEach(async ({ page }) => {
  expect(problems).toEqual([]);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over, "the page scrolls sideways").toBeLessThanOrEqual(1);
});

async function signIn(page: Page, secret = password) {
  await page.getByLabel("รหัสผ่าน").fill(secret);
  await page.getByLabel("รหัส 6 หลักจากแอป Authenticator").fill(totp(totpSecret, Math.floor(Date.now() / 30_000)));
  await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
}

test("signs in, adds an identity and a mailbox, edits, deletes and signs out", async ({ page }, info) => {
  const slug = `sample-${info.project.name}-${info.retry}`;
  const address = `${slug}@example.com`;

  await page.goto("/identities");
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, "not-the-password");
  await expect(page.getByRole("alert").filter({ hasText: "ไม่ถูกต้อง" })).toBeVisible();
  await signIn(page);
  await expect(page.getByRole("heading", { name: "ภาพรวม" })).toBeVisible();

  const nav = page.getByRole("navigation");
  await nav.getByRole("link", { name: "ตัวตน" }).click();
  await page.getByLabel("Slug").fill(slug);
  await page.getByLabel("ชื่อที่แสดง").fill("ตัวอย่าง");
  await page.getByLabel(/^Trust zone/).selectOption("z1-public");
  await page.getByRole("button", { name: "เพิ่ม" }).click();
  await expect(page.getByRole("status")).toHaveText("บันทึกแล้ว");
  await page.reload();
  const identity = page.getByRole("row").filter({ hasText: slug });
  await expect(identity).toContainText("ตัวอย่าง");

  await identity.getByRole("link", { name: "แก้ไข" }).click();
  await expect(page.getByRole("heading", { name: /^แก้ไขตัวตน/ })).toBeVisible();
  await page.getByLabel("ชื่อที่แสดง").fill("ชื่อใหม่");
  await page.getByRole("button", { name: "บันทึก" }).click();
  await expect(identity).toContainText("ชื่อใหม่");

  await nav.getByRole("link", { name: "อีเมล" }).click();
  await page.getByLabel(/^ที่อยู่อีเมล/).fill(address);
  await page.getByLabel(/^ตัวตน/).selectOption({ label: slug });
  await page.getByLabel(/^ผู้ให้บริการ/).fill("example");
  await page.getByRole("button", { name: "เพิ่ม" }).click();
  await expect(page.getByRole("status")).toHaveText("บันทึกแล้ว");
  await page.reload();
  const mailbox = page.getByRole("row").filter({ hasText: address });
  await expect(mailbox).toBeVisible();

  // The API stands for the database: the address must have left this app only as ciphertext.
  const received: string[] = await (await fetch(`http://127.0.0.1:${apiPort}/_received`)).json();
  expect(received.join()).toContain('"address_ciphertext":"v1:');
  expect(received.join()).not.toContain(address);

  await mailbox.getByRole("link", { name: "แก้ไข" }).click();
  await page.getByRole("button", { name: "ลบอีเมลนี้" }).click();
  await expect(page).toHaveURL(/\/mailboxes$/);
  await expect(mailbox).toHaveCount(0);

  await page.getByRole("button", { name: "ออกจากระบบ" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/mailboxes");
  await expect(page).toHaveURL(/\/login$/);
});
