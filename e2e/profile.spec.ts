import { expect, test, type Page } from "@playwright/test";

const profileKey = "nutrixcel_v4_profile";
const legacyKeys = ["nutrixcel_v2_profile", "nutrixcel_v3_profile"];
const cacheKey = "nutrixcel_dish_cache_v1";
const ownedKeys = [profileKey, ...legacyKeys, cacheKey];

const fullName = (page: Page) => page.getByLabel("Họ tên (tùy chọn)");
const memberName = (page: Page) => page.getByLabel("Tên thành viên", { exact: true });
const allergy = (page: Page) => page.getByLabel("Dị ứng thực phẩm", { exact: true });
const remember = (page: Page) => page.getByRole("switch", { name: "Lưu trên thiết bị này" });

async function privacy(page: Page) {
  await page.getByRole("link", { name: "Quyền riêng tư", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Quyền riêng tư" })).toBeVisible();
}

async function profile(page: Page) {
  await page.getByRole("navigation", { name: "Chính" })
    .getByRole("link", { name: "Hồ sơ & BMI" }).click();
  await expect(fullName(page)).toBeVisible();
}

async function diary(page: Page) {
  await page.getByRole("navigation", { name: "Chính" })
    .getByRole("link", { name: "Nhật ký" }).click();
  await expect(page.getByRole("heading", { name: "Nhật ký dinh dưỡng", exact: true })).toBeVisible();
}

async function openFreshSession(page: Page) {
  await page.goto("/privacy");
  await expect(remember(page)).toBeEnabled();
  await expect(remember(page)).not.toBeChecked();
}

async function savedProfile(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), profileKey);
}

async function ownedStorage(page: Page) {
  return page.evaluate(keys => [localStorage, sessionStorage].map(area =>
    keys.map(key => area.getItem(key))
  ), ownedKeys);
}

const emptyStorage = [ownedKeys.map(() => null), ownedKeys.map(() => null)];

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin !== origin) return route.abort();
    return route.fallback();
  });
});

test("hồ sơ mặc định chỉ ở bộ nhớ; bật lưu mới giữ qua tải lại", async ({ page }) => {
  await openFreshSession(page);
  await profile(page);
  await fullName(page).fill("Tên tạm giả");
  await allergy(page).fill("Đậu thử");
  await allergy(page).press("Enter");
  await expect(page.getByRole("button", { name: "Xóa dị ứng Đậu thử" })).toBeVisible();
  await diary(page);
  await page.getByRole("button", { name: /Phở bò tái nạm/ }).click();
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await privacy(page);
  await expect(remember(page)).not.toBeChecked();
  expect(await ownedStorage(page)).toEqual(emptyStorage);
  await profile(page);
  await expect(fullName(page)).toHaveValue("Tên tạm giả");
  await page.reload();
  await expect(fullName(page)).toBeEmpty();
  await expect(page.getByRole("button", { name: "Xóa dị ứng Đậu thử" })).toHaveCount(0);
  await diary(page);
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (0)" })).toBeVisible();

  await profile(page);
  await fullName(page).fill("Tên lưu giả");
  await diary(page);
  await page.getByRole("button", { name: /Cá kho tộ/ }).click();
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();
  await expect.poll(() => savedProfile(page)).toMatchObject({
    rememberOnDevice: true,
    profile: { fullName: "Tên lưu giả", mealLogs: [{ dishName: expect.stringMatching(/Cá kho tộ/i) }] },
  });
  await page.reload();
  await expect(remember(page)).toBeChecked();
  await profile(page);
  await expect(fullName(page)).toHaveValue("Tên lưu giả");
  await diary(page);
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).not.toBeChecked();
  expect(await ownedStorage(page)).toEqual(emptyStorage);
  await profile(page);
  await expect(fullName(page)).toHaveValue("Tên lưu giả");
  await page.reload();
  await expect(fullName(page)).toBeEmpty();
});

