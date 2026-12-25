import { test, expect } from "@playwright/test";

test.describe("CareBridge End-to-End Flows", () => {
  test("Landing page renders headline, navigation, and demo disclaimer with no console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await expect(page).toHaveTitle(/CareBridge/i);
    await expect(page.getByText("CareBridge").first()).toBeVisible();
    await expect(page.getByText("Connecting Patients and Better Care.").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Your Medical History/i })
    ).toBeVisible();
    await expect(
      page.getByText("DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM").first()
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Start Patient Check-in" }).first()
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Doctor Login" }).first()).toBeVisible();
    await page.screenshot({ path: "test-results/01-landing.png", fullPage: false });
    expect(consoleErrors).toEqual([]);
  });

  test("Patient kiosk: registration -> language -> consent -> abdominal pain adaptive interview -> sample OCR", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/kiosk");
    await page.getByRole("button", { name: "Fill Demo Patient" }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    // Step 2: language selection
    await expect(
      page.getByRole("heading", { name: /Select Preferred Language/i })
    ).toBeVisible();
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    // Step 3: Informed consent
    await expect(page.getByRole("heading", { name: /Informed Consent/i })).toBeVisible();
    const checkboxes = page.locator('input[type="checkbox"]');
    const count = await checkboxes.count();
    for (let i = 0; i < count; i++) {
      await checkboxes.nth(i).check();
    }
    await page.getByRole("button", { name: /I Accept/i }).click();

    // Step 4: confirmation & start allopathic interview
    await expect(page.getByRole("heading", { name: /Confirm Your Details/i })).toBeVisible();
    await page.getByRole("button", { name: /Start AI History Intake/i }).click();

    await expect(page).toHaveURL(/\/kiosk\/.+\/interview/);
    await page.getByRole("button", { name: "Abdominal pain" }).click();
    await expect(page.getByText(/abdominal-pain pathway/i)).toBeVisible();
    await page.screenshot({ path: "test-results/02-interview.png" });

    // Test sample document upload flow
    await page.getByRole("link", { name: /Upload Previous Reports/i }).click();
    await expect(page).toHaveURL(/\/kiosk\/.+\/documents/);
    await page.getByRole("button", { name: /Test Sample Pathology Lab Report/i }).click();
    await expect(page.getByText("HbA1c")).toBeVisible();
    await expect(page.getByText("Out of range").first()).toBeVisible();
    await page.screenshot({ path: "test-results/03-documents.png" });

    expect(consoleErrors).toEqual([]);
  });

  test("Emergency red-flag engine pauses interview and displays urgent alert modal", async ({
    page,
  }) => {
    await page.goto("/kiosk");
    await page.getByRole("button", { name: "Fill Demo Patient" }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    const checkboxes = page.locator('input[type="checkbox"]');
    for (let i = 0; i < (await checkboxes.count()); i++) {
      await checkboxes.nth(i).check();
    }
    await page.getByRole("button", { name: /I Accept/i }).click();
    await page.getByRole("button", { name: /Start AI History Intake/i }).click();

    await page
      .locator("textarea")
      .fill("Severe chest pain with breathlessness and cold sweat");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page.getByText("RF_CARDIAC_DYSPNEA")).toBeVisible();
    await page.screenshot({ path: "test-results/04-emergency.png" });
  });

  test("Doctor dashboard login, patient record review, summary edit persistence, OCR & FHIR tabs", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/login");
    await page.getByRole("button", { name: /Doctor — Dr. Priya Deshmukh/i }).click();
    await expect(page).toHaveURL(/\/doctor/);
    await expect(page.getByText("Arjun Mehta (Demo)").first()).toBeVisible();
    await expect(page.getByText("Vikram Sharma (Demo)")).toBeVisible();
    await page.screenshot({ path: "test-results/05-doctor-dashboard.png" });

    // Open Vikram Sharma's chart
    const row = page.locator("tr", { hasText: "Vikram Sharma (Demo)" });
    await row.getByRole("link", { name: "Review" }).click();
    await expect(page).toHaveURL(/\/doctor\/patients\//);
    await expect(page.getByText("1. Patient Demographics")).toBeVisible();
    await expect(page.getByText("13. Missing Information")).toBeVisible();
    await page.screenshot({ path: "test-results/06-patient-record.png" });

    // Edit summary note & confirm persistence across reload
    await page.locator("textarea").first().fill("E2E verified: review HbA1c trend next visit.");
    await page.getByRole("button", { name: /Approve Draft/i }).click();
    await expect(page.getByText(/Clinical record updated/i)).toBeVisible();
    await page.reload();
    await expect(page.getByText("APPROVED").first()).toBeVisible();

    // Check Documents & OCR tab
    await page.getByRole("button", { name: /Documents & OCR/i }).click();
    await expect(page.getByText("sample-prescription.svg").first()).toBeVisible();

    // Check Medical Timeline tab
    await page.getByRole("button", { name: /Medical Timeline/i }).click();
    await expect(page.getByText("Unknown date").first()).toBeVisible();

    // Check FHIR / ABDM Demo tab
    await page.getByRole("button", { name: /FHIR \/ ABDM Demo/i }).click();
    await expect(
      page.getByText("DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM").first()
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("Admin dashboard renders KPIs, charts, kiosk status, and audit logs", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/login");
    await page.getByRole("button", { name: /Admin — Rajesh Kulkarni/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(
      page.getByRole("heading", { name: /Hospital Administration Dashboard/i })
    ).toBeVisible();
    await expect(page.getByText("KIOSK-01")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset Demo Data" })).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: "test-results/07-admin-dashboard.png" });
    expect(consoleErrors).toEqual([]);
  });

  test("Mobile viewport responsiveness check on landing and kiosk", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    await page.goto("/kiosk");
    const kioskOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(kioskOverflow).toBe(false);
  });
});
