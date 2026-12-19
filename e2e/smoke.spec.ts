import { expect, test } from "@playwright/test";

test("home page renders", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("React Template");
  await expect(
    page.getByRole("heading", { level: 1, name: "React Template" }),
  ).toBeVisible();
});

test("unknown routes show the not-found page with a 404 status", async ({
  page,
}) => {
  const response = await page.goto("/this-page-does-not-exist");

  expect(response?.status()).toBe(404);
  await expect(page.getByText("Page not found")).toBeVisible();

  await page.getByRole("link", { name: "Go to home page" }).click();
  await expect(page).toHaveURL("/");
});

test("API proxy returns a normalized 502 when the backend is unreachable", async ({
  request,
}) => {
  const response = await request.get("/api/v1/health");

  expect(response.status()).toBe(502);
  expect(await response.json()).toEqual({
    detail: "The upstream service is unavailable.",
  });
});