test("bật lưu ở thẻ khác không thay thế hồ sơ tạm", async ({ page, context }) => {
  await openFreshSession(page);
  await profile(page);
  await fullName(page).fill("Tên tạm thẻ A");
  await memberName(page).fill("Thành viên đang nhập");

  const other = await context.newPage();
  await openFreshSession(other);
  await profile(other);
  await fullName(other).fill("Tên lưu thẻ B");
  await privacy(other);
  await remember(other).click();
  await expect(remember(other)).toBeChecked();
  await expect.poll(() => savedProfile(other)).toMatchObject({
    profile: { fullName: "Tên lưu thẻ B" },
  });
  await expect(fullName(page)).toHaveValue("Tên tạm thẻ A");
  await expect(memberName(page)).toHaveValue("Thành viên đang nhập");
  await privacy(page);
  await expect(remember(page)).not.toBeChecked();
  await profile(page);
  await expect(fullName(page)).toHaveValue("Tên tạm thẻ A");
  await fullName(page).fill("Tên tạm mới thẻ A");
  expect(await savedProfile(other)).toMatchObject({ profile: { fullName: "Tên lưu thẻ B" } });

  await memberName(page).fill("Bản nháp độc lập");
  // Observe the actual storage event before checking that this tab kept its state.
  await page.evaluate(key => {
    Reflect.set(window, "removedV4", new Promise<void>(resolve => {
      window.addEventListener("storage", event => {
        if (event.key === key && event.newValue === null) resolve();
      });
    }));
  }, profileKey);
  await remember(other).click();
  await expect(remember(other)).not.toBeChecked();
  await page.evaluate(() => Reflect.get(window, "removedV4"));
  await expect(fullName(page)).toHaveValue("Tên tạm mới thẻ A");
  await expect(memberName(page)).toHaveValue("Bản nháp độc lập");
  expect(await savedProfile(page)).toBeNull();

  // Explicit erasure still clears memory-only tabs even with no v4 key.
  await other.getByRole("button", { name: "Xóa dữ liệu NutriXcel" }).click();
  await other.getByRole("button", { name: "Xóa tất cả" }).click();
  await expect(fullName(page)).toBeEmpty();
  await expect(memberName(page)).toBeEmpty();
});

test("hồ sơ v4 cùng tồn tại với v3 vẫn cho xóa riêng bản cũ", async ({ page }) => {
  await openFreshSession(page);
  await profile(page);
  await fullName(page).fill("Bản hiện hành");
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();
  const original = await savedProfile(page);
  await page.evaluate(() => {
    localStorage.setItem("nutrixcel_v3_profile", JSON.stringify({
      fullName: "Bản lưu cũ",
      members: [{ id: "self", name: "Tên cũ" }],
      customAi: { apiKey: "synthetic-obsolete-value" },
    }));
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tìm thấy hồ sơ cũ" })).toBeVisible();
  await expect(remember(page)).toBeChecked();
  await expect(page.getByRole("button", { name: "Giữ hồ sơ cũ" })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("nutrixcel_v3_profile"))).not.toContain("customAi");
  await page.getByRole("button", { name: "Xóa hồ sơ cũ" }).click();
  await page.getByRole("button", { name: "Xác nhận xóa" }).click();
  await expect(page.getByRole("heading", { name: "Tìm thấy hồ sơ cũ" })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("nutrixcel_v3_profile"))).toBeNull();
  expect(await savedProfile(page)).toEqual(original);
  await profile(page);
  await expect(fullName(page)).toHaveValue("Bản hiện hành");
});

