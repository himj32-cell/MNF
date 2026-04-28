const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:5173');
    
    // Wait for the login screen
    await page.waitForSelector('text=로그인 없이 둘러보기');
    console.log('1. Reached Login step');
    await page.click('text=로그인 없이 둘러보기');

    // Wait for type selection
    await page.waitForSelector('text=우리 아이는');
    console.log('2. Reached Type step');
    await page.click('text=강아지');

    // Wait for Name input
    await page.waitForSelector('text=아이의 이름이');
    console.log('3. Reached Name step');
    await page.fill('input', '콩이');
    await page.click('button:has-text("다음")');

    // Wait for Photo
    await page.waitForSelector('text=프로필 사진을');
    console.log('4. Reached Photo step');
    await page.click('button:has-text("다음")');

    // Wait for Gender/Age
    await page.waitForSelector('text=성별과 생일을');
    console.log('5. Reached Gender/Age step');
    
    // The "Next" button should be ENABLED here.
    const isNextDisabled = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('다음'));
      return btn ? btn.disabled : true;
    });
    console.log('Next button disabled on Gender step?:', isNextDisabled);

    if (!isNextDisabled) {
      await page.click('button:has-text("다음")');
    } else {
      console.log('FAILED: Next button is disabled on Gender step');
      process.exit(1);
    }
    
    // Wait for Breed
    await page.waitForSelector('text=품종은 무엇인가요');
    console.log('6. Reached Breed step');
    
    const isNextDisabledBreed = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('다음'));
      return btn ? btn.disabled : true;
    });
    console.log('Next button disabled on Breed step?:', isNextDisabledBreed);
    
    // Fill breed
    await page.fill('input', '푸들');
    await page.click('button:has-text("다음")');
    
    // Wait for Details
    await page.waitForSelector('text=상세 정보');
    console.log('7. Reached Details step');
    
    // Check if Skip is present
    const skipPresent = await page.evaluate(() => {
      return !!Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('건너뛰기'));
    });
    console.log('Skip button present on Details step?:', skipPresent);
    
    if (skipPresent) {
      await page.click('button:has-text("건너뛰기")');
    } else {
      console.log('FAILED: Skip button missing on Details step');
      process.exit(1);
    }

    // Wait for Snack
    await page.waitForSelector('text=가장 좋아하는 간식');
    console.log('8. Reached Snack step');
    
    // Check if Skip is present
    const skipPresentSnack = await page.evaluate(() => {
      return !!Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('건너뛰기'));
    });
    console.log('Skip button present on Snack step?:', skipPresentSnack);
    
    if (skipPresentSnack) {
      await page.click('button:has-text("건너뛰기")');
    } else {
      console.log('FAILED: Skip button missing on Snack step');
      process.exit(1);
    }
    
    // Wait for Style
    await page.waitForSelector('text=원하는 번역 스타일을');
    console.log('9. Reached Style step');
    
    console.log('SUCCESS: All onboarding navigation and logic verified.');

  } catch (error) {
    console.error('Error during testing:', error);
  } finally {
    await browser.close();
  }
})();
