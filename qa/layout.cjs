const { chromium } = require("playwright-core");
const path = require("node:path");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: Number(process.argv[3]), height: 850 } });
    let allowed = ["operasional", "cs", "it", "fasilitas", "analitik"];
    const errors = [];
    page.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    page.setDefaultTimeout(3000);
    await page.route("**/*", async (r) => {
      const url = new URL(r.request().url());
      const p = url.pathname;
      if (p === "/" || p.startsWith("/assets/"))
        return r.fulfill({ path: path.join(process.argv[2], p === "/" ? "index.html" : p) });
      let json = {
        bookings: [],
        payments: [],
        summary: {
          today: 0,
          today_done: 0,
          today_waiting: 0,
          today_playing: 0,
          upcoming: 0,
          same_day_last_week: 0,
        },
        rooms: [],
        tickets: [],
        capacity: [{ outlet_id: "W", outlet_name: "Wijaya", equipment_type: "GDR" }],
        prediction_outlet_ids: ["W"],
        prediction_hours: [9],
        period: {},
        rows: [],
        entity: { fields: [], label: "Test" },
        options: [],
      };
      if (p.endsWith("/predictions")) {
        const slot = {
          predicted_units: 2,
          occupancy_pct: 50,
          status: "Sedang",
          start_hour: 9,
          estimated_revenue_rp: 200000,
        };
        json = {
          slot,
          capacity: 4,
          scheduled_units: 1,
          median_hourly_rate_rp: 100000,
          day: { hourly: [slot], peak: slot, estimated_revenue_rp: 200000 },
        };
      }
      if (p.endsWith("/segments"))
        json = {
          profiles: [],
          equipment_mix: [],
          total_customers: 0,
          total_segments: 0,
          loyal_customers: 0,
          avg_spend_per_booking: null,
        };
      if (p.endsWith("/model-results"))
        json = {
          regression: {
            selected_model: "Test",
            comparison: [{ model: "Test", cv_rmse: 1, cv_mae: 1, cv_r2: 0.5 }],
          },
        };
      if (p.endsWith("/auth/me")) json = { karyawan: { nama: "QA", jabatan: { akses_menu: allowed } } };
      if (p.endsWith("/dashboard/summary"))
        json = {
          date_from: "2026-01-01",
          date_to: "2026-03-31",
          busy_hours: [],
          completed_bookings: 230,
          finished_bookings: 100,
          recorded_revenue_rp: 120000,
          monthly_bookings: [100, 110, 20].map((total_bookings, i) => ({
            month: "2026-0" + (i + 1),
            total_bookings,
          })),
          revenue_by_equipment: [],
        };
      await r.fulfill({
        json,
        headers: {
          "access-control-allow-origin": "http://localhost:5173",
          "access-control-allow-credentials": "true",
        },
      });
    });
    await page.goto("http://localhost:5173/#operasional-booking");
    if (Number(process.argv[3]) <= 640) {
      await page.locator(".sidebar-logout").waitFor();
      await page.locator(".mobile-navigation").selectOption("cs-monitoring");
      await page.locator('a[href="#cs-my-tickets"]').click();
      await page.locator('a[href="#cs-my-tickets"][aria-current]').waitFor();
    }
    for (const id of [
      "operasional-booking",
      "operasional-checkin",
      "cs-monitoring",
      "cs-my-tickets",
      "fas-ruangan",
      "fas-slot",
      "it-ruangan",
      "it-unit",
      "analitik",
    ]) {
      await page.evaluate((id) => (location.hash = id), id);
      await page.waitForTimeout(160);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(over, 0, id + " overflow");
      assert.ok(await page.locator("main section").count());
    }
    await page.getByText("Mar 26", { exact: true }).first().waitFor({ state: "attached" });
    await page.goBack();
    await page.reload();
    await page.locator('a[href="#it-unit"][aria-current]').waitFor();
    for (const id of [
      "analitik-prediksi",
      "analitik-segmentasi",
      "it-evaluasi-model",
      "operasional-payment",
      "analitik",
    ]) {
      await page.evaluate((id) => (location.hash = id), id);
      await page.waitForTimeout(230);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(over, 0, id + " overflow");
      assert.ok(await page.locator("main section").count());
    }
    await page.getByText("Harian", { exact: true }).click();
    await page.locator('input[type="date"]').fill("");
    await page.getByText("Pilih tanggal atau bulan laporan.").waitFor();
    for (allowed of [
      ["operasional", "analitik", "cs", "fasilitas"],
      ["analitik"],
      ["operasional", "cs", "it", "fasilitas", "analitik"],
      ["operasional", "cs"],
      ["operasional", "analitik"],
    ]) {
      await page.reload();
      await page.waitForSelector("main section");
      const values = await page
        .locator(".mobile-navigation option")
        .evaluateAll((list) => list.map((e) => e.value));
      for (const [role, key] of Object.entries({
        operasional: "operasional-booking",
        analitik: "analitik",
        it: "it-karyawan",
        cs: "cs-monitoring",
        fasilitas: "fas-ruangan",
      })) {
        assert.equal(values.includes(key), allowed.includes(role));
      }
      assert.equal(
        await page.locator("#analytics-summary-title").count(),
        allowed.includes("analitik") ? 1 : 0,
      );
    }
    assert.deepEqual(errors, []);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