test("xóa cần xác nhận, xóa đúng dữ liệu NutriXcel ở cả hai thẻ", async ({ page, context }) => {
  await openFreshSession(page);
  await profile(page);
  await fullName(page).fill("Tên sẽ xóa");
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();

  const other = await context.newPage();
  await other.goto("/privacy");
  await expect(remember(other)).toBeChecked();
  await profile(other);
  await expect(fullName(other)).toHaveValue("Tên sẽ xóa");
  await memberName(other).fill("Thành viên chưa lưu");
  await allergy(other).fill("Dị ứng chưa lưu");

  // Populate storage after initialization so erasure, rather than bootstrap
  // cleanup, is what removes the old cache and session copies.
  for (const tab of [page, other]) {
    await tab.evaluate(keys => {
      localStorage.setItem("other-app", "local-sentinel");
      sessionStorage.setItem("other-app", "session-sentinel");
      for (const key of keys) sessionStorage.setItem(key, "fake-session-copy");
      localStorage.setItem("nutrixcel_dish_cache_v1", "fake-cache");
    }, ownedKeys);
  }
  await page.evaluate(keys => {
    for (const key of keys) localStorage.setItem(key, "{}");
  }, legacyKeys);
  await page.getByRole("button", { name: "Xóa dữ liệu NutriXcel" }).click();
  const dialog = page.getByRole("dialog", { name: "Xóa dữ liệu NutriXcel?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  expect(await savedProfile(page)).toMatchObject({ profile: { fullName: "Tên sẽ xóa" } });
  await expect(fullName(other)).toHaveValue("Tên sẽ xóa");
  await page.getByRole("button", { name: "Xóa dữ liệu NutriXcel" }).click();
  await dialog.getByRole("button", { name: "Xóa tất cả" }).click();
  await expect(remember(page)).not.toBeChecked();
  await expect(fullName(other)).toBeEmpty();
  await expect(memberName(other)).toBeEmpty();
  await expect(allergy(other)).toBeEmpty();
  for (const tab of [page, other]) {
    await expect.poll(() => ownedStorage(tab)).toEqual(emptyStorage);
    expect(await tab.evaluate(() => [
      localStorage.getItem("other-app"),
      sessionStorage.getItem("other-app"),
    ])).toEqual(["local-sentinel", "session-sentinel"]);
  }
  await page.reload();
  await expect(remember(page)).not.toBeChecked();
});

test("hồ sơ mẫu tách biệt cả dữ liệu đã lưu và các ô đang nhập", async ({ page }) => {
  await openFreshSession(page);
  await profile(page);
  await fullName(page).fill("Tên cá nhân giả");
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();
  const original = await ownedStorage(page);
  await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
  await expect(remember(page)).toBeDisabled();
  await profile(page);
  await expect(fullName(page)).toBeEmpty();
  await fullName(page).fill("Tên mẫu giả");
  await diary(page);
  await page.getByRole("button", { name: /Phở bò tái nạm/ }).click();
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await profile(page);
  await memberName(page).fill("Thành viên mẫu chưa nhập xong");
  await allergy(page).fill("Dị ứng mẫu chưa nhập xong");
  expect(await ownedStorage(page)).toEqual(original);
  await page.getByRole("button", { name: "Thoát hồ sơ mẫu" }).click();
  await expect(fullName(page)).toHaveValue("Tên cá nhân giả");
  await expect(memberName(page)).toBeEmpty();
  await expect(allergy(page)).toBeEmpty();
  await diary(page);
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (0)" })).toBeVisible();
  expect(await ownedStorage(page)).toEqual(original);
});

for (const version of [2, 3]) {
  test(`hồ sơ v${version} chỉ được nhập sau khi chọn giữ`, async ({ page }) => {
    const legacy = {
      fullName: "Hồ sơ cũ giả",
      conditions: ["diabetes"],
      medications: ["metformin"],
      allergies: ["Sữa giả"],
      customAi: { apiKey: "synthetic-obsolete-value" },
      ...(version === 3 ? {
        members: [{ id: "self", name: "Thành viên cũ giả", conditions: ["diabetes"], medications: ["metformin"], allergies: ["Sữa giả"] }],
        activeMemberIds: ["self"],
      } : {}),
    };
    const legacyKey = `nutrixcel_v${version}_profile`;
    await page.addInitScript(({ key, value }) => {
      // One-time seed; reload must exercise the migrated envelope.
      if (!sessionStorage.getItem("legacy-seeded")) {
        localStorage.setItem(key, JSON.stringify(value));
        sessionStorage.setItem("legacy-seeded", "yes");
      }
    }, { key: legacyKey, value: legacy });
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: "Tìm thấy hồ sơ cũ" })).toBeVisible();
    await expect(remember(page)).not.toBeChecked();
    await expect(remember(page)).toBeDisabled();
    expect(await savedProfile(page)).toBeNull();
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), legacyKey))
      .not.toHaveProperty("customAi");
    await profile(page);
    await expect(fullName(page)).toBeEmpty();
    await expect(page.getByRole("button", { name: "Xóa dị ứng Sữa giả" })).toHaveCount(0);
    await privacy(page);
    await page.getByRole("button", { name: "Giữ hồ sơ cũ" }).click();
    await expect(remember(page)).toBeChecked();
    await expect.poll(() => savedProfile(page)).toMatchObject({
      rememberOnDevice: true,
      profile: { fullName: "Hồ sơ cũ giả", members: [{ allergies: ["Sữa giả"] }] },
    });
    expect(await page.evaluate(key => localStorage.getItem(key), legacyKey)).toBeNull();
    expect((await savedProfile(page)).profile).not.toHaveProperty("customAi");
    await page.reload();
    await expect(remember(page)).toBeChecked();
    await profile(page);
    await expect(fullName(page)).toHaveValue("Hồ sơ cũ giả");
    await expect(page.getByRole("button", { name: "Xóa dị ứng Sữa giả" })).toBeVisible();
  });
}

