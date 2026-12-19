import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, TEST_PASSWORD } from "./accounts";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByLabel("كلمة المرور").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
}

test.describe("Self-registration", () => {
  test("a student registers, waits, and gets in after the teacher approves", async ({ browser, isMobile }) => {
    test.setTimeout(120_000);
    const name = `طالب جديد ${isMobile ? "موبايل" : "كمبيوتر"}`;
    const email = `new-student-${isMobile ? "m" : "d"}-${Date.now()}@example.test`;
    const studentCtx = await browser.newContext({ locale: "ar-EG" });
    const student = await studentCtx.newPage();

    await student.goto("/login");
    await student.getByRole("link", { name: "أنشئ حسابًا" }).click();
    // The dev server compiles /register on the first visit.
    await expect(student).toHaveURL(/\/register$/, { timeout: 20_000 });
    await student.waitForLoadState("networkidle");

    await student.getByRole("button", { name: "إرسال الطلب" }).click();
    await expect(student.getByText("اختر المدرس.", { exact: true })).toBeVisible();

    // By id: Next keeps the login page hidden in the document, and its fields share these labels.
    await student.getByLabel("الاسم بالكامل").fill(name);
    await student.getByRole("combobox", { name: "المدرس" }).selectOption({ label: ACCOUNTS.admin.name });
    await student.getByRole("combobox", { name: "الصف" }).selectOption("sec3");
    await student.locator("#register-email").fill(email);
    await student.locator("#register-password").fill(TEST_PASSWORD);
    await student.locator("#register-confirm").fill(TEST_PASSWORD);
    await student.getByRole("button", { name: "إرسال الطلب" }).click();
    await expect(student.getByRole("status")).toContainText("تم إرسال طلبك", { timeout: 20_000 });

    await signIn(student, email);
    await expect(student.getByRole("alert").filter({ hasText: "انتظر الموافقة" })).toBeVisible();

    const adminCtx = await browser.newContext({ locale: "ar-EG" });
    const admin = await adminCtx.newPage();
    await signIn(admin, ACCOUNTS.admin.email);
    await expect(admin).toHaveURL(/\/admin$/, { timeout: 20_000 });
    await admin.waitForLoadState("networkidle");
    await admin.getByRole("button", { name: `الموافقة على ${name}` }).click();
    await expect(admin.getByText("تمت الموافقة. يستطيع الطالب الدخول الآن.")).toBeVisible({ timeout: 20_000 });
    await adminCtx.close();

    await signIn(student, email);
    await expect(student).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
    await studentCtx.close();
  });
});
