import { expect, test } from '@playwright/test';

test('registration keeps the draft through sign-in and signup', async ({ page }) => {
  const name = 'Test Centre';
  await page.route(/\/identitytoolkit\.googleapis\.com\//, (route) => route.abort());
  await page.route(/\/identitytoolkit\.googleapis\.com\/v1\/accounts:signUp\?/, (route) =>
    route.fulfill({ status: 400, json: { error: { code: 400, message: 'EMAIL_EXISTS' } } }),
  );
  await page.goto('/register/start');
  const start = page.locator('communitycentrum-register-start-page');
  await start.locator('ion-input[label="Centre name"] input').fill(name);
  await start.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/register\/sign-in$/);

  const signInPage = page.locator('communitycentrum-register-sign-in-page');
  const signIn = signInPage.locator('sneat-sign-in');
  await expect(signInPage.locator('.preview')).toContainText(name);
  await expect(signIn.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  await expect(signIn.getByRole('button', { name: 'Sign in & continue' })).toBeEnabled();

  await page.setViewportSize({ width: 390, height: 844 });
  await signIn.getByLabel('Email address').fill('visitor@example.test');
  await signIn.getByRole('button', { name: "I'm new here — create an account" }).click();
  await expect(signIn.getByLabel('Password')).toHaveAttribute('autocomplete', 'new-password');
  await expect(signIn.getByLabel('Email address')).toHaveValue('visitor@example.test');
  await signIn.getByLabel('Password').fill('test-password');
  await signIn.getByRole('button', { name: 'Create account & continue' }).click();
  await expect(signIn.getByRole('alert')).toHaveText(
    'Sign in or reset your password if you already have an account.',
  );
  await expect(signInPage.getByRole('button', { name: `Create ${name}`, exact: true })).toHaveCount(0);

  await page.reload();
  await expect(signInPage.locator('.preview')).toContainText(name);
  await expect(signIn.getByRole('button', { name: 'Sign in & continue' })).toBeEnabled();
});

test('a sign-in deep link without a draft offers to start registration', async ({ page }) => {
  await page.goto('/register/sign-in');
  const signInPage = page.locator('communitycentrum-register-sign-in-page');
  await expect(signInPage.locator('sneat-sign-in')).toHaveCount(0);
  await signInPage.getByRole('button', { name: 'Start your registration' }).click();
  await expect(page).toHaveURL(/\/register\/start$/);
});

test('pending email sign-in keeps the draft on screen until the request settles', async ({ page }) => {
  const name = 'Test Centre';
  const emailSignIn = /\/identitytoolkit\.googleapis\.com\/v1\/accounts:signInWithPassword\?/;
  await page.route(/\/identitytoolkit\.googleapis\.com\//, (route) => route.abort());
  let finishSignIn!: () => void;
  const requestPending = new Promise<void>((resolve) => {
    finishSignIn = resolve;
  });
  await page.route(emailSignIn, async (route) => {
    await requestPending;
    await route.fulfill({ status: 400, json: { error: { code: 400, message: 'INVALID_PASSWORD' } } });
  });

  await page.goto('/register/start');
  const start = page.locator('communitycentrum-register-start-page');
  const title = start.locator('ion-input[label="Centre name"] input');
  await title.fill(name);
  await start.getByRole('button', { name: 'Continue', exact: true }).click();

  const signInPage = page.locator('communitycentrum-register-sign-in-page');
  const signIn = signInPage.locator('sneat-sign-in');
  const edit = signInPage.getByRole('button', { name: 'Edit details' });
  await signIn.getByLabel('Email address').fill('visitor@example.test');
  await signIn.getByLabel('Password').fill('test-password');
  try {
    await Promise.all([
      page.waitForRequest(emailSignIn),
      signIn.getByRole('button', { name: 'Sign in & continue' }).click(),
    ]);
    await expect(edit).toBeDisabled();
    await expect(signInPage.locator('.wordmark')).not.toHaveAttribute('href');
    // Observe the actual history event before asserting that Angular canceled it.
    const attemptedPath = await page.evaluate(() => new Promise<string>((resolve) => {
      window.addEventListener('popstate', () => resolve(location.pathname), { once: true });
      window.history.back();
    }));
    expect(attemptedPath).toBe('/register/start');
    await expect(page).toHaveURL(/\/register\/sign-in$/);
    await expect(signInPage.locator('.preview')).toContainText(name);
  } finally {
    finishSignIn();
  }
  await expect(signIn.getByRole('alert')).toHaveText('Check your email and password and try again.');
  await expect(edit).toBeEnabled();
  await page.goBack();
  await expect(page).toHaveURL(/\/register\/start$/);
  await expect(title).toHaveValue(name);
});