test("in nhật ký chỉ hiển thị tổng theo ngày và ẩn nhận dạng, chi tiết món", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-20T03:00:00Z"));
  await openFreshSession(page);
  await profile(page);
  await fullName(page).fill("Tên riêng tư giả");
  await memberName(page).fill("Thành viên riêng tư giả");
  await memberName(page).press("Enter");
  await diary(page);
  await page.getByRole("button", { name: "Thành viên riêng tư giả", exact: true }).click();
  await page.getByRole("button", { name: /Phở bò tái nạm/ }).click();
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await expect(page.getByText("Mốc so sánh minh họa cho Thành viên riêng tư giả")).toBeVisible();
  await expect(page.getByText("Phở bò tái nạm", { exact: true })).toBeVisible();
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();
  const { nutrients } = (await savedProfile(page)).profile.mealLogs[0];
  await diary(page);
  await page.getByRole("button", { name: "Thành viên riêng tư giả", exact: true }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "NutriXcel · Nhật ký dinh dưỡng 7 ngày" })).toBeVisible();
  await expect(page.getByText("Mốc so sánh minh họa cho Thành viên riêng tư giả")).toBeHidden();
  await expect(page.getByText("Phở bò tái nạm", { exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "Thành viên riêng tư giả", exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "In / Lưu PDF" })).toBeHidden();
  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  await expect(table.getByRole("row")).toHaveCount(8);
  const todayRow = table.getByRole("row").filter({ hasText: "2026-01-20" });
  await expect(todayRow.getByRole("cell")).toHaveText([
    String(Math.round(nutrients.sodiumMg)),
    String(Math.round(nutrients.addedSugarG * 10) / 10),
    String(Math.round(nutrients.potassiumMg)),
    String(Math.round(nutrients.purineMg)),
    String(Math.round(nutrients.saturatedFatG * 10) / 10),
    String(Math.round(nutrients.caloriesKcal)),
  ]);
  const printedText = await page.locator("body").innerText();
  for (const text of ["Tên riêng tư giả", "Thành viên riêng tư giả", "Phở bò tái nạm", "Bữa sáng"]) {
    expect(printedText).not.toContain(text);
  }
});

test("xóa thành viên cần xác nhận và xóa nhật ký của riêng thành viên đó", async ({ page }) => {
  await openFreshSession(page);
  await profile(page);
  await memberName(page).fill("Thành viên cần xóa");
  await memberName(page).press("Enter");
  await diary(page);
  await page.getByRole("button", { name: "Bản thân", exact: true }).click();
  await page.getByRole("button", { name: /Phở bò tái nạm/ }).click();
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Thành viên cần xóa", exact: true }).click();
  await page.getByRole("button", { name: /Cá kho tộ/ }).click();
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();
  const original = await savedProfile(page);
  expect(original.profile.mealLogs).toHaveLength(2);
  await profile(page);
  const remove = page.getByRole("button", { name: "Xóa Thành viên cần xóa" });
  page.once("dialog", dialog => dialog.dismiss());
  await remove.click();
  await expect(remove).toBeVisible();
  expect(await savedProfile(page)).toEqual(original);
  page.once("dialog", dialog => dialog.accept());
  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect.poll(() => savedProfile(page)).toMatchObject({
    profile: { members: [{ id: "self" }], mealLogs: [{ memberId: "self" }] },
  });
  await diary(page);
  await expect(page.getByRole("heading", { name: "Các bữa đã ghi hôm nay (1)" })).toBeVisible();
  await expect(page.getByText("Phở bò tái nạm", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Thành viên cần xóa", exact: true })).toHaveCount(0);
});

test("U08: tắt lưu nêu rõ xóa cả bản hiện tại lẫn bản cũ, giữ hồ sơ thẻ này và bản nháp thẻ khác", async ({ page, context }) => {
  await openFreshSession(page);

  const draftTab = await context.newPage();
  await openFreshSession(draftTab);
  await profile(draftTab);
  await fullName(draftTab).fill("Bản nháp thẻ khác");
  await memberName(draftTab).fill("Thành viên nháp");

  await profile(page);
  await fullName(page).fill("Bản hiện hành U08");
  await privacy(page);
  await remember(page).click();
  await expect(remember(page)).toBeChecked();

  await page.evaluate(() => {
    localStorage.setItem("nutrixcel_v3_profile", JSON.stringify({
      fullName: "Bản cũ U08",
      members: [{ id: "self", name: "Tên cũ U08" }],
    }));
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tìm thấy hồ sơ cũ" })).toBeVisible();
  await expect(remember(page)).toBeChecked();
  await expect(page.locator("#storage-description")).toContainText(
    "Tắt lưu sẽ xóa cả bản hiện tại và bản cũ trên thiết bị. Hồ sơ đang dùng vẫn còn trong thẻ này."
  );

  await draftTab.evaluate((key) => {
    Reflect.set(window, "u08RemovedV4", new Promise<void>((resolve) => {
      window.addEventListener("storage", (event) => {
        if (event.key === key && event.newValue === null) resolve();
      });
    }));
  }, profileKey);

  await remember(page).click();
  await expect(remember(page)).not.toBeChecked();
  await expect(page.locator("#storage-description")).toHaveText(
    "Đang tắt. Hồ sơ sẽ mất khi tải lại hoặc đóng thẻ."
  );
  await expect(page.getByRole("heading", { name: "Tìm thấy hồ sơ cũ" })).toHaveCount(0);
  expect(await ownedStorage(page)).toEqual(emptyStorage);

  await draftTab.evaluate(() => Reflect.get(window, "u08RemovedV4"));
  await expect(fullName(draftTab)).toHaveValue("Bản nháp thẻ khác");
  await expect(memberName(draftTab)).toHaveValue("Thành viên nháp");

  await profile(page);
  await expect(fullName(page)).toHaveValue("Bản hiện hành U08");
  await page.reload();
  await expect(fullName(page)).toBeEmpty();
});

test("EN profile hides duplicate VI condition subtitle and localizes default self/sample member names only", async ({ page }) => {
  await page.goto("/profile");
  const diabetesCard = page.getByRole("button", { name: /Diabetes Mellitus/ });
  await expect(diabetesCard.getByRole("heading", { name: "Đái tháo đường", exact: true })).toBeVisible();
  await expect(diabetesCard).toContainText("Diabetes Mellitus");
  await expect(page.getByRole("button", { name: "Bản thân", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Chuyển sang tiếng Anh" }).click();
  await expect(page.getByRole("heading", { name: "Family Profile", exact: true })).toBeVisible();
  await expect(diabetesCard.getByRole("heading", { name: "Diabetes Mellitus", exact: true })).toBeVisible();
  await expect(diabetesCard).not.toContainText("Đái tháo đường");

  await expect(page.getByRole("button", { name: "Self", exact: true })).toBeVisible();
  await expect(page.getByText("Conditions for Self", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bản thân", exact: true })).toHaveCount(0);

  const enMemberInput = page.getByLabel("Member name", { exact: true });
  await enMemberInput.fill("Cá");
  await enMemberInput.press("Enter");
  await expect(page.getByRole("button", { name: "Cá", exact: true })).toBeVisible();
  await expect(page.getByText("Conditions for Cá", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Fish", exact: true })).toHaveCount(0);

  await page.getByRole("link", { name: "Privacy", exact: true }).click();
  await page.getByRole("button", { name: "Use sample profile" }).click();
  await page.getByRole("link", { name: "View profile" }).click();
  await expect(page.getByRole("button", { name: "Sample profile", exact: true })).toBeVisible();
  await expect(page.getByText("Conditions for Sample profile", { exact: true })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Hồ sơ mẫu");
});
